---
title: "Sliding the preview window | BSides Algiers 2k26 shellbox writeup"
summary: "A challenge about pulling a full paid video from a streaming site through a preview endpoint that lets you pick any time range. A record of rendering the subtitle X with the fonts embedded in the video, which reveals the flag characters."
comment: "Just being able to choose the preview range freely gets you the whole paid video. Having the flag come out of a subtitle font was a stylish touch."
---

A writeup of "shellbox", a misc challenge from BSides Algiers 2k26 CTF. We pull a paid video through a preview endpoint with weak permission checks, then read the characters hidden in its embedded fonts.

> FREEMIUM VIDS.

- Target: `https://misc-shellbox.challenges.bsides.shellmates.club`
- Files: none
- Tags: web, http, video
- Flag: `shellmates{guessy_nah?}`

## First look

A sample video streaming site. It has 6 free videos and 3 paid (PREMIUM) videos.

In the list from `GET /api/videos`, the description of one paid video contains a hint.

```json
{"id":"6b3d9f7a-1e5c-4a2d-b7f8-4c9e1a3d6b99","title":"The Secret Signal",
 "description":"An isolated relay station picks up a transmission it was never meant to receive. Some signals only make sense in the right type.",
 "duration":51,"premium":true}
```

"Only make sense in the right type". Here "type" did not mean a data type. It meant typeface.

Reading `/static/app.js`, there are two ways to get a video.

```js
// main stream (free videos only)
source.src = `/video/${encodeURIComponent(video.id)}/stream`;

// preview on hover in the list (15 seconds)
fetch(`/video/seek-preview/${encodeURIComponent(video.id)}`, {
  headers: { "X-Seek-Start": String(start), "X-Seek-End": String(end) }
});
```

## The bug

- The main stream of a paid video, `/video/<id>/stream`, is refused with 403.
- But the preview `/video/seek-preview/<id>` works even for paid videos. The range is **freely chosen by the user** through `X-Seek-Start` and `X-Seek-End`.
- One request can get at most 15 seconds (beyond that you get `Preview interval must not exceed 15 seconds`). But if you shift the range and request many times, you get the whole video.

## Solution

1. Get The Secret Signal (51 seconds) in 4 ranges: 0–15, 15–30, 30–45 and 45–51.

   ```sh
   curl -s -o 6b3d_0.webm -H "X-Seek-Start: 0" -H "X-Seek-End: 15" $U/video/seek-preview/6b3d9f7a-1e5c-4a2d-b7f8-4c9e1a3d6b99
   ```

2. Inspect it with `ffprobe`. Besides video and audio, it contains subtitles and **embedded fonts**.

   ```
   Stream #0:2(eng): Subtitle: ass (ssa) (default)
   Stream #0:3: Attachment: ttf   filename: ShellboxBlank.ttf
   Stream #0:4: Attachment: ttf   filename: ShellboxSignal1.ttf
   ```

   The font name differs per range: `ShellboxSignal1.ttf` to `ShellboxSignal4.ttf` in order.

3. Extract the subtitles (`ffmpeg -i 6b3d_0.webm -map 0:s:0 out.ass`). In every range, the content is a single character, `X`.

   ```
   Style: Default,Shellbox Blank,28,…
   Dialogue: 0,0:00:03.01,0:00:09.01,Default,,0,0,0,,X
   ```

   The subtitle typeface is set to `Shellbox Blank` (a typeface that shows nothing). So normal playback shows nothing.

4. Extract the fonts (`ffmpeg -dump_attachment:t "" -i 6b3d_0.webm`). Each `ShellboxSignalN.ttf` is only 1.2–1.4 KB, and the only character it contains is `X`. But the width of that `X` glyph is abnormally wide (6000–7000 units for one character; normally 1000–1500).

   ```
   1 upm 2048 adv (6758, 111) bbox 111 -29 6584 1556 contours 7
   2 upm 2048 adv (6988, 123) bbox 123 -426 6802 1556 contours 9
   3 upm 2048 adv (6928, 174) bbox 174 -483 6948 1147 contours 7
   4 upm 2048 adv (6241, 186) bbox 186 -334 5985 1556 contours 7
   ```

5. Rendering `X` with each of the 4 fonts gives part of the flag.

   | Font | What `X` looks like |
   |---|---|
   | ShellboxSignal1 | `shellm` |
   | ShellboxSignal2 | `ates{g` |
   | ShellboxSignal3 | `uessy_` |
   | ShellboxSignal4 | `nah?}` |

   Joined together: `shellmates{guessy_nah?}`.

## Key parts of the script and the result

```python
from PIL import Image, ImageDraw, ImageFont
for i, seg in enumerate(['6b3d_0', '6b3d_15', '6b3d_30', '6b3d_45'], 1):
    p = f'{base}/ex/{seg}/ShellboxSignal{i}.ttf'
    font = ImageFont.truetype(p, 200)
    im = Image.new('L', (1400, 400), 255)
    ImageDraw.Draw(im).text((20, 60), 'X', font=font, fill=0)   # just draw X
```

- `122_font.py`: lists the characters and tables in each font
- `122_render.py`: draws the 4 `X`s into one image (`glyphs.png`). From top to bottom the result is `shellm`, `ates{g`, `uessy_`, `nah?}`
- Libraries used: `fonttools` and `pillow`

## Pitfalls and takeaways

- At first I assumed something was hidden in the video frames or the audio, and made an image of the frames side by side. The `ffprobe` output showed subtitles and attached fonts, so I switched to those. With a video, first look at everything in the container (streams and attachments).
- I also got every range of the other 2 paid videos (The Vault: Director's Cut, Aurora: Behind the Scenes), but they were not needed for the flag.
- Check whether "side endpoints" like a preview do the same permission check as the main one. Limiting only the length of the range does not help if you can shift it and get everything.
- A font is a map from "character code → drawing", so you can assign any drawing to a character. Just swapping the typeface changes what the text says.
