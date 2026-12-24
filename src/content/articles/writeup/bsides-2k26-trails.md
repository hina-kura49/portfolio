---
title: "トレースから値を解き直して RSA を復号｜BSides Algiers 2k26 Trails writeup"
slug: bsides-2k26-trails
date: 2026-12-19
kind: writeup
field: security
summary: x・y・z を捨てた、だから p と q は戻せない、という RSA の問題。残されたトレースの式から x・y・z を順に解き直し、素数を作り直して復号するまでの記録。
comment: "捨てたから戻せない、って言われると戻したくなる。トレースに式が残ってる時点で、捨てたことにはならないんだよな。"
draft: false
status: "🟢 公開中（2026/12/19）"
---

BSides Algiers 2k26 CTF の crypto の問題「Trails」の writeup。消したはずの値が、出力に残った式から全部戻せてしまう。

x, y and z are gone, there is no way to find p and q now

- 配布物: `chall.py`・`output.txt`
- フラグ: `shellmates{f3272c9f33b998f0c8b270486ef2cd46}`

## 問題

```python
g = 340282366920938463463374607431768211841        # 2^128 + 385（素数）
e = 65537
LOW, HIGH = 2**78, 2**80

def getPrime(label, x, y, z, bits=512):
    seed = int.from_bytes(sha256(f"{label}_{x}_{y}_{z}".encode()).digest(), "big")
    return nextprime(random.Random(seed).getrandbits(bits))

x, y, z = (secrets.randbelow(HIGH - LOW) + LOW for _ in range(3))

t = [
    (3 * x) % g,
    (3 * x**2 + 6 * y * z) % g,
    (3 * x**3 + 18 * x * y * z + 3 * y**3 + 3 * z**3) % g,
]

p = getPrime("p", x, y, z)
q = getPrime("q", x, y, z)
```

RSA の素数 `p`・`q` は、78〜80 ビットの秘密 `x, y, z` から決まる。`x, y, z` は捨てられ、3 つの値 `t` だけが出力されている。`x, y, z` を戻せれば、同じ手順で `p`・`q` を作り直せる。

## 見立て

`t` の 3 つの式には見覚えのある形がある。行列

```plain
    | x  y  z |
A = | z  x  y |
    | y  z  x |
```

（巡回行列。s³ = 1 となる s を使って x + y·s + z·s² と書けるもの）の、

- A の対角の和（トレース）= 3x
- A² のトレース = 3x² + 6yz
- A³ のトレース = 3x³ + 18xyz + 3y³ + 3z³

になっている。題名の Trails は trace のこと。ただ、解くのにこの見方は要らず、3 つの式を順に解けばよい。

## 解き方

### 1. x

`x < 2^80` なので `3x < g`（g は 128 ビット）。mod を取っても変わらない。

```plain
x = t[0] / 3 = 524591540917760430932741   （79 ビット）
```

### 2. y·z と y³+z³（mod g）

x が分かったので、

```plain
P  = y·z     ≡ (t[1] − 3x²) / 6           (mod g)
S3 = y³ + z³ ≡ (t[2] − 3x³ − 18x·P) / 3   (mod g)
```

割り算は mod g の逆数（`pow(6, -1, g)`）。`y·z` は本当は約 160 ビットあるので、ここで分かるのは mod g の値だけ。

### 3. s = y + z

`y³ + z³ = (y+z)³ − 3yz(y+z)` なので、

```plain
s³ − 3P·s − S3 ≡ 0   (mod g)
```

mod g の 3 次方程式。`s = y + z < 2^81` と小さいので、根のうち 81 ビット以下のものが本物。

### 4. y と z

y と z は `T² − s·T + P ≡ 0 (mod g)` の 2 つの根。y も z も g より小さいので、mod g の根がそのまま本物の値になる。

```plain
y, z = 409484352007007919111006, 312352291219557374591306
```

### 5. mod p の方程式の根の求め方

sage が無かったので自分で書いた。有限体の上の多項式 f の根は、次の 2 段で求まる。

1. **一次の因子だけを取り出す。** `X^g − X` は「mod g のすべての数を根に持つ多項式」なので、`gcd(f, X^g − X)` は f の一次の因子の積になる。`X^g` は f で割った余りを繰り返し二乗で計算する。
2. **分ける。** 適当な a を選び、`gcd(h, (X + a)^((g−1)/2) − 1)` を取ると、およそ半分の確率で根が 2 つの組に分かれる。1 次になるまで繰り返す。

多項式の掛け算・割り算・gcd を、係数のリストで 60 行ほど。

### 6. p・q を作り直す

```python
seed = int.from_bytes(sha256(f"p_{x}_{y}_{z}".encode()).digest(), "big")
p = nextprime(random.Random(seed).getrandbits(512))
```

- `random.Random(seed).getrandbits(512)` は Python の標準の乱数なので、同じ種なら同じ値が出る。
- `sympy.nextprime` の代わりに、Miller-Rabin の素数判定を自分で書いて、1 ずつ増やして探した。
- y と z はどちらがどちらか分からないので、両方の順で試し、`n % p == 0` になるほうを採る。

あとはふつうの RSA の復号。

## 実行結果

```plain
x = 524591540917760430932741 79
y,z = 409484352007007919111006 312352291219557374591306
b'shellmates{f3272c9f33b998f0c8b270486ef2cd46}'
```

## 学び

- 未知数が小さい（80 ビット）のに法が大きい（128 ビット）と、mod を取っても情報がほとんど消えない。1 つ目の式はそのまま、残りも「mod g の根 = 本物の値」になる。
- 3 つの対称式（和・積・3 乗の和にあたるもの）が与えられたら、基本対称式に直して方程式を解く、という定番の流れ。
- 有限体の上の多項式の根は、`gcd(f, X^p − X)` と乱数での分割で求まる。道具が無くても書ける大きさ。
