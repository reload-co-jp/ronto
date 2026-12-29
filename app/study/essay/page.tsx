import Link from "next/link"
import { StudyCard, StudyCards } from "@/components/topic/StudyCards"
import { Breadcrumbs } from "@/components/ui/Breadcrumbs"
import {
  Container,
  JsonLd,
  PageHeader,
  Section,
  SectionHeading,
} from "@/components/ui/primitives"
import { Prose } from "@/components/ui/Prose"
import { getEssayGroups, topicPath } from "@/lib/content"
import { formatDate } from "@/lib/format"
import { collectionJsonLd, pageMetadata } from "@/lib/seo"

const ITEMS_MAX = 3

/** 記事の内部向けの注記（議論で割れた論点の印）は、学習用ページでは省く */
const plainQuestion = (q: string) => q.replace(/（議論でも意見が割れた）$/, "")

const groups = getEssayGroups()
const count = groups.flatMap((g) => g.items).length
const title = `小論文の時事テーマ${count}選｜論点とデータのまとめ`
const description =
  "小論文の練習に使える時事テーマの一覧です。少子化、円安、医療費の負担、多文化共生、投票率などの問いごとに、押さえておきたい事実と、意見が分かれる論点をまとめています。"
const path = "/study/essay/"

export const metadata = pageMetadata({ title, description, path })

const EssayPage = () => (
  <Container>
    <Breadcrumbs items={[{ name: "小論文の時事テーマ", href: path }]} />
    <PageHeader eyebrow="STUDY" title={title} lead={description} />
    <Section labelledBy="how-to">
      <SectionHeading id="how-to" title="使い方" />
      <Prose>
        <ol>
          <li>「押さえておきたい事実」で、問題の大きさと制度を確かめる。</li>
          <li>「意見が分かれる論点」から、自分が答える問いを1つに絞る。</li>
          <li>
            自分の意見と理由を書いたら、反対の立場からの疑問にも答えてみる。
          </li>
        </ol>
        <p>
          数字には調査の時点があります。引用するときは、解説記事の出典から元の資料を確かめてください。
        </p>
      </Prose>
    </Section>
    {groups.map((g, i) => (
      <Section key={g.title} labelledBy={`group-${i}`}>
        <SectionHeading id={`group-${i}`} title={g.title} />
        <StudyCards>
          {g.items.map(({ question, topic }) => (
            <StudyCard
              key={question}
              heading={question}
              topic={topic}
              linkLabel="くわしい解説と出典"
              columns={[
                {
                  title: "押さえておきたい事実",
                  items: topic.summary.knownFacts
                    .slice(0, ITEMS_MAX)
                    .map((f) => (
                      <>
                        {f.text}
                        {f.asOf && (
                          <span className="StudyCard_date">
                            （{formatDate(f.asOf)}時点）
                          </span>
                        )}
                      </>
                    )),
                },
                {
                  title: "意見が分かれる論点",
                  items: topic.summary.openQuestions
                    .slice(-ITEMS_MAX)
                    .map(plainQuestion),
                },
              ]}
            />
          ))}
        </StudyCards>
      </Section>
    ))}
    <Section labelledBy="next" style={{ paddingBottom: 64 }}>
      <SectionHeading id="next" title="あわせて読む" />
      <p>
        賛成と反対の両方から考える練習には、
        <Link href="/study/debate/">ディベートのテーマ一覧</Link>
        も使えます。
      </p>
    </Section>
    <JsonLd
      data={collectionJsonLd({
        name: title,
        description,
        path,
        items: groups.flatMap((g) =>
          g.items.map((i) => ({ name: i.question, path: topicPath(i.topicId) }))
        ),
      })}
    />
  </Container>
)

export default EssayPage
