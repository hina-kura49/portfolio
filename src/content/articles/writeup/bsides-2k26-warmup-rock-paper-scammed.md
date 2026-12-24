---
title: "古いクッキーを使い直す｜BSides Algiers 2k26 rock paper scammed writeup"
slug: bsides-2k26-warmup-rock-paper-scammed
date: 2026-12-23
kind: writeup
field: security
summary: "相手がこちらの手を見てから出すじゃんけんで 7 連勝する問題。試合の状態が署名付きクッキーにあり、負けたら古いクッキーに巻き戻して別の手を出し直せることを使って解いた記録。"
comment: "負けたら古いクッキーに巻き戻すだけで、やり直し放題になる。状態をクライアントに持たせる怖さがよく分かる。"
draft: false
status: "🟢 公開中（2026/12/23）"
---

BSides Algiers 2k26 CTF の warmup の問題「rock paper scammed」の writeup。署名付きのクッキーは書き換えられないが、古い値の使い回しは止められていない、というのが主題。

> i swear this mf is looking at my hand

- 接続先: `https://warmup-rock-paper-scammed.challenges.bsides.shellmates.club`
- 配布物: なし
- フラグ: `shellmates{1_CAME_T0_PLAY_R0CK_PAPER_SC1SS0RS_AND_LEFT_W1TH_A_DEGREE_1N_F1NANC1AL_FRAUD}`

## 最初に見たもの

じゃんけんで 7 連勝するとフラグが出るページ。相手（the house）はこちらの手を見てから出すので、普通に遊ぶとまず勝てない。

トップページを開くと、`match` というクッキーが付く。

```
set-cookie: match=eyJiIjowLCJoIjpbXSwibSI6IjFmNjJh…In0.dAvf0br-J5r0…; HttpOnly; Path=/
```

前半を base64 で戻すと JSON になる。

```json
{"b":0,"h":[],"m":"1f62a17efea95e5f3b9a60b2a07616c3","r":0,"s":0}
```

`s` が連勝数、`r` が回数、`h` が履歴、`b` が最高記録と読める。後半は署名。

`/static/game.js` によると、手を出すのは `POST /api/play` に `{"move":"rock"}` などを送るだけ。

## 穴

試合の状態（連勝数など）が、サーバー側ではなく**クッキーの中**にある。署名があるので中身は書き換えられないが、**古いクッキーをもう一度使うことは止められていない**。

つまり、負けたら「負ける前のクッキー」に戻して、別の手を出し直せる。

## 解き方

1. `GET /api/match` で最初のクッキーをもらう。
2. いまのクッキーを付けて `POST /api/play` に `rock` を送る。
   - 勝ったら、応答の `set-cookie` の新しいクッキーに持ち替えて次の回へ。
   - 負けか引き分けなら、新しいクッキーは捨てる。**同じ古いクッキーのまま** `paper`、`scissors` を順に試す。
3. これを連勝数が 7 になるまで繰り返す。7 勝目の応答に `flag` が入る。

同じクッキーに対しては、3 つの手のどれかで必ず勝てた。

## スクリプトの要点と実行結果

```python
ck, b = req('/api/match')
for rnd in range(12):
    won = False
    for mv in ['rock', 'paper', 'scissors']:
        nck, b = req('/api/play', ck, {'move': mv})   # 古い ck のまま試す
        d = json.loads(b)
        if d.get('result') == 'win':
            ck = nck; won = True                      # 勝ったときだけ持ち替える
            print(rnd, mv, d.get('streak'), d.get('flag')); break
    if not won or d.get('flag'): break
```

```
0 scissors 1 None
1 rock 2 None
2 scissors 3 None
3 rock 4 None
4 scissors 5 None
5 rock 6 None
6 rock 7 shellmates{1_CAME_T0_PLAY_R0CK_PAPER_SC1SS0RS_AND_LEFT_W1TH_A_DEGREE_1N_F1NANC1AL_FRAUD}
```

`req` は `curl` を呼んで、応答の `set-cookie` からクッキーを取り出す小さな関数。スクリプトそのものは保存していない。

## つまずいた点・学び

- ページと `/api/match` の応答の文面に、Unicode のタグ文字で偽のフラグが埋めてあった（`shellmates{rps_t4bl3_p4g3_r34d_wh0l3s4l3}` と `shellmates{rps_d34l3r_l1n3_r34d_wh0l3s4l3}`）。解いた結果ではないので提出していない。
- 署名付きのクッキーは「書き換え」は防げるが、「巻き戻し」（前の値の使い回し）は防げない。状態はサーバー側に持つか、使い終わった値を無効にする必要がある。
- `/spectate`（観戦ページ）もあったが、使わずに解けた。
