import { ThemeLinks } from "@/components/topic/ThemeLinks"
import { Breadcrumbs } from "@/components/ui/Breadcrumbs"
import { Container, JsonLd, PageHeader } from "@/components/ui/primitives"
import { themePath, themes } from "@/lib/content"
import { collectionJsonLd, pageMetadata } from "@/lib/seo"

const title = "テーマ別まとめ"
const description =
  "消費税と家計の負担、選挙の仕組み、医療費・介護費、外国人・移民。カテゴリをまたいで、ひとつのテーマを順番に読めるまとめページの一覧です。"
const path = "/themes/"

export const metadata = pageMetadata({ title, description, path })

const ThemesPage = () => (
  <Container>
    <Breadcrumbs items={[{ name: title, href: path }]} />
    <PageHeader eyebrow="THEMES" title={title} lead={description} />
    <div style={{ paddingBottom: 64 }}>
      <ThemeLinks themes={themes} />
    </div>
    <JsonLd
      data={collectionJsonLd({
        name: title,
        description,
        path,
        items: themes.map((t) => ({ name: t.title, path: themePath(t.id) })),
      })}
    />
  </Container>
)

export default ThemesPage
