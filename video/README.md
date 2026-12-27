# ショート動画の生成

記事の議論を、縦型（1080×1920）・約60秒の動画にします。完成した動画は `video/out/` に出力され、Git には含まれません。

## 準備

必要なもの：Node.js 24、ffmpeg、[VOICEVOX](https://voicevox.hiroshiba.jp/)

```sh
cd video
npm install --no-package-lock
npx playwright install chromium   # Chromium が未導入の場合
```

ルートの `pnpm install` では動画用のパッケージは入りません。`video` フォルダで `npm` を使ってください。

## 使い方

リポジトリのルートで実行します。動画を作るときは、先に VOICEVOX を起動しておきます（`--check` と `--lines` では不要）。

| コマンド                                    | 説明                                               |
| ------------------------------------------- | -------------------------------------------------- |
| `pnpm video <記事ID> --check`               | 台本の検証と文字のはみ出し確認だけを行う           |
| `pnpm video <記事ID>`                       | 起動中の VOICEVOX の声で動画を作る                 |
| `pnpm video <記事ID> --lines`               | VOICEVOX 用のセリフ一覧を `video/voicevox/` に出力 |
| `pnpm video <記事ID> --voicevox <フォルダ>` | 手作業で調整した wav を使って動画を作る            |

## 記事を追加する

`video/scripts/{記事ID}.json` に台本を書き、`--lines` でセリフ一覧を作り直します。台本は記事の議論を短くしたもので、自動では作られません。

- `text`：字幕。改行位置も指定する（1行13字、3行まで）
- `speech`：読み上げる文。半角コンマと改行は使えない。誤読する語はひらがなにする
- `sourceIds`：記事の `sources` の ID。`fact` と `rebuttal` には必須
- `kind: "hypothetical"`：「もしも」ラベルを表示。次の場面は `rebuttal` にする
- `duration`：場面の秒数。声が収まらなければ少し速くし、それでも足りなければ場面を延ばす
- `panel`：上部の図解。行の配列で、部品は `box` / `big` / `caption` / `arrow` / `dots` / `card`

記事にない数字や事実は入れません。記事を更新したら、台本も見直してください。

## 公開したあと

YouTube に投稿したら、記事の JSON に `"youtubeId"`（URL 末尾の11文字）を追加します。記事の冒頭に動画へのリンクが表示されます。

## 声の設定

配役と話す速さは `video/voices.json` で変更できます。`voicevox` は「キャラ名（スタイル名）」の形で書きます。画面のクレジットには `credit` が入るので、配役を変えたら一緒に直してください。

VOICEVOX の接続先は `http://127.0.0.1:50021` です。変える場合は環境変数 `VOICEVOX_URL` で指定します。

### 読みや抑揚を手作業で直す

1. VOICEVOX で「テキスト読み込み」を選び、`video/voicevox/{記事ID}.txt` を開く
2. 読みと抑揚を直し、必要なら話速を調整する
3. 音声をすべて書き出す。ファイル名は初期設定（`001_キャラ名_….wav`）のまま変えない
4. `pnpm video <記事ID> --voicevox <書き出したフォルダ>` を実行する

## 声の利用条件（2026年12月25日確認）

- VOICEVOX：クレジット表記が必要（最後の画面に自動で入る）。キャラクターごとの規約にも従う
  - [ずんだもん・四国めたん・九州そら](https://zunko.jp/con_ongen_kiyaku.html)：商用可。政治活動やそれにつながる行為、特定の個人・団体・国家の非難や応援を目的とする利用は禁止
  - [玄野武宏](https://virvoxproject.wixsite.com/official/voicevoxの利用規約)：商用可。特定の政治団体の宣伝・過度な称賛・毀損などは禁止

政党や政治家を扱う記事では、公開前に規約を読み直してください。
