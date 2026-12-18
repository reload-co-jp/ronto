import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { TopicGrid } from "@/components/topic/TopicCard"
import { Breadcrumbs } from "@/components/ui/Breadcrumbs"
import {
  Container,
  JsonLd,
  PageHeader,
  Section,
  SectionHeading,
} from "@/components/ui/primitives"
import { css, mq, Style } from "@/components/ui/Style"
import {
  categories,
  categoryPath,
  getCategory,
  getCategoryGuide,
  getTopicsByCategory,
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

const styles = css`
  .CategoryGuide_intro {
    display: grid;
    gap: 12px;
    line-height: 1.95;
    max-width: 760px;
  }
  .CategoryGuide_issues {
    list-style: none;
    display: grid;
    gap: 16px;
  }
  ${mq.desktop} {
    .CategoryGuide_issues {
      grid-template-columns: repeat(3, 1fr);
    }
  }
  .CategoryGuide_issue {
    background: var(--c-surface);
    border: 2px solid var(--c-ink);
    border-radius: var(--radius-sm);
    padding: 18px 20px;
    display: grid;
    gap: 10px;
    align-content: start;
  }
  .CategoryGuide_issue h3 {
    font-size: 1.02rem;
    line-height: 1.6;
  }
  .CategoryGuide_issue p {
    font-size: 0.92rem;
    line-height: 1.85;
    color: var(--c-text-sub);
  }
  .CategoryGuide_links {
    list-style: none;
    display: grid;
    gap: 4px;
    font-size: 0.92rem;
  }
  .CategoryGuide_links a,
  .CategoryGuide_related a {
    color: var(--c-navy);
    font-weight: 600;
  }
  .CategoryGuide_basics {
    display: grid;
    gap: 14px;
    max-width: 760px;
  }
  .CategoryGuide_basics dt {
    font-weight: 700;
  }
  .CategoryGuide_basics dd {
    line-height: 1.85;
    color: var(--c-text-sub);
  }
  .CategoryGuide_related {
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    gap: 8px 20px;
  }
`

const CategoryPage = async ({ params }: Props) => {
  const category = getCategory((await params).id)
  if (!category) notFound()
  const guide = getCategoryGuide(category.id)
  const topics = getTopicsByCategory(category.id).map(toCardData)
  return (
    <Container>
      <Style id="CategoryGuide">{styles}</Style>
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
        <>
          <Section labelledBy="overview">
            <SectionHeading id="overview" title="このカテゴリで扱うこと" />
            <div className="CategoryGuide_intro">
              {guide.intro.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </Section>
          <Section labelledBy="issues">
            <SectionHeading id="issues" en="ISSUES" title="主な論点" />
            <ul className="CategoryGuide_issues">
              {guide.issues.map((issue) => (
                <li key={issue.title} className="CategoryGuide_issue">
                  <h3>{issue.title}</h3>
                  <p>{issue.text}</p>
                  {issue.topics.length > 0 && (
                    <ul className="CategoryGuide_links">
                      {issue.topics.map((t) => (
                        <li key={t.id}>
                          <Link href={topicPath(t.id)}>→ {t.title}</Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </Section>
          <Section labelledBy="basics">
            <SectionHeading
              id="basics"
              en="BASICS"
              title="はじめに押さえたい用語"
            />
            <dl className="CategoryGuide_basics">
              {guide.basics.map((b) => (
                <div key={b.term}>
                  <dt>{b.term}</dt>
                  <dd>{b.text}</dd>
                </div>
              ))}
            </dl>
          </Section>
          {guide.featuredTopics.length > 0 && (
            <Section labelledBy="featured">
              <SectionHeading
                id="featured"
                en="START HERE"
                title="まず読みたい記事"
              />
              <TopicGrid topics={guide.featuredTopics.map(toCardData)} />
            </Section>
          )}
        </>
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
      {guide && guide.relatedCategories.length > 0 && (
        <Section labelledBy="related-categories" style={{ paddingBottom: 64 }}>
          <SectionHeading id="related-categories" title="関連するカテゴリ" />
          <ul className="CategoryGuide_related">
            {guide.relatedCategories.map((c) => (
              <li key={c.id}>
                <Link href={categoryPath(c.id)}>{c.name} →</Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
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
