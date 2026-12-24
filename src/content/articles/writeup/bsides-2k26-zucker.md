---
title: "2 変数 Coppersmith で RSA 解読｜BSides Algiers 2k26 Zucker writeup"
slug: bsides-2k26-zucker
date: 2026-12-19
kind: writeup
field: security
summary: e = 3 の RSA で、同じフラグに別々の乱数を付け、違う法で暗号化した 2 つの暗号文から解く問題。CRT で 1 本にまとめ、乱数の差を未知数に加えた 2 変数の Coppersmith で解いた記録。
comment: "e = 3 で、同じフラグを違う法で 2 回暗号化。乱数の差を未知数に足して 2 変数の Coppersmith に持ち込むのが鍵だった。"
draft: false
status: "🟢 公開中（2026/12/19）"
---

BSides Algiers 2k26 CTF の crypto の問題「Zucker」の writeup。法の違う 2 つの暗号文を CRT で 1 本の式にまとめ、2 変数の Coppersmith で解く。

> Aegroto dum anima est, spes est

- 配布物: `chall.py`・`output.txt`
- フラグ: `shellmates{h1dd3n_h4rm0ny_b34ts_th3_0bv10us}`

## 問題

```python
FLAG = os.environ.get("FLAG", "shellmates{dummy_flag_dummy_flag_dummy_flag}").encode()
assert 44 <= len(FLAG) <= 46

def cup():
    while True:
        p, q = getPrime(512), getPrime(512)
        if (p - 1) % 3 and (q - 1) % 3:
            return p * q

m = bytes_to_long(FLAG)
for _ in range(2):
    n = cup()
    print(f"{n = }\nc = {pow((m << 64) | bytes_to_long(os.urandom(8)), 3, n)}")
```

RSA、e = 3。同じフラグ `m` に、毎回違う 8 バイトの乱数 `r` を下に付けて、違う法 `n1`・`n2` で暗号化したものが 2 つ出力されている。

```plain
c1 = ((m << 64) + r1)^3  mod n1
c2 = ((m << 64) + r2)^3  mod n2
```

## 定番の攻撃がそのままでは使えない

- **Håstad の放送攻撃**: e = 3 なら同じ平文の暗号文が 3 つ要る。2 つしかないし、乱数が付いていて同じ平文でもない。
- **Franklin-Reiter／Coppersmith の short pad**: 同じ法で暗号化されている必要がある。法が違う。
- **1 本だけで Coppersmith**: 平文の先頭 `shellmates{`（11 バイト）は分かっている。未知の部分は「中身 + `}` + r」で、フラグが 44 バイトなら 328 ビット、46 バイトなら 344 ビット。1 変数の Coppersmith で届くのは n^(1/3) ≈ 341 ビットまでなので、ぎりぎりか届かない。

2 本を組み合わせる必要がある。

## 解き方

### 1. CRT で 1 本にまとめる

N = n1·n2（約 2048 ビット）とし、

- a1: n1 で割ると 1、n2 で割ると 0 になる数
- a2: n2 で割ると 1、n1 で割ると 0 になる数

を作る（`a2 = n1 · (n1 の n2 での逆数)`）。C = a1·c1 + a2·c2 mod N。

### 2. 未知数を 2 つにする

- u = (m << 64) + r1 … 1 本目の平文
- d = r2 − r1 … 2 つの乱数の差（|d| < 2^64）

とすると、2 本目の平文は u + d。CRT でまとめると、

```plain
a1·u³ + a2·(u + d)³ ≡ C   (mod N)
```

a1 + a2 ≡ 1 (mod N) なので、整理すると

```plain
G(u, d) = u³ + a2·(3u²d + 3ud² + d³) − C ≡ 0   (mod N)
```

さらに u = K + x と置く。K は `shellmates{` を上位に置いた既知の部分、x は未知の下位（X = 2^328〜2^344）。

未知数は x（最大 344 ビット）と d（64 ビット）の 2 つ。法は 2048 ビット。全次数 3 の 2 変数の多項式に対する Coppersmith の目安は X·Y < N^(1/3) ≈ 2^682 で、X·Y ≈ 2^408 は十分小さい。

### 3. 2 変数の Coppersmith

「mod N^m で 0 になる多項式」をたくさん作り、その係数を並べた格子を LLL で簡約して、**整数の上で** 0 になる多項式を得る、という方法。

- m = 2、全次数 8 以下の単項式 x^a·d^b（a + b ≤ 8）をすべて使う → **45 次元**
- 単項式 (a, b) に対応する行: k = min(2, ⌊a/3⌋) として

```plain
x^(a − 3k) · d^b · G^k · N^(2 − k)
```

  どの行も、正しい (x, d) を入れると N² の倍数になる。G の x³ の係数が 1 なので、行列は三角になる。

- 列には x → x·X、d → d·Y の重みを付ける。

見積もり: 行列式の対数が約 178,104 ビット、上限（2·2048·45）が 184,320 ビットで、46 バイトでも余裕がある。m = 2・全次数 6（28 次元）では 46 バイトに足りない。

LLL は fpylll で約 12 秒。簡約後の先頭の行のノルムは約 2^3906 で、N² ≈ 2^4092 より小さい → 整数の上で 0 になる多項式になっている。

### 4. 根を取り出す

簡約後の先頭 2 本の多項式 h1・h2 は、どちらも正しい (x, d) で 0 になる。

1. `polresultant(h1, h2, x)` で x を消し、d だけの多項式にする（pari-gp）
2. その整数根 → d = 7369031705791078015
3. d を h1 に代入し、x の整数根を求める

### 5. 検算と長さ

u1 = K + x、u2 = u1 + d として、

```plain
pow(u1, 3, n1) == c1  and  pow(u2, 3, n2) == c2
```

が両方成り立つことを確かめる。`u1 >> 64` をバイト列に戻すとフラグ。

長さは 44・45・46 を全部試した。根が出たのは 44 だけ。

## 結果

スクリプトは、検算が通ると `VERIFIED` と 2 つの乱数、続けてフラグを出す。

- r1 = `0x7dce35cea58610aa`、r2 = `0xe4124519cfcaaf29`
- フラグ: `shellmates{h1dd3n_h4rm0ny_b34ts_th3_0bv10us}`（44 バイト）

（実行時の出力そのものは保存していない。）

## 道具

手元（Mac）に sage が無かったので、`ubuntu:24.04` のコンテナに apt で 3 つ入れて使った。

```plain
apt-get install -y python3-fpylll python3-sympy pari-gp
```

- fpylll: LLL
- pari-gp: 終結式と整数根（`polresultant`、`nfroots`）
- sympy: 自作の試験問題（46 バイト）を作るための素数生成

格子を組む部分は、多項式を「(x の次数, d の次数) → 係数」の辞書で持つ形で、自前で実装した。

## つまずいた点

最初、k = 0 の行（`x^a · d^b · N²`）の係数を mod N² で丸めて 0 にしてしまった。行が消えて LLL が一瞬で終わり、終結式が全部 0 になった。**N^m を掛けただけの行は、丸めずにそのまま入れる。**

## 学び

- 法が違っても、CRT でまとめれば「大きな法の 1 本の式」になる。乱数の差 d を未知数に加えれば、Håstad と short pad を合わせたような形で解ける。
- 既知の先頭（フラグの書式）は、未知数を小さくするのに効く。
- 先に「未知数の大きさの積が、法の何乗根より小さいか」を見積もると、格子の大きさの見当がつく。本番の前に、自作の同じ形の問題で設定が届くことを確かめておくと、失敗したときに「設定が足りないのか、考え方が違うのか」を切り分けられる。
