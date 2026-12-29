# RonTo

**政治を知らなくても、政治について考えられる場所。**

https://rnt.reload.co.jp ／ 運営：株式会社リロード

政治・社会・経済の素朴な疑問を、立場の異なる複数のAIによるディスカッション形式で整理する読み物メディアです。

## 技術スタック

- Next.js 16（App Router / Static Export）・React 19・TypeScript
- CSS-in-JS：React 19 の `<style href precedence>` を使った自前の軽量実装（`components/ui/Style.tsx`）。ランタイム依存なし、サーバーコンポーネントでも利用可。Tailwind CSS は不使用
- データベースなし。記事は `content/topics/*.json` で管理
- GitHub Pages へ GitHub Actions でデプロイ（独自ドメイン `public/CNAME`）

## スクリプト

| コマンド                       | 説明                                               |
| ------------------------------ | -------------------------------------------------- |
| `pnpm dev`                     | 開発サーバー（下書き記事も表示される）             |
| `pnpm build`                   | 本番ビルド（`out/` に出力。公開記事のみ）          |
| `pnpm preview`                 | 下書きを含めたビルド（確認用。デプロイしないこと） |
| `pnpm test`                    | テスト（全記事データの検証を含む）                 |
| `pnpm lint`                    | ESLint                                             |
| `pnpm typecheck`               | 型チェック                                         |
| `pnpm format` / `format:check` | Prettier                                           |
| `pnpm video <記事ID>`          | ショート動画の生成（準備は `video/README.md`）     |

## ディレクトリ構成

```
app/                     ページ（App Router）
  page.tsx               トップ
  topics/                記事一覧・記事詳細 /topics/{id}/
  categories/            カテゴリ一覧・カテゴリ別一覧
  characters/            キャラクター一覧・プロフィール /characters/{id}/
  themes/                テーマ別まとめ /themes/{id}/
  study/                 学習用ページ（ディベートのテーマ・小論文の時事テーマ）
  elections/ about/ sources/ privacy/
  sitemap.ts robots.ts not-found.tsx
components/
  layout/                ヘッダー・フッター・ロゴ
  topic/                 記事カード・ディスカッション・まとめ等
  ui/                    Style（CSS-in-JS）・共通部品・パンくず
content/
  topics/*.json          記事データ（1記事1ファイル）
  templates/topic.template.json  記事テンプレート（全フィールドの記入例）
  categories.json        カテゴリ定義
  category-guides.json   カテゴリページの解説（概要・主な論点・用語・まず読みたい記事・関連カテゴリ）
  themes.json            テーマ別まとめページの解説（カテゴリをまたいで記事を集める）
  study-guides.json      学習用ページの論題・問いと、参照する記事
  article-types.json     記事形式（WHY / DISCUSSION / BENEFIT / COMPARISON / ELECTION）
  personas.json          標準の登場人物（生活者・経済・社会保障・行政・地方・進行役）
  characters.json        公式キャラクター（4匹）のプロフィール・配色・画像
  article-plans.json     記事の企画候補（カテゴリ別。未作成のためページは生成しない）
  elections.json         選挙特集データ（日程・政策比較）
lib/
  types.ts               コンテンツの型定義
  validate.ts            記事データの検証（ビルド時に実行）
  content.ts             読み込み・公開制御・関連記事・読了時間・カテゴリ解説
  inline-links.ts        本文内リンク記法 [テキスト](/path/) の解析
  seo.ts site.ts         メタデータ・サイト設定
video/                   ショート動画の台本と生成スクリプト（手順は video/README.md）
public/
  images/topics/         アイキャッチ画像（{id}.webp）
  og-default.png         デフォルトOGP画像
```

## 記事の追加・公開

1. `content/templates/topic.template.json` を `content/topics/{id}.json` としてコピーする（`id` とファイル名を一致させる。半角英小文字・数字・ハイフン）
2. 本文（`sections`）、登場人物（`participants`）、議論（`discussion`）、まとめ（`summary`）、出典（`sources`）を記入する
3. 画像を `public/images/topics/{id}.webp` に置く（なくてもカテゴリ色のフォールバック画像が表示される）
4. `"status": "published"` で作成し、`pnpm test`・`pnpm build` が通ることを確認する（下書きを経由せず直接公開する）
5. main に push すると自動でデプロイされる

ポイント:

