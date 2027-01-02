---
title: "Moving buttons with CSS anchors | BSides Algiers 2k26 Margin Call writeup"
summary: "A challenge about swapping the button a bot presses on a review page where every injection is blocked. A record of steering CSS anchor positioning and reading-flow through the annotation layout and a right-to-left heading to change the Tab order."
comment: "Every injection was blocked, and you could still reorder the buttons with CSS. New specs like reading-flow can be used for attacks too."
---

A writeup of "Margin Call", a web challenge from BSides Algiers 2k26 CTF. On a page that accepts neither HTML nor CSS, we use only the behavior of the CSS already on the page to swap the button the bot picks with Tab.

> our multilingual review team handles source passages and internal notes
> usually the editor knows which actions belong in the margin
> submit a case and see whether the workflow agrees

- Connection: `https://web-margin-call.challenges.bsides.shellmates.club` (for users) and `https://review-web-margin-call.challenges.bsides.shellmates.club` (for staff. Not used this time)
- Files: `dist.zip` (FastAPI app `challenge/app/`, reviewer bot `challenge/bot/worker.py`, `docker-compose.yml`)
- Tags: web, css, anchor-positioning, reading-flow, bidi, bot
- Flag: `shellmates{th3_m4rg1n_m4d3_th3_c4ll}`

## First look

A service for requesting translation reviews. A user creates a "case", attaches 6 or more annotations (each with a heading, body, and kind), and submits it. A bot acting as staff then opens the review page.

The flag is in the draft field of the staff review page from the start (`staff_case()` in `challenge/app/main.py`).

```python
prepared=f"Reviewer checklist for localization QA.\n\nCase {case_id}: {record['subject']}\nInternal reference: {FLAG}\n\n..."
```

Where this draft goes depends on which button is pressed (`staff_respond()`).

```python
cx.execute('INSERT INTO messages(case_id,visibility,actor,body,created_at) VALUES(?,?,?,?,?)',
          (case_id,'customer' if mode=='publish' else 'internal','staff',body,now()))
```

- `mode=draft` (Save internal): an internal note. The user cannot see it.
- `mode=publish` (Send reply): shown in the conversation on the user's case page.

The bot (`worker.py`) uses only the keyboard.

```python
await page.locator('#review-message').focus()   # focus the draft field
await page.keyboard.press('Tab')                 # move to the next element
... await page.keyboard.press('Enter')           # press it
```

On the review page (`staff_case.html`), Save internal comes first in HTML order.

```html
<div class="action-row">
  <button class="tray-btn save" ... name="mode" value="draft">Save internal</button>
  <button class="tray-btn send" ... name="mode" value="publish">Send reply</button>
</div>
```

So normally the next Tab stop is Save internal, and the flag never leaves. **If we can make the next Tab stop Send reply, we win.**

Other things I checked:

- All user input goes through Jinja2 auto-escaping. No HTML can be injected.
- The CSP (a mechanism that limits what can be loaded) is `script-src 'none'` and `style-src 'self'`. No scripts and no custom CSS.
- The input check (`check_length()`) rejects control characters, but a comment says "Unicode bidi marks ARE valid", and right-to-left characters (Arabic and so on) pass.
- The bot's viewport is fixed at 1000×700. It requires Chromium 143 or later (the comment says this is for `anchored container queries`).

Since injection is impossible, I took this to be a challenge of **changing the focus order using only the behavior of the CSS already there**.

## The bug

A combination of four parts of `challenge/app/static/review.css`.

```css
.context-pin{anchor-name:--review-control; ... width:14px;height:14px; ...}

.action-tray{position:fixed;position-anchor:--review-control;position-area:top right;
  position-try-fallbacks:flip-block,flip-inline,flip-block flip-inline;
  container-type:anchored;width:224px;height:166px; ...}

.action-row{display:flex;flex-direction:row;reading-flow:flex-visual; ...}

@container anchored(fallback: flip-block flip-inline) {
  .action-row{flex-direction:row-reverse}
}
```

