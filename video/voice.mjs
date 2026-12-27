// セリフを音声にし、場面の長さに合わせて1本につなげる。
// 声は起動中の VOICEVOX から取得する。wav の指定がある行はそのファイルを使う。
import { Buffer } from "node:buffer"
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import process from "node:process"

export const SAMPLE_RATE = 48000
const ENGINE_URL = process.env.VOICEVOX_URL ?? "http://127.0.0.1:50021"
const LEAD = 0.12 // 場面の切り替わりから話し始めるまで（秒）
const TAIL = 0.2 // 話し終わりから次の場面まで（秒）
const MAX_SPEED = 1.34 // これより速いと聞き取りにくいので、場面のほうを延ばす
const LOUDNESS = 0.1 // 話者ごとの音量差をなくすための実効値
const PEAK = 0.98

// 「キャラ名（スタイル名）」を VOICEVOX のスタイル ID に変換する
export const findStyleId = (speakers, voice) => {
  const [, name, style] = voice.match(/^(.+)（(.+)）$/) ?? []
  const id = speakers
    .find((s) => s.name === name)
    ?.styles.find((s) => s.name === style)?.id
  if (id === undefined) throw new Error(`VOICEVOX に声がありません: ${voice}`)
  return id
}

const request = async (path, init) => {
  let response
  try {
    response = await globalThis.fetch(`${ENGINE_URL}${path}`, init)
  } catch {
    throw new Error(
      `VOICEVOX に接続できません（${ENGINE_URL}）。アプリを起動してください`
    )
  }
  if (!response.ok)
    throw new Error(
      `VOICEVOX がエラーを返しました（${response.status} ${path.split("?")[0]}）: ${await response.text()}`
    )
  return response
}

// wav のファイル名または中身を、前後の無音を除いた波形にする
const decode = (wav) => {
  const isFile = typeof wav === "string"
  const raw = execFileSync(
    "ffmpeg",
    [
      ..."-v error -i".split(" "),
      isFile ? wav : "pipe:0",
      ...`-ac 1 -ar ${SAMPLE_RATE} -f f32le pipe:1`.split(" "),
    ],
    { input: isFile ? undefined : wav, maxBuffer: 2 ** 28 }
  )
  const samples = Float32Array.from({ length: raw.length / 4 }, (_, i) =>
    raw.readFloatLE(i * 4)
  )
  const peak = samples.reduce((max, v) => Math.max(max, Math.abs(v)), 0)
  if (peak === 0) throw new Error("無音の音声があります")
  const loud = (v) => Math.abs(v) > peak * 0.01
  return samples.subarray(
    samples.findIndex(loud),
    samples.findLastIndex(loud) + SAMPLE_RATE * 0.05
  )
}

// room（秒）に収まる速さで合成する。上限の速さでも収まらなければ、そのまま返す
const synthesize = async (line, styleId, room) => {
  const text = encodeURIComponent(line.speech)
  const query = await (
    await request(`/audio_query?speaker=${styleId}&text=${text}`, {
      method: "POST",
    })
  ).json()

  const speak = async (speed) => {
    const response = await request(`/synthesis?speaker=${styleId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...query,
        speedScale: speed,
        outputSamplingRate: SAMPLE_RATE,
        outputStereo: false,
      }),
    })
    return decode(Buffer.from(await response.arrayBuffer()))
  }

  let speed = line.speed
  let samples = await speak(speed)
  while (samples.length / SAMPLE_RATE > room && speed < MAX_SPEED) {
    const needed = (speed * samples.length) / SAMPLE_RATE / room
    speed = Math.min(MAX_SPEED, Math.max(needed, speed + 0.02))
    samples = await speak(speed)
  }
  return { samples, speed }
}

// file に 32bit float・モノラルの音声を書き出し、各場面の秒数を返す
export const makeVoiceTrack = async (plan, file, log) => {
  const speakers = plan.every((line) => line.wav)
    ? []
    : await (await request("/speakers")).json()
  // 途中で止まらないよう、合成を始める前に全員分の声を確認する
  const styleIds = plan.map((line) =>
    line.wav ? null : findStyleId(speakers, line.voicevox)
  )

  const parts = []
  const durations = []
  for (const [i, line] of plan.entries()) {
    const room = line.duration - LEAD - TAIL
    const { samples, speed } = line.wav
      ? { samples: decode(line.wav) }
      : await synthesize(line, styleIds[i], room)

    const needed = samples.length / SAMPLE_RATE + LEAD + TAIL
    const duration = Math.max(line.duration, Math.ceil(needed * 100) / 100)
    const note = [
      speed ? `${speed.toFixed(2)}倍速` : "書き出し済みwav",
      duration > line.duration && `場面を${line.duration}秒から延長`,
    ].filter(Boolean)
    log(
      `${String(i + 1).padStart(2)} ${duration}秒（${note.join("、")}）${line.speech}`
    )

    const power = samples.reduce((sum, v) => sum + v * v, 0) / samples.length
    const gain = LOUDNESS / Math.sqrt(power)
    const part = new Float32Array(Math.round(duration * SAMPLE_RATE))
    part.set(
      samples.map((v) => Math.max(-PEAK, Math.min(PEAK, v * gain))),
      Math.round(LEAD * SAMPLE_RATE)
    )
    parts.push(Buffer.from(part.buffer))
    durations.push(duration)
  }
  fs.writeFileSync(file, Buffer.concat(parts))
  return durations
}