- `status`：`draft`（下書き・本番非表示）／`published`（公開）／`archived`（非公開）。本番には `published` だけが出力され、それ以外の URL は 404 になる
- 公開記事は `publishedAt`・`sources`・`sections`・`discussion`・`summary.points` が必須。満たさない場合はビルドとテストが失敗する
- 登場人物は `{ "id": "consumer", "persona": "consumer" }` のように `personas.json` を参照でき、`name`・`stance` などを記事ごとに上書きできる。テーマに応じて独自の役割も定義可能
- 議論の発言には `kind`（質問・もしも・反論・共感・事実確認・提案・まとめ）を付けられる。`hypothetical`（もしも）は「もし消費税がゼロなら？」のような極端な仮定で論点をあぶり出す発言で、事実と区別できるよう専用ラベルで表示する。仮定のあとには出典のある事実で検証する発言を続け、仮定で議論を終えない（検証でエラーになる）
- 議論の終盤には「深掘り：〜」の区切りで、「なぜ？」の連鎖と反論の応酬を経て、意見が割れたまま終わる論点を置く。その論点は `summary.openQuestions` にも記載する
- 本文・議論・事実には `sourceIds` で出典を紐付けられ、本文中に [1] 形式の出典番号が表示される
- 統計・制度には `asOf`（基準日）や対象期間を付ける。内容を更新したら `updatedAt` を更新する（記事上部に更新日が表示される）
- `seoTitle` は検索結果（`<title>`・OGP・構造化データ）用のタイトル。表示タイトル `title` は短い問いかけのままにし、`seoTitle` には実際に検索されそうな語（例：「〇〇とは」「メリット・デメリット」「理由」「わかりやすく」）を前半に入れる。40字以内。記事本文で扱っていない語は入れない
- `answer`（`text` と任意の `points`）は記事冒頭の「先に結論」。問いへの答えを最初に示す。本文に出典のある内容だけで書く
- 記事全体の `asOf` は「情報の基準日」として記事上部に表示する。審議中の法案や企業の経営体制など、状況が変わりうる記事に付ける
- `sections` は雑談の前に番号付きの見出しで表示される。基本情報・背景、データ（調査時期・対象・出典付き）、事実と解釈・立場の違いを書き、雑談では基礎知識を繰り返さない
- 本文（paragraph・callout・list）、雑談の発言、`answer.text` では `[説明的なリンクテキスト](/topics/{id}/)` の形でサイト内リンクを書ける。サイト内パス（`/` で始まり `/` で終わる）のみ許可し、存在しない記事・非公開記事へのリンクはビルドエラーになる。「こちら」などのリンクテキストは使わない
- トップの注目トピックには `publishedAt` の新しい順に3本、「新着の雑談」にはその次の6本を自動で表示する（同日の記事は id 順）。`related` で関連記事を明示指定（指定順に表示）。足りない分は共通タグの多い記事から自動で補い、同じカテゴリというだけの記事は選ばない。本文中ですでにリンクしている記事は後回しにする
- 公開記事は、ほかの公開記事（本文中のリンクか関連記事）から1本以上リンクされている必要がある。リンクのない記事があるとテストが失敗するので、新しい記事を追加したら、関連する既存記事の本文にもリンクを足す
- `readingTime` を省略すると本文量から自動算出

## 初期コンテンツの状況

初期の20テーマすべてに、チャット形式のAIディスカッション（メインコンテンツ）を作成済み。