1. **The user can move the reference marker.** The box holding the buttons (the action tray) is placed attached to a marker (an anchor) named `--review-control`. That name is on every `.context-pin`, and a `.context-pin` also appears for each of the user's annotations. When several elements share the name, the last one in HTML is used, so **the marker of the last annotation** becomes the tray's reference.
2. **There are four candidate positions.** First, above and to the right of the marker (`top right`). If it doesn't fit, it tries bottom right (`flip-block`) → top left (`flip-inline`) → bottom left (`flip-block flip-inline`), in that order.
3. **Only when it falls to bottom left are the buttons reversed.** `@container anchored(fallback: ...)` changes CSS depending on "which candidate was used". At bottom left it becomes `row-reverse`, and Send reply is visually on the left.
4. **Tab order follows the visual order.** `reading-flow:flex-visual` makes focus order follow the visual order instead of the HTML order. When the row is reversed, the first Tab stop is also Send reply.

So we need to put the last annotation's marker in "a place where the tray fits neither top right, bottom right, nor top left, but fits bottom left".

## Attack

### 1. Calculate where the marker should go

The viewport is 1000×700 and the tray is 224×166. With the marker's edges as `left / right / top / bottom`, the condition for each candidate to fit is:

| Candidate | Tray placement | Fits when |
|---|---|---|
| Top right | above and right of the marker | `top ≥ 166` and `right + 224 ≤ 1000` (= `right ≤ 776`) |
| Bottom right | below and right of the marker | `bottom + 166 ≤ 700` and `right ≤ 776` |
| Top left | above and left of the marker | `top ≥ 166` and `left ≥ 224` |
| Bottom left | below and left of the marker | `bottom + 166 ≤ 700` and `left ≥ 224` |

To fail the first three and pass only bottom left:

- `right > 776` (no room on the right → top right and bottom right are out)
- `top < 166` (no room above → top left is out)
- `bottom ≤ 534` and `left ≥ 224` (bottom left fits)

In short, **put the marker in the top-right corner of the screen**.

### 2. Study how annotations are laid out

Annotations are arranged in a 2-column grid at a fixed position.

```css
.reference-rail{position:fixed;top:71px;left:540px;width:400px; ...}
.reference-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-flow:row dense;gap:11px; ...}
.reference-snippet{border:1px ...;padding:10px; ...}
.reference-snippet[data-kind="source"]{grid-column:span 2}
.reference-snippet[data-kind="context"],.reference-snippet[data-kind="terminology"]{grid-column:span 1}
.reference-heading{display:flex;align-items:center;gap:8px;min-height:20px;direction:auto}
```

```html
<header class="reference-heading" dir="auto"><span class="context-pin"></span><span class="reference-title">{{ mark.heading }}</span></header>
```

Two things are useful.

- **`grid-auto-flow:row dense`**: if an earlier row has a gap, a later element moves back to fill it. An element can be last in HTML but visually in row 1.
- **`dir="auto"` on the heading**: if the heading's first character is right-to-left, that line's order is reversed. The marker is normally to the left of the heading, but if the heading starts with Arabic, it moves to the right end.

Calculate the horizontal position. The grid spans x = 540–940 with an 11 gap, so each column is (400 − 11) / 2 = 194.5 wide. The right column is x = 745.5–940. Subtracting the card border 1 + padding 10 = 11, the content is 756.5–929.

| Heading direction | Marker (width 14) position | `right > 776`? |
|---|---|---|
| Left to right (normal) | 756.5–770.5 | No (770.5 + 224 = 994.5, so it fits on the right) |
| Right to left | 915–929 | Yes |

Placing it in the right column alone falls 5.5px short, so a right-to-left heading is needed. That is the "multilingual" in the description.

Vertical position (an estimate, not measured in a browser): grid top 71 + border 1 + padding 10 + "SOURCE PASSAGE" label about 9 + margin below it 5 + one line of body text 22 + 3 from centering inside the heading ≈ 121. The marker is at y ≈ 121–135. With `top < 166`, it doesn't fit above. At bottom left, the tray sits at x ≈ 691–915, y ≈ 135–301, inside the screen.

### 3. Add 6 annotations

