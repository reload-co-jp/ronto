import Link from "next/link"
import { css, mq, Style } from "@/components/ui/Style"
import { themePath } from "@/lib/content"
import { Theme } from "@/lib/types"

const styles = css`
  .ThemeLinks {
    list-style: none;
    display: grid;
    gap: 14px;
  }
  ${mq.tablet} {
    .ThemeLinks {
      grid-template-columns: repeat(2, 1fr);
    }
  }
  .ThemeLinks_link {
    display: grid;
    gap: 6px;
    align-content: start;
    height: 100%;
    text-decoration: none;
    background: var(--c-surface);
    border: 1px solid var(--c-ink);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    padding: 18px 20px;
  }
  .ThemeLinks_name {
    font-weight: 700;
    color: var(--c-navy);
  }
  .ThemeLinks_link:hover .ThemeLinks_name {
    text-decoration: underline;
  }
  .ThemeLinks_lead {
    font-size: 0.88rem;
    line-height: 1.8;
    color: var(--c-text-sub);
  }
`

/** テーマ別まとめページへのリンク一覧 */
export const ThemeLinks = ({ themes }: { themes: Theme[] }) => (
  <>
    <Style id="ThemeLinks">{styles}</Style>
    <ul className="ThemeLinks">
      {themes.map((t) => (
        <li key={t.id}>
          <Link className="ThemeLinks_link" href={themePath(t.id)}>
            <span className="ThemeLinks_name">{t.name}のまとめ →</span>
            <span className="ThemeLinks_lead">{t.lead}</span>
          </Link>
        </li>
      ))}
    </ul>
  </>
)
