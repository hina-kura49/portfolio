---
title: "近い素数をフェルマー法で分ける｜BSides Algiers 2k26 Baby RSA writeup"
slug: bsides-2k26-warmup-baby-rsa
date: 2026-12-19
kind: writeup
field: security
summary: "2 つの素数がごく近い RSA の問題。フェルマー法で n を二乗の差の形に直して p と q に分け、秘密鍵を作って復号するまでの記録。"
comment: "素数が近すぎると、フェルマー法で一瞬で割れる。RSA の素数選びの大事さが一番分かりやすい形。"
draft: true
status: "⏳ 2027/01/09 公開予定"
queue: 22
---

BSides Algiers 2k26 CTF の warmup の問題「Baby RSA」の writeup。2 つの素数が近すぎる RSA は、フェルマー法ですぐに分けられる。

> Let's warm up for crypto

- 配布物: `dist.zip`（`chall.py`・`output.txt`）
- フラグ: `shellmates{4a530388554fdd65e793139981cdd4fb}`

## 最初に見たもの

`chall.py` の鍵を作る部分。

```python
e = 65537

while True:
    p = getPrime(512)
    q = p + 2 * randbelow(2**20)   # q は p のすぐ近くから探し始める
    while not isPrime(q):
        q += 2

    n = p * q
    phi = (p - 1) * (q - 1)
    if p != q and GCD(e, phi) == 1:
        break

c = pow(m, e, n)
```

`output.txt` には `n`・`e`・`c` の 3 つが入っている。`m` はフラグを整数にしたもの。

## 穴

- RSA は、`n` を 2 つの素数 `p`・`q` に分けられないことを安全の根拠にしている。
- ところが `q` は「`p` に 2^21 未満の数を足し、そこから次の素数まで進めた値」。512 ビットの素数どうしなのに、差がとても小さい。
- 2 つの素数が近いと、**フェルマー法**（`n` を「二乗の差」の形に直して分ける方法）ですぐに分けられる。

## 解き方

1. `n = p·q` は、`a = (p+q)/2`、`b = (q-p)/2` と置くと `n = a² − b²` と書ける。
2. `p` と `q` が近いので、`a` は `√n` のすぐ上にある。`a` を `⌈√n⌉` から 1 ずつ増やし、`a² − n` が平方数（ある整数の二乗）になるところを探す。
3. 見つかったら `b = √(a² − n)`。`p = a − b`、`q = a + b`。
4. `φ = (p−1)(q−1)`、`d = e⁻¹ mod φ` を求める。
5. `m = c^d mod n` を計算し、バイト列に戻すとフラグになる。

## スクリプトの要点と実行結果

スクリプトは標準ライブラリだけで動く。`output.txt` の値を写したあとの計算は、次のとおり。

```python
from math import isqrt

a = isqrt(n)
if a*a < n: a += 1
while True:
    b2 = a*a - n; b = isqrt(b2)
    if b*b == b2: break
    a += 1
p, q = a-b, a+b; assert p*q == n
m = pow(c, pow(e, -1, (p-1)*(q-1)), n)
print(repr(m.to_bytes((m.bit_length()+7)//8, 'big')))
```

実行結果:

```
$ python3 -I solve.py
b'shellmates{4a530388554fdd65e793139981cdd4fb}'
```

求まった素数の差は `q - p = 544170`（20 ビット）。`p*q == n` の確認も通っている。

## つまずいた点・学び

- つまずいた点は特にない。`q` の作り方を見た時点で方針が決まる。
- `√n` は浮動小数点（`math.sqrt`）で計算すると桁が足りず壊れる。整数のまま計算する `math.isqrt` を使う。
- 学び: RSA の 2 つの素数は、大きいだけでは足りない。互いに離れていないと、フェルマー法で一瞬で分けられる。
