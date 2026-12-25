import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { getLines, validateScript } from "../../video/validate.mjs"

const root = path.resolve(import.meta.dirname, "../..")
const readJson = (file: string) =>
  JSON.parse(fs.readFileSync(path.join(root, file), "utf8"))
const voices = readJson("video/voices.json")

describe("動画台本", () => {
  for (const file of fs.readdirSync(path.join(root, "video/scripts"))) {
    const script = readJson(`video/scripts/${file}`)

    it(`${file} が編集ルールを満たす`, () => {
      const topic = readJson(`content/topics/${script.topicId}.json`)
      expect(validateScript(script, topic, voices)).toEqual([])
    })

    it(`${file} のVOICEVOX用セリフ一覧が最新`, () => {
      const list = path.join(
        root,
        "video/voicevox",
        file.replace(".json", ".txt")
      )
      const expected = getLines(script)
        .map((l) => `${voices[l.speaker].voicevox},${l.speech}\n`)
        .join("")
      expect(fs.readFileSync(list, "utf8")).toBe(expected)
    })
  }

  it("「もしも」の直後に反論がない台本はエラーになる", () => {
    const script = readJson("video/scripts/why-boj-raises-rates.json")
    const topic = readJson("content/topics/why-boj-raises-rates.json")
    script.scenes = script.scenes.filter(
      (s: { kind: string }) => s.kind !== "rebuttal"
    )
    expect(validateScript(script, topic, voices).join()).toContain("もしも")
  })
})
