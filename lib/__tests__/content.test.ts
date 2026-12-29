import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { describe, expect, it } from "vitest"
import {
  categories,
  categoryGuideIds,
  getCategoryGuide,
  getDebateGroups,
  getEssayGroups,
  getRelatedTopics,
  getTheme,
  getVisibleTopics,
  loadAllTopics,
  personas,
  readingTimeOf,
  resolveImage,
  themes,
} from "../content"
import electionsJson from "@/content/elections.json"
import { ElectionFeature } from "../types"
import { SEO_TITLE_MAX, TopicValidationError, validateTopic } from "../validate"

const ctx = {
  categoryIds: new Set(categories.map((c) => c.id)),
  personas: new Map(personas.map((p) => [p.id, p])),
}

const base = {
  id: "sample",
  title: "サンプル？",
  description: "概要",
  category: "economy",
  type: "why",
  status: "draft",
  tags: [],
}

describe("content/topics", () => {
  it("すべての記事データが検証を通る", () => {
    expect(() => loadAllTopics()).not.toThrow()
    expect(loadAllTopics().length).toBeGreaterThanOrEqual(20)
  })

  it("本番では published の記事のみ表示される", () => {
    const visible = getVisibleTopics()
    expect(visible.length).toBeGreaterThan(0)
    expect(visible.every((t) => t.status === "published")).toBe(true)
  })

  it("公開記事には出典がある", () => {
    for (const t of getVisibleTopics())
      expect(t.sources.length).toBeGreaterThan(0)
  })

  it("関連記事に自分自身や非公開記事を含まない", () => {
    const visibleIds = new Set(getVisibleTopics().map((t) => t.id))
    for (const t of getVisibleTopics())
      for (const r of getRelatedTopics(t)) {
        expect(r.id).not.toBe(t.id)
        expect(visibleIds.has(r.id)).toBe(true)
      }
  })

  it("読了目安は1分以上", () => {
    for (const t of loadAllTopics())
      expect(readingTimeOf(t)).toBeGreaterThanOrEqual(1)
  })
})

