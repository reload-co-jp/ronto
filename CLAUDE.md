# CLAUDE.md

## 記事の追加

- 新しい記事は `"status": "published"` で作成し、そのまま公開する。下書き（`draft`）で追加してユーザーに公開の可否を確認するフローは取らない
- 作成後は `pnpm test` と `pnpm build` が通ることを確認し、README の公開本数・一覧を更新して main に push する
- 記事には検索キーワードを含む `seoTitle`（40字以内）を必ず付ける。本文で扱っていない語は入れない
- 出典上の要確認事項は `editorial.notes` に残す