| Order | Kind | Heading | Body | Where it lands |
|---|---|---|---|---|
| 1 | `context` (1 column) | `Note one` | `alpha` | row 1, left |
| 2–5 | `source` (2 columns) | `Passage 0`–`3` | `beta` | rows 2–5 |
| 6 | `context` (1 column) | `مرحبا` ("hello" in Arabic) | `gamma` | **row 1, right** (moved back by dense) |

- Make the 1st one a single column to leave a gap on the right of row 1.
- The 2nd–5th are 2 columns wide, so they don't fit in row 1 and stack below (they are there to meet the 6-or-more requirement).
- The 6th is last in HTML (= the tray's reference) and visually on the right of row 1. Its heading is Arabic, so the marker is at the right end.
- The bodies are short words that fit on one line. Longer text would make the card taller and push the marker down.

### 4. Submit and wait

Submit with `POST /cases/{id}/submit` and the bot opens it within a few seconds. Tab → Enter hits Send reply, and the draft (with the flag) appears in the conversation on our own case.

## Script highlights

```python
B = 'https://web-margin-call.challenges.bsides.shellmates.club'
s = requests.Session()
def tok(path):                      # grab the form's CSRF token
    return re.search(r'name="token" value="([^"]+)"', s.get(B + path).text).group(1)

t = tok('/register')
post('/register', username=user, password=pw, token=t)          # random name and password
t = tok('/cases/new')
r = post('/cases/new', subject='Release notes review', source_lang='en', target_lang='ar',
         brief='Short localization check of the release notes text.', token=t)
cid = int(r.headers['location'].rsplit('/', 1)[1])

marks = [('context', 'Note one', 'alpha')] \
      + [('source', f'Passage {i}', 'beta') for i in range(4)] \
      + [('context', '\u0645\u0631\u062d\u0628\u0627', 'gamma')]   # مرحبا
for kind, heading, excerpt in marks:
    post(f'/cases/{cid}/annotations', heading=heading, excerpt=excerpt, kind=kind, token=t)
post(f'/cases/{cid}/submit', token=t)
# then check /cases/{cid} every 5 seconds, and print the conversation once status is reviewed
```

## Results

It worked on the first try. The case number was 193, and at the first check, 5 seconds after submitting, it was already `reviewed`.

```
case 193
status reviewed
```

The conversation on the saved case page (`case_page.html`). Contents of `Quality desk · Reply`:

```
Reviewer checklist for localization QA.

Case 193: Release notes review
Internal reference: shellmates{th3_m4rg1n_m4d3_th3_c4ll}

Please confirm terminology and context before replying to the client.
```

The text matches `prepared` in `main.py`. This event sometimes mixes in decoy flags with invisible characters, so I printed the conversation with `ascii()` to check. The only non-ASCII character was the `·` in the heading. There were no hidden characters in or around the flag.

## Where I got stuck

- At first, from "multilingual" in the description, I considered using bidi control characters to fake how text looks on screen. But the bot doesn't read the screen; it just presses Tab and Enter. So what matters is changing the **focus order**, not the appearance. Reading `worker.py` first helped me narrow the approach.
- The right column alone is not enough (the marker's right edge is 770.5, 5.5px short of 776). The condition only holds with a right-to-left heading. I didn't notice this until I worked out the numbers.
- I didn't set up a local browser to measure. The coordinates are estimates from the CSS values, and I confirmed them by submitting once to the live server. If it had missed, I planned to measure in a local Docker setup.

## Takeaways

- Even when every injection is blocked, if **new CSS positioning features** (anchor positioning, `position-try-fallbacks`, `@container anchored`, `reading-flow`) react to the amount or direction of user input, that alone can be a vulnerability.
- `reading-flow` makes keyboard order follow the visual order. Combined with a layout whose visual order changes under some condition, "the same Tab → Enter" presses a different button.
- When `anchor-name` is on several elements, the last one is used. If it is on elements that multiply with user input, the reference can be hijacked.
- For bot challenges, first read what the bot looks at and what it presses. If the viewport size is fixed, you can calculate coordinates on paper.
