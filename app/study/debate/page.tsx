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
import { getDebateGroups, topicPath } from "@/lib/content"
import { collectionJsonLd, pageMetadata } from "@/lib/seo"

const ARGUMENTS_MAX = 3

const groups = getDebateGroups()
const count = groups.flatMap((g) => g.items).length
const title = `ディベートのテーマ一覧${count}選｜賛成・反対の根拠つき`
const description =
  "授業や練習で使える、政治・社会のディベートのテーマ一覧です。消費税、最低賃金、男女別学、選択的夫婦別姓などの論題ごとに、賛成側・反対側の主な根拠と、出典つきの解説記事をまとめています。"
const path = "/study/debate/"

export const metadata = pageMetadata({ title, description, path })

const DebatePage = () => (
  <Container>
    <Breadcrumbs items={[{ name: "ディベートのテーマ一覧", href: path }]} />
    <PageHeader eyebrow="STUDY" title={title} lead={description} />
    <Section labelledBy="how-to">
      <SectionHeading id="how-to" title="使い方" />
      <Prose>
        <ul>
          <li>
            論題を選んだら、自分の意見と反対の側からも根拠を考えてみてください。
          </li>
          <li>
            ここに挙げた根拠は出発点です。数字や制度を引用するときは、解説記事の「参考情報・出典」から元の資料を確かめてください。
          </li>
          <li>
            賛成・反対の並びは優劣を示すものではなく、RonToが特定の立場をすすめるものでもありません。
          </li>
        </ul>
      </Prose>
    </Section>
    {groups.map((g, i) => (
      <Section key={g.title} labelledBy={`group-${i}`}>
        <SectionHeading id={`group-${i}`} title={g.title} />
        <StudyCards>
          {g.items.map(({ motion, topic }) => (
            <StudyCard
              key={motion}
              heading={motion}
              topic={topic}
              linkLabel="くわしい解説と出典"
              columns={[
                {
                  title: "賛成側の主な根拠",
                  items: topic.summary.argumentsFor.slice(0, ARGUMENTS_MAX),
                },
                {
                  title: "反対側の主な根拠",
                  items: topic.summary.argumentsAgainst.slice(0, ARGUMENTS_MAX),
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
        文章で意見をまとめる練習には、
        <Link href="/study/essay/">小論文の時事テーマ</Link>
        も使えます。
      </p>
    </Section>
    <JsonLd
      data={collectionJsonLd({
        name: title,
        description,
        path,
        items: groups.flatMap((g) =>
          g.items.map((i) => ({ name: i.motion, path: topicPath(i.topicId) }))
        ),
      })}
    />
  </Container>
)

export default DebatePage
