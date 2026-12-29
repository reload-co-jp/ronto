import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { RelatedCategories, TopicGuide } from "@/components/topic/TopicGuide"
import { Breadcrumbs } from "@/components/ui/Breadcrumbs"
import { Container, JsonLd, PageHeader } from "@/components/ui/primitives"
import { getTheme, themePath, themes, topicPath } from "@/lib/content"
import { formatDate } from "@/lib/format"
import { collectionJsonLd, pageMetadata } from "@/lib/seo"

export const dynamicParams = false
export const generateStaticParams = () => themes.map((t) => ({ id: t.id }))

type Props = { params: Promise<{ id: string }> }

export const generateMetadata = async ({
  params,
}: Props): Promise<Metadata> => {
  const theme = getTheme((await params).id)
  if (!theme) return {}
  return pageMetadata({
    title: theme.title,
    description: theme.description,
    path: themePath(theme.id),
  })
}

const ThemePage = async ({ params }: Props) => {
  const theme = getTheme((await params).id)
  if (!theme) notFound()
  return (
    <Container>
      <Breadcrumbs
        items={[
          { name: "テーマ別まとめ", href: "/themes/" },
          { name: theme.name, href: themePath(theme.id) },
        ]}
      />
      <PageHeader eyebrow="THEME" title={theme.title} lead={theme.lead}>
        <p
          style={{
            marginTop: 12,
            fontSize: "0.8rem",
            color: "var(--c-text-sub)",
          }}
        >
          更新日{" "}
          <time dateTime={theme.updatedAt}>{formatDate(theme.updatedAt)}</time>
        </p>
      </PageHeader>
      <TopicGuide guide={theme} overviewTitle="このテーマの全体像" />
      <RelatedCategories categories={theme.relatedCategories} />
      <JsonLd
        data={collectionJsonLd({
          name: theme.title,
          description: theme.description,
          path: themePath(theme.id),
          items: theme.topics.map((t) => ({
            name: t.title,
            path: topicPath(t.id),
          })),
        })}
      />
    </Container>
  )
}

export default ThemePage
