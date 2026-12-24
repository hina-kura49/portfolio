---
title: "プレビューの区間をずらして全編を取る｜BSides Algiers 2k26 shellbox writeup"
slug: bsides-2k26-misc-shellbox
date: 2026-12-19
kind: writeup
field: security
summary: "動画配信サイトの有料動画を、区間を自由に指定できるプレビューの口から全編取り出す問題。動画に埋め込まれたフォントで字幕の X を描くと、フラグの文字が現れるまでの記録。"
comment: "プレビューの区間を自由に指定できるだけで、有料の全編が取れちゃう。字幕のフォントでフラグが出てくる仕掛けもおしゃれだった。"
draft: true
status: "⏳ 2027/01/04 公開予定"
queue: 13
---

BSides Algiers 2k26 CTF の misc の問題「shellbox」の writeup。権限の確認が甘いプレビューの口から有料の動画を取り出し、埋め込みフォントに隠された文字を読む。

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

- `122_font.py`: フォントの収録文字と表の一覧を出す
- `122_render.py`: 4 つの `X` を 1 枚の画像（`glyphs.png`）に描く。描いた結果は、上から `shellm`・`ates{g`・`uessy_`・`nah?}`
- 使ったライブラリは `fonttools` と `pillow`

## つまずいた点・学び

- 最初は映像のコマや音に何か隠れていると考えて、コマを並べた画像を作った。`ffprobe` の出力に字幕と添付フォントが出ていたので、そちらに切り替えた。動画はまず入れ物の中身（ストリームと添付）を全部見る。
- ほかの有料 2 本（The Vault: Director's Cut、Aurora: Behind the Scenes）も全区間を取ったが、フラグには使わなかった。
- プレビューのような「おまけの口」が、本編と同じ権限の確認をしているかを見る。区間の長さだけを制限しても、ずらして取れば全部取れる。
- フォントは「文字コード → 絵」の対応表なので、1 文字に好きな絵を割り当てられる。書体を差し替えるだけで文面が変わる。
