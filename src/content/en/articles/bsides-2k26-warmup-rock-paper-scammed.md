---
title: "Replaying an old cookie | BSides Algiers 2k26 rock paper scammed writeup"
summary: "A challenge where you must win 7 rock-paper-scissors rounds in a row against an opponent who plays after seeing your hand. The match state lives in a signed cookie, so after a loss I rolled back to the old cookie and played a different hand."
comment: "Lose, roll back to the old cookie, and you can retry as much as you like. It really shows how scary it is to let the client hold the state."
---

A writeup of "rock paper scammed", a warmup challenge from BSides Algiers 2k26 CTF. A signed cookie cannot be modified, but nothing stops you from reusing an old value. That is the main point.

> i swear this mf is looking at my hand

- Connection: `https://warmup-rock-paper-scammed.challenges.bsides.shellmates.club`
- Files: none
- Flag: `shellmates{1_CAME_T0_PLAY_R0CK_PAPER_SC1SS0RS_AND_LEFT_W1TH_A_DEGREE_1N_F1NANC1AL_FRAUD}`

## First look

A page that shows the flag if you win 7 rounds of rock-paper-scissors in a row. The opponent (the house) plays after seeing your hand, so normal play almost never wins.

Opening the top page sets a cookie named `match`.

```
set-cookie: match=eyJiIjowLCJoIjpbXSwibSI6IjFmNjJh…In0.dAvf0br-J5r0…; HttpOnly; Path=/
```

Decoding the first half from base64 gives JSON.

```json
{"b":0,"h":[],"m":"1f62a17efea95e5f3b9a60b2a07616c3","r":0,"s":0}
```

`s` looks like the win streak, `r` the round count, `h` the history, and `b` the best record. The second half is a signature.

According to `/static/game.js`, playing a hand just sends `{"move":"rock"}` or similar to `POST /api/play`.

## The hole

The match state (win streak and so on) is stored **in the cookie**, not on the server. The signature stops you from changing the contents, but **nothing stops you from using an old cookie again**.

So if you lose, you can go back to "the cookie from before the loss" and play a different hand.

## Solution

1. Get the first cookie from `GET /api/match`.
2. Send `rock` to `POST /api/play` with the current cookie.
   - If you win, switch to the new cookie from the response's `set-cookie` and go to the next round.
   - If you lose or draw, throw away the new cookie. **Keep the same old cookie** and try `paper`, then `scissors`.
3. Repeat until the win streak reaches 7. The response to the 7th win contains `flag`.

For the same cookie, one of the three hands always won.

## Script highlights and output

```python
ck, b = req('/api/match')
for rnd in range(12):
    won = False
    for mv in ['rock', 'paper', 'scissors']:
        nck, b = req('/api/play', ck, {'move': mv})   # try with the old ck
        d = json.loads(b)
        if d.get('result') == 'win':
            ck = nck; won = True                      # switch only on a win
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

`req` is a small function that calls `curl` and extracts the cookie from the response's `set-cookie`. I did not save the script itself.

## Pitfalls and takeaways

- The page and the `/api/match` response text had fake flags hidden with Unicode tag characters (`shellmates{rps_t4bl3_p4g3_r34d_wh0l3s4l3}` and `shellmates{rps_d34l3r_l1n3_r34d_wh0l3s4l3}`). They were not the result of solving, so I did not submit them.
- A signed cookie prevents "modification" but not "rollback" (reusing an earlier value). You need to keep the state on the server, or invalidate values once they are used.
- There was also `/spectate` (a spectator page), but I solved it without using it.
