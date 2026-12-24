---
title: "繰り返す連分数からフラグを戻す｜BSides Algiers 2k26 Ad Infinitum writeup"
slug: bsides-2k26-crypto-ad-infinitum
date: 2026-12-19
kind: writeup
field: security
summary: "フラグのバイト列を無限に繰り返す連分数の値が、乱数 k を掛けた二次無理数の形で与えられる問題。k を総当たりし、整数だけの計算で連分数に展開し直してフラグを読むまでの記録。"
comment: "無限に続く連分数って聞くと身構えるけど、整数だけで計算し直せば素直に戻る。浮動小数に頼らないのが大事だった。"
draft: true
status: "⏳ 2027/01/22 公開予定"
queue: 38
---

BSides Algiers 2k26 CTF の crypto の問題「Ad Infinitum」の writeup。周期的な連分数と二次無理数の対応が、そのまま問題になっている。

> even a toddler can solve this

- 接続先: なし（手元で完結）
- 配布物: `chall.py`・`output.txt`
- タグ: crypto, 連分数, 二次無理数
- フラグ: `shellmates{n0th1ng_n3w_und3r_th3_sun}`

## 最初に見たもの

```python
p, P, q, Q = 1, 0, 0, 1
for b in FLAG:
    p, P, q, Q = b * p + P, p, b * q + Q, q

k = 2**19 + randbelow(2**19)
print(f"k*x = ({k * (p - Q)} + sqrt({k * k * ((p - Q) ** 2 + 4 * P * q)})) / {2 * q}")
```

`output.txt` は 1 行だけ。

```
k*x = (22993305...3022890 + sqrt(52883918...1149300)) / 70601167...3994406
```

## 見立て

ループの形 `p, P = b*p + P, p` は、**連分数**（`b0 + 1/(b1 + 1/(b2 + …))` の形の分数）の近似分数を作るおなじみの漸化式。フラグの各バイトを係数 `b0, b1, …, b(n-1)` として使っている。

題名の「Ad Infinitum（無限に）」と合わせると、`x` は「フラグのバイト列を**無限に繰り返す**連分数」の値だと読める。

```
x = [b0; b1, …, b(n-1), b0, b1, …]
```

1 周ぶんの漸化式の結果 `p, P, q, Q` を使うと、1 周したあとにまた `x` が現れるので

```
x = (p·x + P) / (q·x + Q)
⇔ q·x² + (Q − p)·x − P = 0
⇔ x = ((p − Q) + sqrt((p − Q)² + 4·P·q)) / (2q)
```

出力の式はちょうどこれに `k` を掛けたもの。つまり

- 出力の 1 つ目の数 `A = k·(p − Q)`
- 2 つ目の数 `B = k²·((p − Q)² + 4Pq)`
- 3 つ目の数 `C = 2q`

で、`x = (A/k + sqrt(B/k²)) / C`。`k` さえ分かれば、`x` を連分数に展開し直すだけでフラグのバイトが順に出てくる。

## 解き方

### 1. `k` を総当たりする

`k` は 2^19〜2^20 の約 52 万通りしかない。しかも `A` は `k` で、`B` は `k²` で割り切れなければならないので、ほとんどの候補はすぐ落ちる。

### 2. 二次無理数を連分数に展開する

`(P + sqrt(D)) / Q` の形の数（二次無理数）は、小数にせず整数だけで正確に連分数へ展開できる。

```
a  = floor((P + floor(sqrt(D))) / Q)   ← 次の係数
P' = a·Q − P
Q' = (D − P'²) / Q
```

これを繰り返す。始まりは `P = p − Q`、`D = (p − Q)² + 4Pq`、`Q = 2q`。この算法は `Q` が `D − P²` を割り切ることが前提だが、`D − P² = 4Pq` は `2q` で割り切れるので満たしている。

### 3. 文字として読めるものを探す

係数が印字できる文字（32〜126）の範囲から外れたらその `k` は捨てる。`}`（125）が出たら終わり。先頭が `shell` のものを表示する。

## スクリプトと実行結果

`solve.py`:

```python
import sys, re
from math import isqrt
s = open(sys.argv[1]).read()
A, B, C = map(int, re.findall(r'\d+', s)[:3])
for k in range(2**19, 2**20):
    if A % k or B % (k*k): continue          # 割り切れない k は捨てる
    a = A // k; D = B // (k*k); c = C
    if (D - a*a) % c: continue
    r = isqrt(D); P, Q = a, c; out = []
    for _ in range(80):
        if Q == 0: break
        t = (P + r) // Q                      # 次の係数 = フラグの次のバイト
        if not 32 <= t < 127: break
        out.append(t); P = t*Q - P; Q = (D - P*P) // Q
        if out[-1] == 125: break              # '}' で終わり
    f = bytes(out)
    if f.startswith(b'shell'): print(k, f)
```

```
$ python3 solve.py output.txt
566390 b'shellmates{n0th1ng_n3w_und3r_th3_sun}'
```

`k = 566390` のときだけ読める文字列になった。

## つまずいた点・学び

- `p, P = b*p + P, p` の形を見たら連分数を疑う。行列で書くと `[[b, 1], [1, 0]]` を順に掛けているのと同じ。
- 「周期的な連分数 ⇔ 二次無理数（`(a + sqrt(D)) / c` の形）」という対応（ラグランジュの定理）がそのまま問題になっている。フラグの「nothing new under the sun」は、この古典的な事実のことだろう。
- 浮動小数で `x` を計算すると、37 文字ぶんの係数を出す前に精度が尽きる。整数だけで進める展開の算法を使うのが要点。
- `k` で値を隠したつもりでも、範囲が 2^19 しかなく、割り切れるかどうかの確認だけで候補がほぼ 1 つに絞れる。