- 公開（80本。初期20テーマすべてと、企画候補などから作成した `ldp-regional-strength`・`japanese-religiosity`・`education-civil-servants-restrictions`・`nvidia-ceo-ai-bubble`・`president-stock-trading`・`political-organizations-accounting`・`criminal-responsibility`、2026-11-18 に企画候補24本すべてを記事化して公開、2026-12-11 に `sexual-minorities-mental-illness`・`nisa-ponzi-scheme`・`diet-scandal-separate-venue`、2026-12-12 に `why-single-member-districts`、2026-12-13 に `pachinko-three-shop-system`・`public-gambling-legal`・`why-elderly-medical-costs-low`、2026-12-24 に `benefits-of-cutting-diet-seats`・`why-boj-raises-rates`・`rejected-bill-passed`・`yen-intervention-limits`・`electricity-subsidy-on-off`・`rice-price-fall-farmers`・`nursing-care-20-percent`・`imperial-house-law-revision`・`otc-similar-drug-extra-charge`・`high-cost-medical-care-cap`・`school-lunch-free-remaining-cost`・`bicycle-blue-ticket`・`employment-for-skill-development`・`child-support-levy-single-tax`・`foreign-crime-statistics`、2026-12-25 に `civilian-control-necessity`、2026-12-30 に `unified-local-elections`・`early-voting`・`blank-vote`・`overturn-vs-override-vote`・`child-support-levy-who-pays`・`worker-support-payment` を追加）：数値・制度は政府等の一次情報で確認できる範囲に限定して記述
- 国会審議中のテーマ（`selective-surname`）は、2026-11-16 時点の審議状況を記載。成立・修正があれば本文と `updatedAt` を更新する
- 食料品の消費税減税（`consumption-tax`）は、2026-12-14 に成立・12-18 に公布されたことを反映済み。支援金（`worker-support-payment`）は、2026-12-30 時点の政府案の金額・条件で記載。政令が公布されたら、両方の記事と `content/themes.json` を更新する
- 衆議院の定数削減（`number-of-diet-members`・`two-party-system`・`benefits-of-cutting-diet-seats`）は、2026-12-23 に成立したことを反映済み。施行されたら定数の数値を更新する
- 日銀の利上げ（`why-boj-raises-rates`・`weak-yen`）は、2026-12-18 の決定（政策金利1.5%程度）時点で記載。次の決定で変更があれば本文と `updatedAt` を更新する
- 為替介入（`yen-intervention-limits`）は、2026-11-26 までの実績で記載。11月27日以降分は 2026-12-30 に公表予定で、介入があれば本文と `updatedAt` を更新する
- 電気・ガス料金の補助（`electricity-subsidy-on-off`）は、2027年3月使用分の値引き額が未定。決まったら追記する
- コメの価格（`rice-price-fall-farmers`）は、2026-12-18 公表分（5キロ2,734円）時点で記載。価格や需給見通しが大きく変わったら更新する
- 介護の2割負担（`nursing-care-20-percent`）は、2026-12-23 の決定を伝える報道に基づく。厚生労働省の公表資料と 2027年8月の施行に合わせて更新する
- 皇室典範（`imperial-house-law-revision`）は、2026-10-24 の施行時点で記載。養子縁組や女性皇族の結婚などの動きがあれば更新する
- OTC類似薬（`otc-similar-drug-extra-charge`）は、2027-03-01 の施行前の内容で記載。消費税の扱いが示されたら追記し、施行後に更新する
- 高額療養費（`high-cost-medical-care-cap`）は、2026年8月の見直し時点で記載。2027年8月の所得区分の細分化に合わせて更新する
- 給食費の支援（`school-lunch-free-remaining-cost`）は、2027年度の基準額と中学校の扱いが未確認。2027年度予算案の決定後に確認する
- 自転車の青切符（`bicycle-blue-ticket`）は、2026年4〜9月の暫定値で記載。1年分の件数が公表されたら更新する
- 育成就労（`employment-for-skill-development`）は、2027-04-01 の開始前の内容で記載。受け入れ見込み数（`immigration` にも記載）は 2026-12-15 の閣議決定時点。分野別運用方針の変更や制度の開始に合わせて更新する
- 子ども・子育て支援金（`child-support-levy-single-tax`・`child-support-levy-who-pays`）は、2026-12-25 公表の 2027年度の率（0.29%）と試算を反映済み。2028年度の率が決まったら更新する
- 統一地方選（`unified-local-elections`・`content/elections.json`）は、2027年4月の選挙前の内容で記載。選挙後に投票率・無投票の数値を更新し、選挙特集の日程を片付ける
- 外国人の犯罪（`foreign-crime-statistics`）は、2025年の確定値で記載。2026年の確定値（2027年春の公表見込み）が出たら更新する
- 文民統制（`civilian-control-necessity`）は、特別防衛監察の初期報告案を伝える報道（2026-12-25 の公表前）に基づく。公表された報告の内容に合わせて更新する

## カテゴリページ

`content/category-guides.json` にカテゴリ id ごとの解説を書く。`title`・`description` はカテゴリページの `<title>`・meta description になるため、カテゴリごとに固有の内容にする。`issues[].topicIds`・`featured` には記事 id、`related` にはカテゴリ id を入れる（存在しない id はビルドエラー。非公開記事は表示時に除外）。用語の説明など事実に関わる記述は、該当記事で出典を確認できる範囲にとどめる。

## テーマ別まとめ・学習用ページ・選挙特集

- **テーマ別まとめ**（`content/themes.json` → `/themes/{id}/`）：カテゴリをまたいで、同じ疑問の流れで読める記事を集める。項目はカテゴリページの解説と同じで、`id`・`name`・`lead`・`updatedAt` を加える。タグごとに機械的に作らず、記事が5本以上あり、固有の解説を書けるテーマだけを追加する。記事ページとカテゴリページからは自動でリンクされる
- **学習用ページ**（`content/study-guides.json` → `/study/debate/`・`/study/essay/`）：論題・問いと記事 id だけを書く。根拠・事実・論点は記事の `summary` から自動で表示する。ディベートの論題（`motion`）は、記事の `argumentsFor` が賛成側になる向きで書く
- **選挙特集**（`content/elections.json` → `/elections/`）：`schedule`（告示日・投票日）、`source`（出典）、`topicIds`（関連記事）、`issues`（争点と各政党・候補者の主張）を選挙ごとに書く
- `themes.json`・`study-guides.json` の内容を見直したら `updatedAt` を、選挙特集を更新したら `app/sitemap.ts` の日付を更新する

## ディスカッション（メインコンテンツ）の書き方

