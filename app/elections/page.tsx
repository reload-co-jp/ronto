import Link from "next/link"
import { TopicGrid } from "@/components/topic/TopicCard"
import { Breadcrumbs } from "@/components/ui/Breadcrumbs"
import {
  Container,
  PageHeader,
  Section,
  SectionHeading,
} from "@/components/ui/primitives"
import { Prose } from "@/components/ui/Prose"
import { css, mq, Style } from "@/components/ui/Style"
import electionsJson from "@/content/elections.json"
import {
  getTopic,
  getVisibleTopics,
  themePath,
  toCardData,
  topicPath,
} from "@/lib/content"
import { formatDate } from "@/lib/format"
import { pageMetadata } from "@/lib/seo"
import { ElectionFeature } from "@/lib/types"

/** 選挙特集（content/elections.json）。争点ごとに各政党・候補者の公約を並べて比較できる */
const features = (electionsJson as { features: ElectionFeature[] }).features

const description =
  "2027年4月の統一地方選の日程と、選挙の前に知っておきたい仕組みをまとめた特集ページです。期日前投票のやり方や白票の扱いなど、投票の疑問に答える記事も案内しています。"

export const metadata = pageMetadata({
  title: "選挙特集｜統一地方選2027の日程と投票の基礎知識",
  description,
  path: "/elections/",
})

const styles = css`
  .Issue {
    background: var(--c-surface);
    border-radius: var(--radius);
    padding: 20px;
    border: 1px solid var(--c-ink);
  }
  .Issue + .Issue {
    margin-top: 16px;
  }
  .Issue_title {
    font-size: 1.1rem;
    margin-bottom: 12px;
  }
  .Issue_positions {
    display: grid;
    gap: 10px;
    list-style: none;
  }
  ${mq.tablet} {
    .Issue_positions {
      grid-template-columns: repeat(2, 1fr);
    }
  }
  .Issue_position {
    background: var(--c-bg);
    border-radius: var(--radius-sm);
    padding: 12px 14px;
    font-size: 0.9rem;
  }
  .Issue_name {
    font-weight: 700;
    display: block;
  }
  .Issue_src {
    font-size: 0.75rem;
  }
  .Schedule {
    overflow-x: auto;
    margin-bottom: 12px;
  }
  .Schedule table {
    width: 100%;
    border-collapse: collapse;
    background: var(--c-surface);
    font-size: 0.92rem;
  }
  .Schedule th,
  .Schedule td {
    border: 1px solid var(--c-ink);
    padding: 10px 14px;
    text-align: left;
  }
  .Schedule thead th {
    background: var(--c-yellow);
    white-space: nowrap;
  }
  .Schedule_src {
    font-size: 0.8rem;
    color: var(--c-text-sub);
  }
  .Feature_links {
    list-style: none;
    display: grid;
    gap: 6px;
    margin-top: 20px;
  }
  .Feature_links a {
    color: var(--c-navy);
    font-weight: 600;
  }
`

const ElectionsPage = () => {
  const electionTopics = getVisibleTopics()
    .filter((t) => t.type === "election")
    .map(toCardData)
  return (
    <Container>
      <Style id="ElectionsPage">{styles}</Style>
      <Breadcrumbs items={[{ name: "選挙・特集", href: "/elections/" }]} />
      <PageHeader eyebrow="ELECTION" title="選挙の前に" lead={description} />

      {features.map((f) => (
        <Section key={f.id} labelledBy={`feature-${f.id}`}>
          <SectionHeading id={`feature-${f.id}`} title={f.title} />
          <p style={{ marginBottom: 20 }}>
            {!f.schedule && <>投票日：{formatDate(f.electionDate)} ／ </>}
            {f.description}
          </p>
          {f.schedule && (
            <div className="Schedule">
              <table>
                <thead>
                  <tr>
                    <th scope="col">選挙</th>
                    <th scope="col">告示日</th>
                    <th scope="col">投票日</th>
                  </tr>
                </thead>
                <tbody>
                  {f.schedule.map((s) => (
                    <tr key={s.label}>
                      <th scope="row">{s.label}</th>
                      <td>{formatDate(s.notice)}</td>
                      <td>{formatDate(s.election)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {f.source && (
            <p className="Schedule_src">
              出典：
              <a href={f.source.url} target="_blank" rel="noopener noreferrer">
                {f.source.title}
              </a>
            </p>
          )}
          {f.topicIds && (
            <ul className="Feature_links">
              {f.topicIds
                .map((id) => getTopic(id))
                .filter((t) => t !== undefined)
                .map((t) => (
                  <li key={t.id}>
                    <Link href={topicPath(t.id)}>→ {t.title}</Link>
                  </li>
                ))}
            </ul>
          )}
          {f.issues.map((issue) => (
            <div className="Issue" key={issue.id}>
              <h3 className="Issue_title">{issue.title}</h3>
              <ul className="Issue_positions">
                {issue.positions.map((p) => (
                  <li className="Issue_position" key={p.name}>
                    <span className="Issue_name">{p.name}</span>
                    {p.summary}{" "}
                    <a
                      className="Issue_src"
                      href={p.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      出典
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </Section>
      ))}

      <Section labelledBy="election-topics">
        <SectionHeading id="election-topics" title="「選挙の前に」の記事" />
        {electionTopics.length > 0 ? (
          <TopicGrid topics={electionTopics} />
        ) : (
          <Prose>
            <p className="Prose_box">
              選挙に関する記事は現在準備中です。公開まで、
              <Link href="/categories/politics/">政治・行政</Link>
              カテゴリの記事もご覧ください。
            </p>
          </Prose>
        )}
      </Section>

      <Section labelledBy="election-theme">
        <SectionHeading id="election-theme" title="もっとくわしく知る" />
        <p>
          小選挙区制の理由や国会議員の定数など、制度の全体像は
          <Link href={themePath("election-system")}>選挙の仕組みのまとめ</Link>
          で順番に読めます。
        </p>
      </Section>

      <Section labelledBy="election-policy">
        <SectionHeading id="election-policy" title="選挙特集の方針" />
        <Prose>
          <ul>
            <li>
              政党・候補者の主張は、公式サイトや選挙公報などの一次情報から引用し、出典を明記します。
            </li>
            <li>
              AIによる議論・分析と、実際の政党・候補者の主張ははっきり分けて掲載します。
            </li>
            <li>特定の政党・候補者への投票を呼びかけることはありません。</li>
            <li>
              掲載順は五十音順など機械的な基準とし、評価や順位付けを意味しません。
            </li>
          </ul>
        </Prose>
      </Section>
    </Container>
  )
}

export default ElectionsPage
