/**
 * 本文中のリンク記法 [アンカーテキスト](/topics/id/)。
 * サイト内パスのみ許可する（外部サイトは出典 sources で示す）。
 * 検証は lib/validate.ts、表示は components/topic/Blocks.tsx の LinkedText。
 */
export const INLINE_LINK_RE = /\[([^\]\n]+)\]\(([^)\s]+)\)/g

/** テキスト中のリンク（アンカーテキストとリンク先）を取り出す */
export const inlineLinksOf = (text: string) =>
  [...text.matchAll(INLINE_LINK_RE)].map((m) => ({
    label: m[1],
    href: m[2],
  }))

/** リンク記法を取り除いたプレーンテキスト（読了時間・メタデータ用） */
export const stripInlineLinks = (text: string) =>
  text.replace(INLINE_LINK_RE, "$1")
