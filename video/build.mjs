// 記事のショート動画（縦型 1080×1920）を作る。使い方は video/README.md
import { spawn } from "node:child_process"
import { once } from "node:events"
import fs from "node:fs"
import { createRequire } from "node:module"
import os from "node:os"
import path from "node:path"
import process from "node:process"
import { pathToFileURL } from "node:url"
import { parseArgs } from "node:util"
import { getLines, validateScript } from "./validate.mjs"
import { SAMPLE_RATE, makeVoiceTrack } from "./voice.mjs"

const FPS = 30
const VOICE_FILE = "voice.f32"
const HERE = import.meta.dirname
const ROOT = path.join(HERE, "..")
const require = createRequire(import.meta.url)

const log = (message) => process.stdout.write(`${message}\n`)
const fail = (message) => {
  process.stderr.write(`${message}\n`)
  process.exit(1)
}
const readJson = (...p) => JSON.parse(fs.readFileSync(path.join(...p), "utf8"))
const run = async (command, args) => {
  const [code] = await once(spawn(command, args, { stdio: "inherit" }), "close")
  if (code !== 0) throw new Error(`${command} が失敗しました（${code}）`)
}

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    lines: { type: "boolean" },
    voicevox: { type: "string" },
    check: { type: "boolean" },
  },
})
const id = positionals[0]
if (!id || !/^[a-z0-9-]+$/.test(id))
  fail(
    "使い方: pnpm video <記事ID> [--lines | --check | --voicevox <フォルダ>]"
  )

const scriptDir = path.join(HERE, "scripts")
if (!fs.existsSync(path.join(scriptDir, `${id}.json`)))
  fail(
    `台本がありません: ${id}\ngit pull で最新にするか、次の中から選んでください:\n${fs
      .readdirSync(scriptDir)
      .filter((f) => f.endsWith(".json"))
      .map((f) => `  ${path.basename(f, ".json")}`)
      .join("\n")}`
  )
const script = readJson(scriptDir, `${id}.json`)
const topic = readJson(ROOT, "content/topics", `${script.topicId}.json`)
const voices = readJson(HERE, "voices.json")
const errors = validateScript(script, topic, voices)
if (errors.length) fail(errors.join("\n"))

const lines = getLines(script)
const out = path.join(HERE, "out", id)
fs.mkdirSync(out, { recursive: true })

const writeVoicevoxLines = () => {
  const file = path.join(HERE, "voicevox", `${id}.txt`)
  const text = lines.map((l) => `${voices[l.speaker].voicevox},${l.speech}\n`)
  fs.writeFileSync(file, text.join(""))
  log(`VOICEVOX用セリフ一覧: ${file}`)
}

// VOICEVOX の書き出し名は「001_キャラ名_….wav」。先頭の番号でセリフと対応させる
const findVoicevoxWavs = (dir) => {
  const files = fs.readdirSync(dir).filter((f) => /^\d+_.*\.wav$/i.test(f))
  return lines.map((line, i) => {
    const hits = files.filter((f) => parseInt(f, 10) === i + 1)
    if (hits.length !== 1)
      fail(`${i + 1}行目のwavが${hits.length}個あります: ${line.speech}`)
    return path.resolve(dir, hits[0])
  })
}

const makeVoice = async () => {
  const wavs = options.voicevox && findVoicevoxWavs(options.voicevox)
  const plan = lines.map((line, i) => ({
    ...voices[line.speaker],
    speech: line.speech,
    duration: line.duration,
    wav: wavs?.[i],
  }))
  return makeVoiceTrack(plan, path.join(out, VOICE_FILE), log)
}

const makePage = (durations) => {
  const fonts = ["latin", "japanese"].flatMap((set) =>
    [700, 900].map((weight) => {
      const file = require.resolve(
        `@fontsource/zen-kaku-gothic-new/files/zen-kaku-gothic-new-${set}-${weight}-normal.woff2`
      )
      const family = set === "latin" ? "Zen Latin" : "Zen Japanese"
      return `@font-face{font-family:"${family}";font-weight:${weight};src:url("${pathToFileURL(file)}")}`
    })
  )
  const used = [...new Set(lines.map((l) => l.speaker))]
  const [y, m, d] = topic.updatedAt.split("-").map(Number)
  const data = {
    script,
    durations,
    sources: topic.sources,
    characters: readJson(ROOT, "content/characters.json"),
    asOf: `${y}年${m}月${d}日`,
    credit: used.map((s) => voices[s].credit).join("、"),
    assets: pathToFileURL(path.join(ROOT, "public")).href,
  }
  const html = fs
    .readFileSync(path.join(HERE, "template.html"), "utf8")
    .replace("/*__FONTS__*/", () => fonts.join("\n"))
    .replace("__DATA__", () => JSON.stringify(data).replaceAll("<", "\\u003c"))
  const file = path.join(out, "page.html")
  fs.writeFileSync(file, html)
  return pathToFileURL(file).href
}

