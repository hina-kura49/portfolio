---
title: "BSides Algiers 2k26 CTF: shellbox（misc）"
slug: bsides-2k26-misc-shellbox
date: 2026-12-19
kind: writeup
field: security
summary: "[[misc_Shellbox]]"
draft: true
---

<!-- 下書き。公開前に確かめること: この問題は別の作業（AI のエージェント）で解いた分。自分で解いた部分と AI の助けを借りた部分を、そのとおりに書く。 -->

> FREEMIUM VIDS.

- 接続先: `https://misc-shellbox.challenges.bsides.shellmates.club`
- 配布物: なし
- タグ: web, http, video
- フラグ: `shellmates{guessy_nah?}`

## 最初に見たもの

動画配信サイトの見本。無料の動画 6 本と、有料（PREMIUM）の動画 3 本がある。

`GET /api/videos` の一覧のうち、有料の 1 本の説明にヒントがある。

```json
{"id":"6b3d9f7a-1e5c-4a2d-b7f8-4c9e1a3d6b99","title":"The Secret Signal",
 "description":"An isolated relay station picks up a transmission it was never meant to receive. Some signals only make sense in the right type.",
 "duration":51,"premium":true}
```

「正しい type でだけ意味が通る」。type は「型」ではなく「書体（活字）」のことだった。

`/static/app.js` を読むと、動画の取り方は 2 通りある。

```js
// 本編（無料の動画だけ）
source.src = `/video/${encodeURIComponent(video.id)}/stream`;

// 一覧でマウスを乗せたときのプレビュー（15 秒）
fetch(`/video/seek-preview/${encodeURIComponent(video.id)}`, {
  headers: { "X-Seek-Start": String(start), "X-Seek-End": String(end) }
});
```

## 穴

- 有料の動画の本編 `/video/<id>/stream` は 403 で断られる。
- ところがプレビュー `/video/seek-preview/<id>` は、有料の動画でも通る。区間は `X-Seek-Start` と `X-Seek-End` で**利用者が自由に指定できる**。
- 1 回に取れるのは 15 秒まで（超えると `Preview interval must not exceed 15 seconds`）。だが、区間をずらして何回も取れば全編がそろう。

## 解き方

1. The Secret Signal（51 秒）を、0–15・15–30・30–45・45–51 の 4 区間に分けて取る。

   ```sh
   curl -s -o 6b3d_0.webm -H "X-Seek-Start: 0" -H "X-Seek-End: 15" $U/video/seek-preview/6b3d9f7a-1e5c-4a2d-b7f8-4c9e1a3d6b99
   ```

2. `ffprobe` で中身を見る。映像と音声のほかに、字幕と**埋め込みフォント**が入っていた。

   ```
   Stream #0:2(eng): Subtitle: ass (ssa) (default)
   Stream #0:3: Attachment: ttf   filename: ShellboxBlank.ttf
   Stream #0:4: Attachment: ttf   filename: ShellboxSignal1.ttf
   ```

   フォントの名前は区間ごとに違い、順に `ShellboxSignal1.ttf`〜`ShellboxSignal4.ttf`。

3. 字幕を取り出す（`ffmpeg -i 6b3d_0.webm -map 0:s:0 out.ass`）。どの区間も、中身は `X` の 1 文字だけ。

   ```
   Style: Default,Shellbox Blank,28,…
   Dialogue: 0,0:00:03.01,0:00:09.01,Default,,0,0,0,,X
   ```

   字幕の書体は `Shellbox Blank`（何も見えない書体）に指定されている。だから普通に再生しても何も出ない。

4. フォントを取り出す（`ffmpeg -dump_attachment:t "" -i 6b3d_0.webm`）。`ShellboxSignalN.ttf` は 1.2〜1.4 KB しかなく、収録されている文字は `X` だけ。ところが、その `X` の字形の幅が異常に広い（1 文字で 6000〜7000 単位。普通は 1000〜1500）。

   ```
   1 upm 2048 adv (6758, 111) bbox 111 -29 6584 1556 contours 7
   2 upm 2048 adv (6988, 123) bbox 123 -426 6802 1556 contours 9
   3 upm 2048 adv (6928, 174) bbox 174 -483 6948 1147 contours 7
   4 upm 2048 adv (6241, 186) bbox 186 -334 5985 1556 contours 7
   ```

5. 4 つのフォントで `X` を描くと、それぞれフラグの一部の形になっていた。

   | フォント | `X` を描いた見た目 |
   |---|---|
   | ShellboxSignal1 | `shellm` |
   | ShellboxSignal2 | `ates{g` |
   | ShellboxSignal3 | `uessy_` |
   | ShellboxSignal4 | `nah?}` |

   つなぐと `shellmates{guessy_nah?}`。

## スクリプトの要点と実行結果

```python
from PIL import Image, ImageDraw, ImageFont
for i, seg in enumerate(['6b3d_0', '6b3d_15', '6b3d_30', '6b3d_45'], 1):
    p = f'{base}/ex/{seg}/ShellboxSignal{i}.ttf'
    font = ImageFont.truetype(p, 200)
    im = Image.new('L', (1400, 400), 255)
    ImageDraw.Draw(im).text((20, 60), 'X', font=font, fill=0)   # X を描くだけ
```

- `~/ctf/bsides2k26/work/122_font.py`: フォントの収録文字と表の一覧
- `~/ctf/bsides2k26/work/122_render.py`: 4 つの `X` を 1 枚に描く
- `~/ctf/bsides2k26/work/122/glyphs.png`: 描いた結果（上から `shellm`・`ates{g`・`uessy_`・`nah?}`）
- `~/ctf/bsides2k26/work/122/ex/`: 取り出した字幕とフォント
- `fonttools` と `pillow` は `~/ctf/bsides2k26/work/bc/venv` に入れた

## つまずいた点・学び

- 最初は映像のコマや音に何か隠れていると考えて、コマを並べた画像を作った。`ffprobe` の出力に字幕と添付フォントが出ていたので、そちらに切り替えた。動画はまず入れ物の中身（ストリームと添付）を全部見る。
- ほかの有料 2 本（The Vault: Director's Cut、Aurora: Behind the Scenes）も全区間を取ったが、フラグには使わなかった。
- プレビューのような「おまけの口」が、本編と同じ権限の確認をしているかを見る。区間の長さだけを制限しても、ずらして取れば全部取れる。
- フォントは「文字コード → 絵」の対応表なので、1 文字に好きな絵を割り当てられる。書体を差し替えるだけで文面が変わる。
