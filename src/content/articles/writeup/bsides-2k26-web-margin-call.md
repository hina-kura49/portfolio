---
title: "CSS のアンカー配置でボタンを動かす｜BSides Algiers 2k26 Margin Call writeup"
slug: bsides-2k26-web-margin-call
date: 2026-12-19
kind: writeup
field: security
summary: "注入がすべてふさがれた確認画面で、ボットに押させるボタンを入れ替える問題。CSS のアンカー配置と reading-flow の動きを注釈の並べ方と右から左の見出しで操り、Tab の順を変えた記録。"
comment: "注入が全部ふさがれてても、CSS でボタンの順番を入れ替えられる。reading-flow みたいな新しい仕様は、攻撃にも使えるんだよな。"
draft: true
status: "⏳ 2027/02/04 公開予定"
queue: 52
---

BSides Algiers 2k26 CTF の web の問題「Margin Call」の writeup。HTML も CSS も入れられない画面で、置いてある CSS の動きだけを使い、ボットが Tab で選ぶボタンを入れ替える。

> our multilingual review team handles source passages and internal notes
> usually the editor knows which actions belong in the margin
> submit a case and see whether the workflow agrees

- 接続先: `https://web-margin-call.challenges.bsides.shellmates.club`（利用者用）と `https://review-web-margin-call.challenges.bsides.shellmates.club`（スタッフ用。今回は使わなかった）
- 配布物: `dist.zip`（FastAPI のアプリ `challenge/app/`、確認役のボット `challenge/bot/worker.py`、`docker-compose.yml`）
- タグ: web, css, anchor-positioning, reading-flow, bidi, bot
- フラグ: `shellmates{th3_m4rg1n_m4d3_th3_c4ll}`

## 最初に見たもの

翻訳の確認を頼むサービス。利用者が「案件」を作り、注釈（annotation。見出し・本文・種類の 3 つ）を 6 件以上付けて送ると、スタッフ役のボットが確認画面を開く。

フラグは、スタッフの確認画面の下書き欄に最初から入っている（`challenge/app/main.py` の `staff_case()`）。

```python
prepared=f"Reviewer checklist for localization QA.\n\nCase {case_id}: {record['subject']}\nInternal reference: {FLAG}\n\n..."
```

この下書きは、押すボタンで行き先が変わる（`staff_respond()`）。

```python
cx.execute('INSERT INTO messages(case_id,visibility,actor,body,created_at) VALUES(?,?,?,?,?)',
          (case_id,'customer' if mode=='publish' else 'internal','staff',body,now()))
```

- `mode=draft`（Save internal）: 内部メモ。利用者には見えない。
- `mode=publish`（Send reply）: 利用者の案件ページの会話欄に出る。

ボット（`worker.py`）は、キーボードだけで操作する。

```python
await page.locator('#review-message').focus()   # 下書き欄にフォーカス
await page.keyboard.press('Tab')                 # 次の要素へ
... await page.keyboard.press('Enter')           # 押す
```

確認画面（`staff_case.html`）のボタンは、HTML の順では Save internal が先。

```html
<div class="action-row">
  <button class="tray-btn save" ... name="mode" value="draft">Save internal</button>
  <button class="tray-btn send" ... name="mode" value="publish">Send reply</button>
</div>
```

だから普通は Tab の次は Save internal で、フラグは外に出ない。**Tab の次を Send reply にできれば勝ち。**

ほかに確かめたこと:

- 利用者の入力はすべて Jinja2 の自動エスケープを通る。HTML は入れられない。
- CSP（読み込める先を絞る仕組み）は `script-src 'none'`・`style-src 'self'`。スクリプトも自前の CSS も入れられない。
- 入力の検査（`check_length()`）は、制御文字は弾くが、コメントに「Unicode bidi marks ARE valid」とあり、右から左に書く文字（アラビア文字など）は通す。
- ボットの画面は 1000×700 に固定。Chromium 143 以上を要求している（`anchored container queries` のため、と書いてある）。