const openPage = async (browser, url) => {
  const page = await browser.newPage({
    viewport: { width: 1080, height: 1920 },
  })
  await page.goto(url)
  await page.evaluate("ready()")
  return page
}

// 全コマを分担して撮影し、担当分ごとの mp4 にする
const renderPart = async (browser, url, from, to, file) => {
  const page = await openPage(browser, url)
  const ffmpeg = spawn(
    "ffmpeg",
    [
      ..."-y -loglevel error -f image2pipe -framerate".split(" "),
      String(FPS),
      ..."-c:v mjpeg -i - -c:v libx264 -crf 18 -pix_fmt yuv420p".split(" "),
      ..."-vf scale=out_color_matrix=bt709:out_range=tv".split(" "),
      ..."-colorspace bt709 -color_primaries bt709 -color_trc bt709".split(" "),
      file,
    ],
    { stdio: ["pipe", "inherit", "inherit"] }
  )
  const closed = once(ffmpeg, "close")
  for (let i = from; i < to; i++) {
    await page.evaluate(`render(${i / FPS})`)
    const image = await page.screenshot({ type: "jpeg", quality: 93 })
    if (!ffmpeg.stdin.write(image)) await once(ffmpeg.stdin, "drain")
  }
  ffmpeg.stdin.end()
  const [code] = await closed
  if (code !== 0) throw new Error(`ffmpeg が失敗しました（${code}）`)
}

// 音声合成のあとで止まらないよう、最初に確認する
const checkDependencies = () => {
  try {
    require.resolve("playwright")
    require.resolve("@fontsource/zen-kaku-gothic-new/package.json")
  } catch {
    fail(
      "動画用のパッケージがありません。video フォルダで次を実行してください（pnpm ではなく npm）:\n  npm install --no-package-lock"
    )
  }
}

const main = async () => {
  if (options.lines) return writeVoicevoxLines()
  checkDependencies()

  const durations = options.check
    ? lines.map((l) => l.duration)
    : await makeVoice()
  const total = durations.reduce((a, b) => a + b, 0)
  log(`長さ: ${total.toFixed(1)}秒${total > 60 ? "（60秒超え）" : ""}`)

  const url = makePage(durations)
  const { chromium } = require("playwright")
  const browser = await chromium.launch()
  try {
    const page = await openPage(browser, url)
    const overflow = await page.evaluate("findOverflow()")
    await page.close()
    if (overflow.length)
      throw new Error(`文字のはみ出し:\n${overflow.join("\n")}`)
    if (options.check) return log("台本とレイアウトに問題なし")

    const frames = Math.round(total * FPS)
    const workers = Math.max(1, Math.min(3, os.cpus().length - 1))
    const parts = Array.from({ length: workers }, (_, i) => `part${i}.mp4`)
    const edge = (i) => Math.round((frames * i) / workers)
    await Promise.all(
      parts.map((name, i) =>
        renderPart(browser, url, edge(i), edge(i + 1), path.join(out, name))
      )
    )
    const list = path.join(out, "parts.txt")
    fs.writeFileSync(list, parts.map((name) => `file ${name}\n`).join(""))
    const file = path.join(out, `${id}.mp4`)
    await run("ffmpeg", [
      ..."-y -loglevel error -f concat -i".split(" "),
      list,
      ...`-f f32le -ar ${SAMPLE_RATE} -ac 1 -i`.split(" "),
      path.join(out, VOICE_FILE),
      ..."-c:v copy -af loudnorm=I=-16:TP=-1.5 -ar 48000".split(" "),
      ..."-c:a aac -b:a 160k -movflags +faststart".split(" "),
      file,
    ])
    for (const name of parts) fs.rmSync(path.join(out, name))
    log(`完成: ${file}`)
  } finally {
    await browser.close()
  }
}

main().catch((error) => fail(error.message))
