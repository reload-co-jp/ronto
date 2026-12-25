"""plan.json のセリフを音声にし、voice.wav と timings.json を書き出す。

wav の指定がある行はそのファイルを使い、ない行は HTS Voice "Mei" で合成する。
"""

import json
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

SR = 48000
LEAD = 0.12  # 場面の切り替わりから話し始めるまで
TAIL = 0.2  # 話し終わりから次の場面まで
MAX_SPEED = 1.34  # これより速いと聞き取りにくいので、場面のほうを延ばす


def trim(x):
    loud = np.where(np.abs(x) > np.abs(x).max() * 0.01)[0]
    if len(loud) == 0:
        raise SystemExit("無音の音声があります")
    return x[loud[0] : loud[-1] + int(SR * 0.05)]


def load(path):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
        check=True,
        capture_output=True,
    ).stdout
    return trim(np.frombuffer(raw, dtype=np.float32).astype(np.float64))


def synthesize(line, room):
    import pyopenjtalk

    speed = line["speed"]
    while True:
        x, sr = pyopenjtalk.tts(line["speech"], speed=speed, half_tone=line["halfTone"])
        assert sr == SR
        x = trim(x)
        if len(x) / SR <= room or speed + 0.04 > MAX_SPEED:
            return x, speed
        speed += 0.04


def main(out):
    plan = json.loads((out / "plan.json").read_text(encoding="utf-8"))
    parts, durations = [], []
    for i, line in enumerate(plan, 1):
        room = line["duration"] - LEAD - TAIL
        x, speed = (load(line["wav"]), None) if line.get("wav") else synthesize(line, room)
        duration = max(line["duration"], round(len(x) / SR + LEAD + TAIL, 2))
        note = f"{speed:.2f}倍速" if speed else "VOICEVOX"
        if duration > line["duration"]:
            note += f"、場面を{line['duration']}秒から延長"
        print(f"{i:2} {duration}秒（{note}）{line['speech']}")
        part = np.zeros(round(duration * SR))
        start = round(LEAD * SR)
        x = x / np.sqrt(np.mean(x**2)) * 0.1
        part[start : start + len(x)] = x[: len(part) - start]
        parts.append(part)
        durations.append(duration)
    sf.write(out / "voice.wav", np.clip(np.concatenate(parts), -0.98, 0.98), SR)
    (out / "timings.json").write_text(json.dumps(durations))


main(Path(sys.argv[1]))
