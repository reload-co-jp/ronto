import { describe, expect, it } from "vitest"
import { findStyleId } from "../../video/voice.mjs"

const speakers = [
  {
    name: "ずんだもん",
    styles: [
      { name: "あまあま", id: 1 },
      { name: "ノーマル", id: 3 },
    ],
  },
  { name: "九州そら", styles: [{ name: "ノーマル", id: 0 }] },
]

describe("VOICEVOX の声の指定", () => {
  it("キャラ名とスタイル名からIDを引く", () => {
    expect(findStyleId(speakers, "ずんだもん（ノーマル）")).toBe(3)
    expect(findStyleId(speakers, "九州そら（ノーマル）")).toBe(0)
  })

  it("存在しない声と、書式の誤りはエラーにする", () => {
    expect(() => findStyleId(speakers, "九州そら（あまあま）")).toThrow(
      "声がありません"
    )
    expect(() => findStyleId(speakers, "ずんだもん")).toThrow("声がありません")
  })
})