describe("validateTopic", () => {
  it("persona の値を引き継ぐ", () => {
    const t = validateTopic(
      { ...base, participants: [{ id: "m", persona: "moderator" }] },
      "sample.json",
      ctx
    )
    expect(t.participants[0].name).toBe("進行役")
    expect(t.participants[0].icon).toBe("compass")
  })

  it("seoTitle を読み込み、長すぎるものや title と同じものは弾く", () => {
    const ok = validateTopic(
      { ...base, seoTitle: "サンプルとは？わかりやすく解説" },
      "sample.json",
      ctx
    )
    expect(ok.seoTitle).toBe("サンプルとは？わかりやすく解説")
    expect(validateTopic(base, "sample.json", ctx).seoTitle).toBeUndefined()
    expect(() =>
      validateTopic(
        { ...base, seoTitle: "あ".repeat(SEO_TITLE_MAX + 1) },
        "sample.json",
        ctx
      )
    ).toThrow(TopicValidationError)
    expect(() =>
      validateTopic({ ...base, seoTitle: base.title }, "sample.json", ctx)
    ).toThrow(TopicValidationError)
  })

  it("中身のない記事は公開できない", () => {
    expect(() =>
      validateTopic({ ...base, status: "published" }, "sample.json", ctx)
    ).toThrow(TopicValidationError)
  })

  it("未定義の話者・出典・カテゴリを検出する", () => {
    try {
      validateTopic(
        {
          ...base,
          category: "unknown",
          discussion: [{ speaker: "ghost", text: "…", sourceIds: ["x"] }],
        },
        "sample.json",
        ctx
      )
      expect.unreachable()
    } catch (e) {
      const msg = (e as Error).message
      expect(msg).toContain("category")
      expect(msg).toContain("ghost")
      expect(msg).toContain("未定義の出典 x")
    }
  })

  it("「もしも」の仮定で議論を終えることはできない", () => {
    const participants = [{ id: "a", character: "otter" }]
    const hypo = { speaker: "a", text: "もし〜なら？", kind: "hypothetical" }
    const reply = { speaker: "a", text: "それは〜", kind: "rebuttal" }
    expect(() =>
      validateTopic(
        { ...base, participants, discussion: [reply, hypo] },
        "sample.json",
        ctx
      )
    ).toThrow(/hypothetical/)
    expect(
      validateTopic(
        { ...base, participants, discussion: [hypo, reply] },
        "sample.json",
        ctx
      ).discussion
    ).toHaveLength(2)
  })

  it("id とファイル名の不一致を検出する", () => {
    expect(() => validateTopic(base, "other.json", ctx)).toThrow(/ファイル名/)
  })

  it("answer・asOf を読み込む", () => {
    const t = validateTopic(
      {
        ...base,
        asOf: "2026-12-01",
        answer: { text: "結論。", points: ["論点1", "論点2"] },
      },
      "sample.json",
      ctx
    )
    expect(t.asOf).toBe("2026-12-01")
    expect(t.answer).toEqual({ text: "結論。", points: ["論点1", "論点2"] })
    expect(() =>
      validateTopic({ ...base, answer: { text: "" } }, "sample.json", ctx)
    ).toThrow(/answer/)
    expect(() =>
      validateTopic({ ...base, asOf: "2026/12/01" }, "sample.json", ctx)
    ).toThrow(/asOf/)
  })

  it("本文中のリンクはサイト内パスのみ許可し、リンク先の記事 id を集める", () => {
    const section = (text: string) => ({
      ...base,
      sections: [
        {
          id: "background",
          heading: "背景",
          blocks: [{ type: "paragraph", text }],
        },
      ],
    })
    const t = validateTopic(
      section("詳しくは[消費税の記事](/topics/consumption-tax/)へ。"),
      "sample.json",
      ctx
    )
    expect(t.linkedTopicIds).toEqual(["consumption-tax"])
    expect(() =>
      validateTopic(section("[外部](https://example.com/)"), "sample.json", ctx)
    ).toThrow(/サイト内パス/)
    expect(() =>
      validateTopic(
        section("[カテゴリ](/categories/none/)"),
        "sample.json",
        ctx
      )
    ).toThrow(/カテゴリが存在しない/)
  })

  it("記事ページの見出しと重複する section id を弾く", () => {
    expect(() =>
      validateTopic(
        { ...base, sections: [{ id: "sources", heading: "x", blocks: [] }] },
        "sample.json",
        ctx
      )
    ).toThrow(/重複/)
  })
})

describe("getRelatedTopics", () => {
  it("明示指定を先頭に、共通タグのない記事は自動では選ばない", () => {
    for (const t of getVisibleTopics()) {
      const related = getRelatedTopics(t)
      const visibleRelated = t.related.filter((id) =>
        getVisibleTopics().some((v) => v.id === id)
      )
      expect(related.slice(0, visibleRelated.length).map((r) => r.id)).toEqual(
        visibleRelated.slice(0, 3)
      )
      for (const r of related.slice(visibleRelated.length))
        expect(r.tags.some((tag) => t.tags.includes(tag))).toBe(true)
    }
  })
})

describe("記事どうしのリンク", () => {
  it("すべての公開記事が、ほかの記事から1本以上リンクされている", () => {
    const topics = getVisibleTopics()
    const linked = new Set(
      topics.flatMap((t) =>
        [
          ...(t.linkedTopicIds ?? []),
          ...getRelatedTopics(t).map((r) => r.id),
        ].filter((id) => id !== t.id)
      )
    )
    // 失敗したら、関連する記事の本文か related にリンクを追加する
    expect(topics.map((t) => t.id).filter((id) => !linked.has(id))).toEqual([])
  })
})

