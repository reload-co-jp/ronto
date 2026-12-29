import Link from "next/link"
import { ReactNode } from "react"
import { css, mq, Style } from "@/components/ui/Style"
import { topicPath } from "@/lib/content"
import { Topic } from "@/lib/types"

const styles = css`
  .StudyCards {
    display: grid;
    gap: 20px;
  }
  .StudyCard {
    background: var(--c-surface);
    border: 1px solid var(--c-ink);
    border-radius: var(--radius);
    padding: 20px;
    display: grid;
    gap: 14px;
  }
  .StudyCard_title {
    font-size: 1.12rem;
    line-height: 1.6;
  }
  .StudyCard_cols {
    display: grid;
    gap: 14px;
  }
  ${mq.tablet} {
    .StudyCard_cols {
      grid-template-columns: repeat(2, 1fr);
    }
  }
  .StudyCard_col {
    background: var(--c-bg);
    border-radius: var(--radius-sm);
    padding: 14px 16px;
  }
  .StudyCard_col h4 {
    font-size: 0.9rem;
    margin-bottom: 6px;
  }
  .StudyCard_col ul {
    padding-left: 1.3em;
    display: grid;
    gap: 6px;
    font-size: 0.92rem;
    line-height: 1.8;
  }
  .StudyCard_date {
    font-size: 0.8rem;
    color: var(--c-text-sub);
  }
  .StudyCard_more a {
    color: var(--c-navy);
    font-weight: 600;
    font-size: 0.92rem;
  }
`

export const StudyCards = ({ children }: { children: ReactNode }) => (
  <>
    <Style id="StudyCards">{styles}</Style>
    <div className="StudyCards">{children}</div>
  </>
)

/** 論題・問い1つ分のカード。columns の内容は記事のまとめから渡す */
export const StudyCard = ({
  heading,
  columns,
  topic,
  linkLabel,
}: {
  heading: string
  columns: { title: string; items: ReactNode[] }[]
  topic: Topic
  linkLabel: string
}) => (
  <article className="StudyCard">
    <h3 className="StudyCard_title">{heading}</h3>
    <div className="StudyCard_cols">
      {columns
        .filter((c) => c.items.length > 0)
        .map((c) => (
          <div className="StudyCard_col" key={c.title}>
            <h4>{c.title}</h4>
            <ul>
              {c.items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
    </div>
    <p className="StudyCard_more">
      <Link href={topicPath(topic.id)}>
        {linkLabel}：{topic.title} →
      </Link>
    </p>
  </article>
)
