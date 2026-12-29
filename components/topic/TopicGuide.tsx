import Link from "next/link"
import { TopicGrid } from "@/components/topic/TopicCard"
import { Section, SectionHeading } from "@/components/ui/primitives"
import { css, mq, Style } from "@/components/ui/Style"
import {
  categoryPath,
  ResolvedGuide,
  toCardData,
  topicPath,
} from "@/lib/content"
import { Category } from "@/lib/types"

const styles = css`
  .TopicGuide_intro {
    display: grid;
    gap: 12px;
    line-height: 1.95;
    max-width: 760px;
  }
  .TopicGuide_issues {
    list-style: none;
    display: grid;
    gap: 16px;
  }
  ${mq.desktop} {
    .TopicGuide_issues {
      grid-template-columns: repeat(3, 1fr);
    }
  }
  .TopicGuide_issue {
    background: var(--c-surface);
    border: 1px solid var(--c-ink);
    border-radius: var(--radius-sm);
    padding: 18px 20px;
    display: grid;
    gap: 10px;
    align-content: start;
  }
  .TopicGuide_issue h3 {
    font-size: 1.02rem;
    line-height: 1.6;
  }
  .TopicGuide_issue p {
    font-size: 0.92rem;
    line-height: 1.85;
    color: var(--c-text-sub);
  }
  .TopicGuide_links {
    list-style: none;
    display: grid;
    gap: 4px;
    font-size: 0.92rem;
  }
  .TopicGuide_links a,
  .TopicGuide_related a {
    color: var(--c-navy);
    font-weight: 600;
  }
  .TopicGuide_basics {
    display: grid;
    gap: 14px;
    max-width: 760px;
  }
  .TopicGuide_basics dt {
    font-weight: 700;
  }
  .TopicGuide_basics dd {
    line-height: 1.85;
    color: var(--c-text-sub);
  }
  .TopicGuide_related {
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    gap: 8px 20px;
  }
`

/** カテゴリ・テーマのページで共通の解説（概要・主な論点・用語・まず読みたい記事） */
export const TopicGuide = ({
  guide,
  overviewTitle,
}: {
  guide: Pick<ResolvedGuide, "intro" | "issues" | "basics" | "featuredTopics">
  overviewTitle: string
}) => (
  <>
    <Style id="TopicGuide">{styles}</Style>
    <Section labelledBy="overview">
      <SectionHeading id="overview" title={overviewTitle} />
      <div className="TopicGuide_intro">
        {guide.intro.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
    </Section>
    <Section labelledBy="issues">
      <SectionHeading id="issues" en="ISSUES" title="主な論点" />
      <ul className="TopicGuide_issues">
        {guide.issues.map((issue) => (
          <li key={issue.title} className="TopicGuide_issue">
            <h3>{issue.title}</h3>
            <p>{issue.text}</p>
            {issue.topics.length > 0 && (
              <ul className="TopicGuide_links">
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
      <SectionHeading id="basics" en="BASICS" title="はじめに押さえたい用語" />
      <dl className="TopicGuide_basics">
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
)

export const RelatedCategories = ({ categories }: { categories: Category[] }) =>
  categories.length > 0 && (
    <>
      <Style id="TopicGuide">{styles}</Style>
      <Section labelledBy="related-categories" style={{ paddingBottom: 64 }}>
        <SectionHeading id="related-categories" title="関連するカテゴリ" />
        <ul className="TopicGuide_related">
          {categories.map((c) => (
            <li key={c.id}>
              <Link href={categoryPath(c.id)}>{c.name} →</Link>
            </li>
          ))}
        </ul>
      </Section>
    </>
  )
