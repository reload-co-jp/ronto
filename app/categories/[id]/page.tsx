import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ThemeLinks } from "@/components/topic/ThemeLinks"
import { TopicGrid } from "@/components/topic/TopicCard"
import { RelatedCategories, TopicGuide } from "@/components/topic/TopicGuide"
import { Breadcrumbs } from "@/components/ui/Breadcrumbs"
import {
  Container,
  JsonLd,
  PageHeader,
  Section,
  SectionHeading,
} from "@/components/ui/primitives"
import {
  categories,
  categoryPath,
  getCategory,
  getCategoryGuide,
  getTopicsByCategory,
  themes,
  toCardData,
  topicPath,
} from "@/lib/content"
import { collectionJsonLd, pageMetadata } from "@/lib/seo"

export const dynamicParams = false
export const generateStaticParams = () => categories.map((c) => ({ id: c.id }))

type Props = { params: Promise<{ id: string }> }

export const generateMetadata = async ({
  params,
}: Props): Promise<Metadata> => {
  const c = getCategory((await params).id)
  if (!c) return {}
  const guide = getCategoryGuide(c.id)
  return pageMetadata({
    title: guide?.title ?? `${c.name}の記事一覧`,
    description:
      guide?.description ??
      `${c.name}に関するRonToの記事一覧。${c.description}`,
    path: categoryPath(c.id),
  })
}

const CategoryPage = async ({ params }: Props) => {
  const category = getCategory((await params).id)
  if (!category) notFound()
  const guide = getCategoryGuide(category.id)
  const topics = getTopicsByCategory(category.id).map(toCardData)
  const guideThemes = themes.filter((t) => t.related.includes(category.id))
  return (
    <Container>
      <Breadcrumbs
        items={[
          { name: "カテゴリ", href: "/categories/" },
          { name: category.name, href: categoryPath(category.id) },
        ]}
      />
      <PageHeader
        eyebrow="CATEGORY"
        title={guide?.title ?? category.name}
        lead={category.description}
      />
      {guide && (
        <TopicGuide guide={guide} overviewTitle="このカテゴリで扱うこと" />
      )}
      <Section labelledBy="latest">
        <SectionHeading
          id="latest"
          en="LATEST"
          title={`${category.name}の新着記事`}
        />
        {topics.length > 0 ? (
          <TopicGrid topics={topics} />
        ) : (
          <p
            style={{
              background: "var(--c-surface)",
              borderRadius: "var(--radius)",
              padding: 32,
              color: "var(--c-text-sub)",
            }}
          >
            このカテゴリの記事は準備中です。
            <Link href="/topics/">ほかのトピック</Link>もご覧ください。
          </p>
        )}
      </Section>
      {guideThemes.length > 0 && (
        <Section labelledBy="themes">
          <SectionHeading id="themes" en="THEMES" title="テーマ別まとめ" />
          <ThemeLinks themes={guideThemes} />
        </Section>
      )}
      {guide && <RelatedCategories categories={guide.relatedCategories} />}
      <JsonLd
        data={collectionJsonLd({
          name: guide?.title ?? `${category.name}の記事一覧`,
          description: guide?.description ?? category.description,
          path: categoryPath(category.id),
          items: topics.map((t) => ({ name: t.title, path: topicPath(t.id) })),
        })}
      />
    </Container>
  )
}

export default CategoryPage