注入はできないので、**置いてある CSS の動きだけで、フォーカスの順を変える**問題だと見立てた。

## 穴

`challenge/app/static/review.css` の 4 か所の組み合わせ。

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

1. **基準の目印を利用者が動かせる。** ボタンの入った箱（操作トレイ）は、`--review-control` という名前の目印（アンカー）にくっついて置かれる。この名前は `.context-pin` 全部に付いていて、`.context-pin` は利用者の注釈 1 件ごとにも出る。同じ名前が複数あるときは HTML で最後のものが使われるので、**最後の注釈の目印**がトレイの基準になる。
2. **置き場所の候補が 4 つある。** まず目印の右上（`top right`）。入らなければ、右下（`flip-block`）→ 左上（`flip-inline`）→ 左下（`flip-block flip-inline`）の順に試す。
3. **左下に落ちたときだけ、ボタンの並びが逆になる。** `@container anchored(fallback: ...)` は「どの候補に落ちたか」で CSS を変える書き方。左下のとき `row-reverse` になり、見た目の左が Send reply になる。
4. **Tab の順が見た目に従う。** `reading-flow:flex-visual` は、フォーカスの順を HTML の順ではなく見た目の順にする指定。並びが逆になると、Tab の最初も Send reply になる。

つまり、最後の注釈の目印を「右上・右下・左上のどれにもトレイが入らず、左下にだけ入る場所」に置けばよい。

## 攻め方

### 1. 目印をどこに置けばよいか計算する

画面は 1000×700、トレイは 224×166。目印の四隅を `left / right / top / bottom` とすると、候補ごとに入る条件はこうなる。

| 候補 | トレイの置かれ方 | 入る条件 |
|---|---|---|
| 右上 | 目印の上・右 | `top ≥ 166` かつ `right + 224 ≤ 1000`（= `right ≤ 776`） |
| 右下 | 目印の下・右 | `bottom + 166 ≤ 700` かつ `right ≤ 776` |
| 左上 | 目印の上・左 | `top ≥ 166` かつ `left ≥ 224` |
| 左下 | 目印の下・左 | `bottom + 166 ≤ 700` かつ `left ≥ 224` |

上の 3 つを全部外して左下だけ通すには:

- `right > 776`（右に入らない → 右上・右下が消える）
- `top < 166`（上に入らない → 左上が消える）
- `bottom ≤ 534` かつ `left ≥ 224`（左下は入る）

要するに、**目印を画面の右上のすみに置く**。

### 2. 注釈の並べ方を調べる

注釈は、固定の位置にある 2 列のグリッドに並ぶ。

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

使えるのは 2 つ。

- **`grid-auto-flow:row dense`**: 前の行に空きがあれば、後ろの要素がそこに戻って埋める。HTML では最後なのに、見た目は 1 行目、ということができる。
- **見出しの `dir="auto"`**: 見出しの最初の文字が右から左の文字なら、その行の並びが逆になる。目印は普通は見出しの左にあるが、アラビア文字で始めると右端に来る。

横の位置を計算する。グリッドは x = 540〜940、すき間 11 なので 1 列の幅は (400 − 11) / 2 = 194.5。右の列は x = 745.5〜940。カードの枠 1 + 余白 10 = 11 を引くと、中身は 756.5〜929。

| 見出しの向き | 目印（幅 14）の位置 | `right > 776` か |
|---|---|---|
| 左から右（普通） | 756.5〜770.5 | ×（770.5 + 224 = 994.5 で、右に入ってしまう） |
| 右から左 | 915〜929 | ○ |

右の列に置くだけでは 5.5px 足りず、右から左の見出しが要る。問題文の multilingual はこのこと。

縦の位置（概算。ブラウザーで測った値ではない）: グリッドの上端 71 + 枠 1 + 余白 10 + ラベル「SOURCE PASSAGE」約 9 + その下の余白 5 + 本文 1 行 22 + 見出しの中で中央寄せの分 3 ≒ 121。目印は y ≒ 121〜135。`top < 166` で上には入らない。左下に置くと、トレイは x ≒ 691〜915、y ≒ 135〜301 で画面に収まる。

