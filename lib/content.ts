import fs from "node:fs"
import path from "node:path"
import articleTypesJson from "@/content/article-types.json"
import categoriesJson from "@/content/categories.json"
import categoryGuidesJson from "@/content/category-guides.json"
import articlePlansJson from "@/content/article-plans.json"
import personasJson from "@/content/personas.json"
import studyGuidesJson from "@/content/study-guides.json"
import themesJson from "@/content/themes.json"
import { characters } from "./characters"
import { showDrafts } from "./site"
import {
  ArticlePlanGroup,
  ArticleType,
  ArticleTypeId,
  Category,
  CategoryGuide,
  DiscussionMessage,
  Persona,
  StudyGuides,
  Theme,
  Topic,
  TopicCardData,
  TopicGuide,
} from "./types"
import { stripInlineLinks } from "./inline-links"
import { validateTopic } from "./validate"

/**
 * コンテンツの読み込み。ビルド時（サーバー側）にのみ実行される。
 * content/topics/*.json を追加するだけで一覧・詳細ページが生成される。
 */

const ROOT = process.cwd()
const TOPICS_DIR = path.join(ROOT, "content", "topics")
const PUBLIC_DIR = path.join(ROOT, "public")

export const categories: Category[] = categoriesJson
export const articleTypes = articleTypesJson as ArticleType[]
export const personas = personasJson as Persona[]

export const getCategory = (id: string) => categories.find((c) => c.id === id)
export const getArticleType = (id: ArticleTypeId) =>
  articleTypes.find((t) => t.id === id)!

let cache: Topic[] | null = null

/** すべての記事（ステータスを問わない）。データ不正時は例外 */
export const loadAllTopics = (dir = TOPICS_DIR): Topic[] => {
  if (cache && dir === TOPICS_DIR) return cache
  const ctx = {
    categoryIds: new Set(categories.map((c) => c.id)),
    personas: new Map(personas.map((x) => [x.id, x])),
    characters: new Map(characters.map((x) => [x.id, x])),
  }
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json") && !f.startsWith("_"))
    .sort()
  const topics = files.map((f) =>
    validateTopic(
      JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")),
      f,
      ctx
    )
  )
  const ids = new Set(topics.map((t) => t.id))
  for (const t of topics)
    for (const r of t.related)
      if (!ids.has(r))
        throw new Error(`記事 ${t.id} の related に存在しない記事 ${r} がある`)
  const publishedIds = new Set(
    topics.filter((t) => t.status === "published").map((t) => t.id)
  )
  for (const t of topics)
    for (const r of t.linkedTopicIds ?? []) {
      if (!ids.has(r))
        throw new Error(
          `記事 ${t.id} の本文に存在しない記事 ${r} へのリンクがある`
        )
      // 公開記事から非公開記事へリンクすると本番で 404 になる
      if (t.status === "published" && !publishedIds.has(r))
        throw new Error(
          `公開記事 ${t.id} の本文に非公開記事 ${r} へのリンクがある`
        )
    }
  if (dir === TOPICS_DIR) cache = topics
  return topics
}

const byNewest = (a: Topic, b: Topic) =>
  (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "") ||
  a.id.localeCompare(b.id)

/** 表示対象の記事。本番は published のみ、開発時は draft も含む（archived は常に除外） */
export const getVisibleTopics = (): Topic[] =>
  loadAllTopics()
    .filter(
      (t) => t.status === "published" || (showDrafts && t.status === "draft")
    )
    .sort(byNewest)

export const getTopic = (id: string) =>
  getVisibleTopics().find((t) => t.id === id)

export const getTopicsByCategory = (categoryId: string) =>
  getVisibleTopics().filter((t) => t.category === categoryId)

const categoryGuides: Record<string, CategoryGuide | undefined> =
  categoryGuidesJson

export type ResolvedGuide<T extends TopicGuide = TopicGuide> = Omit<
  T,
  "issues"
> & {
  issues: (TopicGuide["issues"][number] & { topics: Topic[] })[]
  featuredTopics: Topic[]
  relatedCategories: Category[]
}

