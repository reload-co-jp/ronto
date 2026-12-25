# ショート動画の生成

記事の議論を、縦型（1080×1920）・約60秒の動画にします。完成した動画は `video/out/` に出力され、Git には含まれません。

## 準備

必要なもの：Node.js 24、Python 3、ffmpeg

```sh
cd video
npm install --no-package-lock
npx playwright install chromium   # Chromium が未導入の場合
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
```

## 使い方

リポジトリのルートで実行します。

| コマンド                                    | 説明                                               |
| ------------------------------------------- | -------------------------------------------------- |
| `pnpm video <記事ID> --check`               | 台本の検証と文字のはみ出し確認だけを行う           |
| `pnpm video <記事ID>`                       | 標準の声（HTS Voice "Mei"）で動画を作る            |
| `pnpm video <記事ID> --lines`               | VOICEVOX 用のセリフ一覧を `video/voicevox/` に出力 |
| `pnpm video <記事ID> --voicevox <フォルダ>` | VOICEVOX で書き出した wav を使って動画を作る       |

## 記事を追加する

`video/scripts/{記事ID}.json` に台本を書き、`--lines` でセリフ一覧を作り直します。台本は記事の議論を短くしたもので、自動では作られません。

- `text`：字幕。改行位置も指定する（1行13字、3行まで）
- `speech`：読み上げる文。半角コンマと改行は使えない。誤読する語はひらがなにする
- `sourceIds`：記事の `sources` の ID。`fact` と `rebuttal` には必須
- `kind: "hypothetical"`：「もしも」ラベルを表示。次の場面は `rebuttal` にする
- `duration`：場面の秒数。声が収まらなければ少し速くし、それでも足りなければ場面を延ばす
- `panel`：上部の図解。行の配列で、部品は `box` / `big` / `caption` / `arrow` / `dots` / `card`

記事にない数字や事実は入れません。記事を更新したら、台本も見直してください。

## VOICEVOX の声を使う

1. VOICEVOX で「テキスト読み込み」を選び、`video/voicevox/{記事ID}.txt` を開く
2. 読みと抑揚を確認し、必要なら話速を調整する
3. 音声をすべて書き出す。ファイル名は初期設定（`001_キャラ名_….wav`）のまま変えない
4. `pnpm video <記事ID> --voicevox <書き出したフォルダ>` を実行する

配役は `video/voices.json` で変更できます。画面のクレジットも配役に合わせて変わります。

## 声の利用条件（2026年12月25日確認）

- HTS Voice "Mei"：CC BY 3.0。クレジット表記が必要（最後の画面に自動で入る）
- VOICEVOX：クレジット表記が必要（同上）。キャラクターごとの規約にも従う
  - [ずんだもん・四国めたん・九州そら](https://zunko.jp/con_ongen_kiyaku.html)：商用可。政治活動やそれにつながる行為、特定の個人・団体・国家の非難や応援を目的とする利用は禁止
  - [玄野武宏](https://virvoxproject.wixsite.com/official/voicevoxの利用規約)：商用可。特定の政治団体の宣伝・過度な称賛・毀損などは禁止

政党や政治家を扱う記事では、公開前に規約を読み直してください。