### 3. 注釈を 6 件入れる

| 順 | 種類 | 見出し | 本文 | 置かれる場所 |
|---|---|---|---|---|
| 1 | `context`（1 列） | `Note one` | `alpha` | 1 行目の左 |
| 2〜5 | `source`（2 列） | `Passage 0`〜`3` | `beta` | 2〜5 行目 |
| 6 | `context`（1 列） | `مرحبا` | `gamma` | **1 行目の右**（dense で戻る） |

- 1 件目を 1 列にして、1 行目の右に空きを作る。
- 2〜5 件目は 2 列幅なので 1 行目には入らず、下に並ぶ（6 件以上という条件を満たすための数合わせ）。
- 6 件目が HTML では最後（＝トレイの基準）で、見た目は 1 行目の右。見出しがアラビア文字なので目印は右端。
- 本文は 1 行に収まる短い語にした。長いとカードが伸びて目印が下がる。

### 4. 送って待つ

`POST /cases/{id}/submit` で送ると、ボットが数秒で開く。Tab → Enter が Send reply に当たり、下書き（フラグ入り）が自分の案件の会話欄に出る。

## スクリプトの要点

```python
B = 'https://web-margin-call.challenges.bsides.shellmates.club'
s = requests.Session()
def tok(path):                      # フォームの CSRF トークンを拾う
    return re.search(r'name="token" value="([^"]+)"', s.get(B + path).text).group(1)

t = tok('/register')
post('/register', username=user, password=pw, token=t)          # 名前とパスワードはランダム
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
# あとは 5 秒おきに /cases/{cid} を見て、status が reviewed になったら会話欄を表示
```

## 実行結果

1 回目で通った。案件番号は 193、送ってから 5 秒後の確認でもう `reviewed` になっていた。

```
case 193
status reviewed
```

保存した案件ページ（`case_page.html`）の会話欄。`Quality desk · Reply` の中身:

```
Reviewer checklist for localization QA.

Case 193: Release notes review
Internal reference: shellmates{th3_m4rg1n_m4d3_th3_c4ll}

Please confirm terminology and context before replying to the client.
```

文面は `main.py` の `prepared` と同じ。この大会は見えない文字でおとりのフラグを混ぜてくることがあるので、会話欄を `ascii()` で表示して確かめた。ASCII でない文字は見出しの `·` だけで、フラグの中や前後に隠し文字は無かった。

## つまずいた点

- 最初は、問題文の multilingual から「bidi の制御文字で画面の文字の見え方をだます」筋を考えた。ただ、ボットは画面を読まず Tab と Enter を押すだけなので、見え方ではなく**フォーカスの順**を変えないと意味がない。`worker.py` を先に読んで筋を絞れた。
- 右の列に置くだけでは足りない（目印の右端が 770.5 で、776 に 5.5px 届かない）。見出しを右から左にして初めて条件を満たす。ここは数字を出すまで気づかなかった。
- 手元でブラウザーを立てて測ってはいない。座標は CSS の値からの概算で、本番に 1 回送って結果で確かめた。外したら手元の Docker で実測するつもりだった。

## 学び

- 注入が全部ふさがれていても、**CSS の新しい配置の機能**（アンカー配置・`position-try-fallbacks`・`@container anchored`・`reading-flow`）が利用者の入力の量や向きで動くなら、それ自体が穴になる。
- `reading-flow` はキーボード操作の順を見た目に合わせる機能。見た目が条件で入れ替わる作りと組み合わさると、「同じ Tab → Enter」が別のボタンを押す。
- `anchor-name` を複数の要素に付けると最後のものが使われる。利用者の入力で増える要素に付いていると、基準を奪える。
- ボットの問題は、まずボットが「何を見て・何を押すか」を読む。画面の大きさが固定なら、座標は紙の上で計算できる。