記事ページは「友だちどうしの雑談」形式のチャットを中心に構成される（予備知識は折りたたみ、雑談の後にまとめ・出典が続く）。

- `scene`：場面設定（`emoji`・`place`・`time`・`description`）。居酒屋・カフェ・家飲みなど、話題が自然に出てくる場面を2〜3文で書く
- `participants`：`personas.json` の標準キャラクター（ハル＝聞き役、ユイ＝生活者、ケンジ＝経済、ナツミ＝社会保障、タクヤ＝行政、ゴロウ＝地方）を参照できる。`nickname`・`profile` を上書きしたり、記事独自のキャラクターを追加したりできる
- `discussion`：
  - `{ "speaker": "...", "text": "...", "kind": "question", "sourceIds": ["s1"] }` で発言。口調はくだけたタメ口で、1回2〜4文程度
  - `{ "divider": "話題" }` で話題の区切り（TOPIC 1, 2…と表示）
  - `{ "narration": "店員さんがビールを運んでくる。" }` でト書き（場の様子）
  - `kind`：`question`（質問）／`rebuttal`（反論）／`agree`（共感）／`fact`（事実確認）／`idea`（提案）／`summary`（まとめ）
- 雑談の雰囲気でも、統計・制度に触れる発言には必ず出典（`sourceIds`）を付け、事実と意見を混同しない
- 公開記事は発言6件以上が必須

## キャラクター

RonToの公式キャラクターは `content/characters.json` で一元管理する（`lib/characters.ts` で読み込み・検証）。

- カワウソ（`otter`・コツメカワウソ）：Webメディア編集者。読者の代わりに素朴な疑問を投げかける聞き役（チャットでは左側）
- マンチカン（`munchkin`）：シンクタンクの研究員。制度・経済・統計の検証
- ハムスター（`hamster`・ジャンガリアンハムスター）：地方自治体の職員。生活者・地域・当事者の視点
- ペンギン（`penguin`・フンボルトペンギン）：大学の政治学・国際関係の研究者。歴史・国際関係・思想的背景

職業はキャラクター設定であり、実在の専門家としての権威を示すものではない。性格や役割は一貫させるが、政治的な賛否はテーマごとに固定しない。

- 記事では `{ "id": "otter", "character": "otter" }` で参照する。名前・肩書き・アイコンなどはキャラクターから引き継ぎ、記事側の値で上書きできる
- 発言に `"expression"`（`normal`／`happy`／`surprised`／`confused`／`thinking`／`serious`）を付けると表情が変わる
- 記事内のアイコン・名前から `/characters/{id}/` へリンクされ、プロフィールの「登場する記事」は記事データから自動生成される
- 未登録のキャラクター id は、下書きでは通常の登場人物として表示し（フォールバック）、公開記事ではビルドエラーにする。画像がない場合は線画アイコンで表示する
- 画像は `public/images/characters/{id}/` に置き、`content/characters.json` から参照する。表情別画像（`expressionImages`）がない表情は `icon` で表示する

## 企画候補と編集ルール

`content/article-plans.json` に企画候補をカテゴリ別に登録する（`status`：`idea`／`researching`／`writing`）。企画候補はページを生成せず、公開記事として扱わない。執筆を始めたら `topicId` に下書き記事の id を入れ、公開したら企画候補から外す（公開記事を参照しているとテストが失敗する）。

政治・宗教・労働・ジェンダー・教育・移民など意見が分かれるテーマでは、以下を徹底する（`/about/#sensitive-topics` にも掲載）。

- 問いに含まれる前提が正しいかを確認する
- 集団を一枚岩として扱わない
- 事実、主張、分析、推測を区別する
- 制度の説明には法令や公的資料を優先して参照する
- 統計には調査時期、対象、出典を付ける
- 少数意見を不当に排除しない
- 根拠のない疑惑を事実として扱わない
- 特定の政党、宗教、思想、属性への支持・反対を促さない
- AIキャラクターの発言は架空の議論として表示する
- 結論が出ない場合は無理に結論を出さない

## 将来の拡張

- **AI 記事生成**：記事は型付き JSON（`lib/types.ts`）で、`lib/validate.ts` による検証を通るものだけが公開される。生成結果をそのまま検証にかけられる
- **複数 LLM のディスカッション**：`participants` と `discussion` は役割単位の構造なので、役割ごとに別のモデルを割り当てられる。`editorial.models` に使用モデルを記録できる
- **ファクトチェック**：出典は `sources[].id` で本文・議論・事実と紐付いている。`editorial.factCheckedAt` で確認日を管理
- **選挙ごとの政策比較**：`content/elections.json` に争点と各政党・候補者の主張（一次情報 URL 付き）を追加すると `/elections/` に表示される
- 更新履歴・管理画面・読者評価などは、記事 JSON へのフィールド追加と開発環境専用ページで対応できる