/**
 * カテゴリ・テーマの解説に、記事とカテゴリの実体を結び付ける。
 * 記事・カテゴリ id の誤りはビルド時に例外にする。
 * 非公開の記事は表示時に除く（下書き記事を挙げておけるように）。
 */
const resolveGuide = <T extends TopicGuide>(
  guide: T,
  source: string,
  ownCategoryId?: string
): ResolvedGuide<T> => {
  const all = new Set(loadAllTopics().map((t) => t.id))
  const errors: string[] = []
  const topicIds = [
    ...guide.featured,
    ...guide.issues.flatMap((i) => i.topicIds),
  ]
  for (const id of topicIds)
    if (!all.has(id)) errors.push(`記事 ${id} が存在しない`)
  for (const id of guide.related)
    if (!getCategory(id) || id === ownCategoryId)
      errors.push(`関連カテゴリ ${id} が不正`)
  if (errors.length) throw new Error(`${source}: ${errors.join(", ")}`)
  const visible = (ids: string[]) =>
    ids.map((id) => getTopic(id)).filter((t): t is Topic => !!t)
  return {
    ...guide,
    featuredTopics: visible(guide.featured),
    issues: guide.issues.map((i) => ({ ...i, topics: visible(i.topicIds) })),
    relatedCategories: guide.related.map((id) => getCategory(id)!),
  }
}

/** カテゴリページの解説 */
export const getCategoryGuide = (categoryId: string) => {
  const guide = categoryGuides[categoryId]
  return (
    guide &&
    resolveGuide(guide, `category-guides.json (${categoryId})`, categoryId)
  )
}

export const categoryGuideIds = () => Object.keys(categoryGuides)

/** テーマ別まとめ。カテゴリをまたいで、同じ疑問の流れで読む記事を集める */
export const themes: Theme[] = themesJson
export const themePath = (id: string) => `/themes/${id}/`

export const getTheme = (id: string) => {
  const theme = themes.find((t) => t.id === id)
  if (!theme) return undefined
  const guide = resolveGuide(theme, `themes.json (${id})`)
  const topics = [
    ...new Map(
      guide.issues.flatMap((i) => i.topics).map((t) => [t.id, t])
    ).values(),
  ]
  return { ...guide, topics }
}

/** 記事が含まれるテーマ */
export const getThemesOfTopic = (topicId: string) =>
  themes.filter((t) => t.issues.some((i) => i.topicIds.includes(topicId)))

const studyGuides: StudyGuides = studyGuidesJson
export const studyGuidesUpdatedAt = studyGuides.updatedAt

/** 学習用ページの項目に記事を結び付ける。公開されていない記事の指定は例外にする */
const resolveStudyItems = <T extends { topicId: string }>(
  groups: { title: string; items: T[] }[]
) =>
  groups.map((g) => ({
    ...g,
    items: g.items.map((item) => {
      const topic = getTopic(item.topicId)
      if (!topic)
        throw new Error(
          `study-guides.json: 記事 ${item.topicId} が存在しないか、公開されていない`
        )
      return { ...item, topic }
    }),
  }))

export const getDebateGroups = () => resolveStudyItems(studyGuides.debate)
export const getEssayGroups = () => resolveStudyItems(studyGuides.essay)

/**
 * 関連記事: 明示指定（related の順）→ 共通タグの多い順 に最大 limit 件。
 * カテゴリが同じというだけの記事は関連性が低いことが多いため自動では選ばない。
 * 共通タグが同数なら同カテゴリ・本文中でリンクしていない記事を優先する。
 */
