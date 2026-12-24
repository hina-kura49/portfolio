---
title: "近似公約数を LLL で解く｜BSides Algiers 2k26 Camel writeup"
slug: bsides-2k26-camel
date: 2026-12-19
kind: writeup
field: security
summary: "フラグの整数 a に 256 ビットの素数を掛け、128 ビットの素数を足した値が 15 個与えられる問題。近似公約数の問題と見て 7 次元の格子を作り、自作の LLL で a を取り出すまでの記録。"
comment: "近似公約数と気づけば、あとは格子を組むだけ。LLL を自分で書いたのは、仕組みを手で確かめたかったからなんだよね。"
draft: true
status: "⏳ 2027/01/31 公開予定"
queue: 50
---

BSides Algiers 2k26 CTF の crypto の問題「Camel」の writeup。共通の数に小さな誤差が足された「近似公約数」を、格子の簡約（LLL）で解く。

> s3iba lkhobza ah

- 配布物: `chall.py`・`output.txt`
- フラグ: `shellmates{b4by_LLL_3ich_ya_galil}`

## 問題

```python
from Crypto.Util.number import bytes_to_long,getPrime
flag = b"shellmates{REDACTED}"
a = bytes_to_long(flag)
for _ in range(15):
	b = getPrime(256)
	c = getPrime(128)
	print(a*b+c)
```

フラグを整数にした `a` に、毎回違う 256 ビットの素数 `b` を掛け、128 ビットの素数 `c` を足したものが 15 個出力されている。

## 見立て

`c` が無ければ、15 個の最大公約数を取るだけで `a` が出る。小さな `c` が足されているので割り切れない。これは「近似公約数」（approximate common divisor）と呼ばれる型の問題で、格子の簡約（LLL）で解ける。

大きさの見当:

- 出力 N_i は 526〜527 ビット → `a` は約 270 ビット（フラグは 34 バイト前後）
- `b` は 256 ビット、`c` は 128 ビット

## 解き方

### 1. `a` を消す

N_i = a·b_i + c_i なので、

```
b_0·N_i − b_i·N_0 = b_0·c_i − b_i·c_0
```

`a` の項が消える。右辺は 256 + 128 = 約 384 ビットで、N（526 ビット）に比べてずっと小さい。「N_0, N_1, … を整数係数で足し引きして、不自然に小さい値を作る組み合わせ」を探せば `b_0` が分かる。

### 2. 格子を作る

t 個の追加の出力を使う（t+1 次元）。

```
行 0:  ( 2^128,  N_1,   N_2,  …,  N_t )
行 1:  (   0,   −N_0,    0,   …,   0  )
行 2:  (   0,     0,   −N_0,  …,   0  )
 ⋮
行 t:  (   0,     0,     0,   …, −N_0 )
```

行 0 を b_0 倍、行 i を b_i 倍して足すと、

```
( b_0·2^128,  b_0·N_1 − b_1·N_0,  …,  b_0·N_t − b_t·N_0 )
= ( b_0·2^128,  b_0·c_1 − b_1·c_0,  …,  b_0·c_t − b_t·c_0 )
```

全部の成分が約 2^384 の、短いベクトルになる。先頭の重み `2^128` は、`b_0`（256 ビット）をほかの成分と同じ大きさにそろえるためのもの。

### 3. 次元を決める

LLL が見つけられるのは、格子の「ふつうの短さ」より十分短いベクトル。目安は体積の (t+1) 乗根で、約 2^((128 + 526·t)/(t+1))。

- t = 6（7 次元）: 約 2^469 → 2^384 より十分大きいので見つかる

15 個全部を使う必要はない。次元が小さいほうが速い。

### 4. LLL

数学のライブラリが無かったので、Python の `fractions.Fraction`（正確な分数）で教科書どおりの LLL を書いた（δ = 3/4）。7 次元・526 ビットで約 3.4 秒。

```python
def lll(B, delta=F(3,4)):
    n = len(B)
    dot = lambda u, v: sum(x*y for x, y in zip(u, v))
    def gs():                          # グラム・シュミットの係数とノルム
        Bs = []; mu = [[F(0)]*n for _ in range(n)]; nr = []
        for i in range(n):
            v = [F(x) for x in B[i]]
            for j in range(i):
                mu[i][j] = dot(B[i], Bs[j]) / nr[j]
                v = [a - mu[i][j]*b for a, b in zip(v, Bs[j])]
            Bs.append(v); nr.append(dot(v, v))
        return mu, nr
    mu, nr = gs(); k = 1
    while k < n:
        for j in range(k-1, -1, -1):   # 大きさの簡約
            q = round(mu[k][j])
            if q:
                B[k] = [a - q*b for a, b in zip(B[k], B[j])]
                for l in range(j): mu[k][l] -= q*mu[j][l]
                mu[k][j] -= q
        if nr[k] >= (delta - mu[k][k-1]**2) * nr[k-1]: k += 1     # Lovász 条件
        else:
            B[k], B[k-1] = B[k-1], B[k]; mu, nr = gs(); k = max(k-1, 1)
    return B
```

### 5. `a` を取り出す

簡約後の行のうち、先頭の成分が `2^128` で割り切れるものから `b_0 = |先頭| >> 128`。

`a = N_0 // b_0`（`c_0 < b_0` なので、切り捨てでちょうど `a` になる）。

### 6. 検算

15 個すべてで、`N_i mod a` が 128 ビット以下、`N_i // a` がちょうど 256 ビットになることを確かめた。

## 実行結果

```
$ python3 solve.py output.txt 6
b0 bits 256
b'shellmates{b4by_LLL_3ich_ya_galil}'
```

## 学び

- 「共通の数 × 乱数 + 小さな誤差」は近似公約数。誤差が小さければ格子で解ける。
- 格子の重み（今回の `2^128`）は、「見つけたいベクトルの成分の大きさをそろえる」ために入れる。
- 小さな次元なら、LLL は道具なしでも書ける。