describe("getTheme", () => {
  it("すべてのテーマの記事・カテゴリの指定が正しい", () => {
    for (const t of themes) {
      const theme = getTheme(t.id)!
      expect(theme.topics.length).toBeGreaterThanOrEqual(5)
      expect(theme.featuredTopics.length).toBeGreaterThan(0)
      expect(theme.basics.length).toBeGreaterThan(0)
      expect(t.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
    expect(getTheme("does-not-exist")).toBeUndefined()
  })

  it("id・title・description が重複せず、カテゴリページとも異なる", () => {
    const guides = categories.map((c) => getCategoryGuide(c.id)!)
    const unique = (values: string[]) =>
      expect(new Set(values).size).toBe(values.length)
    unique(themes.map((t) => t.id))
    unique([...themes, ...guides].map((g) => g.title))
    unique([...themes, ...guides].map((g) => g.description))
  })
})

describe("学習用ページ", () => {
  it("ディベートの論題には、賛成・反対の両方の根拠がある", () => {
    const items = getDebateGroups().flatMap((g) => g.items)
    for (const { topic } of items) {
      expect(topic.summary.argumentsFor.length).toBeGreaterThanOrEqual(2)
      expect(topic.summary.argumentsAgainst.length).toBeGreaterThanOrEqual(2)
    }
    expect(new Set(items.map((i) => i.topicId)).size).toBe(items.length)
  })

  it("小論文の問いには、事実と論点がある", () => {
    const items = getEssayGroups().flatMap((g) => g.items)
    for (const { topic } of items) {
      expect(topic.summary.knownFacts.length).toBeGreaterThanOrEqual(2)
      expect(topic.summary.openQuestions.length).toBeGreaterThanOrEqual(2)
    }
    expect(new Set(items.map((i) => i.topicId)).size).toBe(items.length)
  })
})

describe("content/elections.json", () => {
  it("記事の指定が正しく、告示日は投票日より前", () => {
    const { features } = electionsJson as { features: ElectionFeature[] }
    const ids = new Set(getVisibleTopics().map((t) => t.id))
    for (const f of features) {
      for (const id of [
        ...(f.topicIds ?? []),
        ...f.issues.flatMap((i) => i.topicIds ?? []),
      ])
        expect(ids.has(id)).toBe(true)
      for (const s of f.schedule ?? []) expect(s.notice < s.election).toBe(true)
    }
  })
})

describe("getCategoryGuide", () => {
  it("すべてのカテゴリに解説があり、記事・関連カテゴリの指定が正しい", () => {
    expect(categoryGuideIds().sort()).toEqual(
      categories.map((c) => c.id).sort()
    )
    for (const c of categories) {
      const guide = getCategoryGuide(c.id)!
      expect(guide.issues.length).toBeGreaterThan(0)
      expect(guide.basics.length).toBeGreaterThan(0)
      expect(guide.featuredTopics.length).toBeGreaterThan(0)
    }
  })

  it("カテゴリごとに異なる title・description を持つ", () => {
    const guides = categories.map((c) => getCategoryGuide(c.id)!)
    expect(new Set(guides.map((g) => g.title)).size).toBe(guides.length)
    expect(new Set(guides.map((g) => g.description)).size).toBe(guides.length)
  })
})

describe("loadAllTopics", () => {
  it("_ で始まるファイルは無視する", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ronto-"))
    fs.writeFileSync(path.join(dir, "sample.json"), JSON.stringify(base))
    fs.writeFileSync(path.join(dir, "_ignored.json"), "{ broken")
    expect(loadAllTopics(dir).map((t) => t.id)).toEqual(["sample"])
  })
})

describe("resolveImage", () => {
  it("存在しない画像は null（フォールバック表示）", () => {
    expect(resolveImage("/images/topics/does-not-exist.webp")).toBeNull()
    expect(resolveImage("/og-default.png")).toBe("/og-default.png")
    expect(resolveImage(undefined)).toBeNull()
  })
})