export const getRelatedTopics = (topic: Topic, limit = 3): Topic[] => {
  const visible = getVisibleTopics().filter((t) => t.id !== topic.id)
  const explicit = topic.related
    .map((id) => visible.find((t) => t.id === id))
    .filter((t): t is Topic => Boolean(t))
  const linked = new Set(topic.linkedTopicIds ?? [])
  const byTags = visible
    .filter((t) => !topic.related.includes(t.id))
    .map((t) => ({
      t,
      shared: t.tags.filter((tag) => topic.tags.includes(tag)).length,
    }))
    .filter(({ shared }) => shared > 0)
    .sort(
      (a, b) =>
        b.shared - a.shared ||
        Number(b.t.category === topic.category) -
          Number(a.t.category === topic.category) ||
        Number(linked.has(a.t.id)) - Number(linked.has(b.t.id)) ||
        byNewest(a.t, b.t)
    )
    .map(({ t }) => t)
  return [...explicit, ...byTags].slice(0, limit)
}

const collectText = (t: Topic): string =>
  stripInlineLinks(
    [
      t.lead,
      t.answer?.text,
      ...(t.answer?.points ?? []),
      ...t.sections.flatMap((s) =>
        s.blocks.flatMap((b) =>
          b.type === "list"
            ? b.items
            : b.type === "figures"
              ? b.items.map((f) => `${f.label}${f.value}${f.note ?? ""}`)
              : [b.text]
        )
      ),
      ...t.discussion.map((d) => ("text" in d ? d.text : "")),
      ...Object.values(t.summary).flatMap((v) =>
        (v as unknown[]).map((x) =>
          typeof x === "string" ? x : Object.values(x as object).join("")
        )
      ),
      ...t.takeaways,
      ...t.furtherQuestions,
    ].join("")
  )

/** 読了目安（分）。データに指定がなければ 1分=500字 で算出 */
export const readingTimeOf = (t: Topic) =>
  t.readingTime ?? Math.max(1, Math.ceil(collectText(t).length / 500))

/** public 配下に画像が存在すればそのパスを、なければ null を返す */
export const resolveImage = (src?: string): string | null => {
  if (!src) return null
  return fs.existsSync(path.join(PUBLIC_DIR, src)) ? src : null
}

/** public 配下の PNG 画像のサイズ（PNG 以外・存在しない場合は undefined） */
export const pngSizeOf = (
  src?: string
): { width: number; height: number } | undefined => {
  const file = src && resolveImage(src) && path.join(PUBLIC_DIR, src)
  if (!file) return undefined
  const buf = Buffer.alloc(24)
  const fd = fs.openSync(file, "r")
  try {
    fs.readSync(fd, buf, 0, 24, 0)
  } finally {
    fs.closeSync(fd)
  }
  // シグネチャ (8byte) の後の IHDR チャンクに幅・高さが入る
  if (buf.toString("ascii", 12, 16) !== "IHDR") return undefined
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) }
}

export const toCardData = (t: Topic): TopicCardData => ({
  id: t.id,
  title: t.title,
  description: t.description,
  category: getCategory(t.category)!,
  type: getArticleType(t.type),
  publishedAt: t.publishedAt,
  updatedAt: t.updatedAt,
  readingTime: readingTimeOf(t),
  thumbnail: resolveImage(t.thumbnail),
  status: t.status,
  participants: t.participants.map(
    ({ id, name, icon, persona, character }) => ({
      id,
      name,
      icon,
      persona,
      ...(character ? { character } : {}),
    })
  ),
  messageCount: t.discussion.filter((d) => "speaker" in d).length,
  firstMessage: (() => {
    const m = t.discussion.find((d): d is DiscussionMessage => "speaker" in d)
    return m ? { speaker: m.speaker, text: stripInlineLinks(m.text) } : null
  })(),
})

export const topicPath = (id: string) => `/topics/${id}/`
/** ビルド時に生成する記事の OGP 画像（app/topics/[id]/og.png/route.tsx） */
export const topicOgImagePath = (id: string) => `/topics/${id}/og.png`
export const categoryPath = (id: string) => `/categories/${id}/`

/** キャラクターが登場する記事（表示対象のみ・新しい順） */
export const getTopicsByCharacter = (characterId: string) =>
  getVisibleTopics().filter((t) =>
    t.participants.some((p) => p.character === characterId)
  )

/** 記事の企画候補（カテゴリ別）。未作成の記事であり、ページは生成しない */
export const articlePlanGroups = articlePlansJson as ArticlePlanGroup[]
