---
title: "最下位ビットから 1 段ずつ決める｜BSides Algiers 2k26 Easy Gauloises writeup"
slug: bsides-2k26-easy-gauloises
date: 2026-12-19
kind: writeup
field: security
summary: "RSA の p・q を 32 ビットずつに切り、区切りどうしの積・和・XOR だけが与えられる問題。どの演算も下位のビットだけで下位が決まることを使い、最下位ビットから 1 段ずつ復元して復号するまでの記録。"
comment: "積も和も XOR も、下位のビットは下位だけで決まる。言われてみれば当たり前なのに、気づくと一気に解ける。"
draft: true
status: "⏳ 2027/01/03 公開予定"
queue: 11
---

BSides Algiers 2k26 CTF の crypto の問題「Easy Gauloises」の writeup。積・和・XOR は下位のビットだけで下位が決まるので、最下位ビットから順に解ける。

> This is just an easy version of the Gauloises challenges, mainly for onsite players

- 配布物: `chall.py`・`output.txt`
- フラグ: `shellmates{bff803a2847d28a5dc3f3befcfc27f90}`
- 提出した時点で、解いたチームは 0 だった

## 問題

```python
p = getPrime(512)
q = getPrime(512)
n = p * q
ct = pow(bytes_to_long(m), 65537, n)

M = (1 << 32) - 1
A = [(p >> (32 * i)) & M for i in range(16)]       # p を 32 ビットずつ 16 個に切る
B = [(q >> (32 * i)) & M for i in range(16)]       # q も同じ

a = [(A[i] * B[i]) & M for i in range(16)]          # 積の下位 32 ビット
b = [(A[i] + B[(i + 3) % 16]) & M for i in range(16)]   # 和の下位 32 ビット
c = [A[(i + 5) % 16] ^ B[i] for i in range(16)]     # XOR
```

RSA の `p`・`q` を 32 ビットの区切り 16 個ずつに切り、区切りどうしの「積」「和」「XOR」が 16 個ずつ、合わせて 48 個出力されている。

未知数は 32 個（各 32 ビット）、式は 48 本（各 32 ビット）。式のほうが多い。

## 見立て

掛け算・足し算・XOR には共通の性質がある。

> **結果の k ビット目は、入力の k ビット目以下だけで決まる。**

- XOR: k ビット目どうしだけ
- 足し算: k ビット目どうしと、下からの繰り上がり
- 掛け算（下位 32 ビット）: 入力の 0〜k ビット目の組み合わせ

上のビットが下のビットに影響することはない。なので、**最下位ビットから 1 段ずつ**、全部の区切りのビットを同時に決めていける。

## 解き方

k ビット目を決める段を考える。0〜k−1 ビット目は決まっているとする。未知数は A_i[k] と B_i[k]（i = 0〜15）の 32 個。

### 1. XOR の式で半分に

```
c_j = A_{j+5} ^ B_j   →   B_j[k] = A_{j+5}[k] ^ c_j[k]
```

B の 16 個は A から決まる。未知数は A の 16 個。

### 2. 和の式でさらに半分に

`b_i = A_i + B_{i+3}` の k ビット目は、

```
b_i[k] = A_i[k] ^ B_{i+3}[k] ^ (下からの繰り上がり)
```

繰り上がりは、決まっている下位のビットから計算できる。1 を代入すると（B_{i+3}[k] = A_{i+8}[k] ^ c_{i+3}[k]）、

```
A_i[k] ^ A_{i+8}[k] = 既知の値 t_i
```

i と i+8 の組になるので、A_0〜A_7 のビットを決めれば A_8〜A_15 のビットが決まる。未知数は **8 個（256 通り）**。（i = 8〜15 の式は同じ組をもう一度言っているので、t_i = t_{i+8} になっているかの確かめに使う。）

### 3. 積の式で絞る

256 通りそれぞれについて、16 本の `(A_i · B_i) の下位 k+1 ビット == a_i の下位 k+1 ビット` を確かめ、合うものだけ残す。

8 個の未知数に対して式が 16 本あるので、ほとんど残らない。実際、候補はどの段でも 2 個ほどだった。

### 4. 32 段くり返す

```python
states = [([0]*16, [0]*16)]
for k in range(32):
    mask = (1 << (k + 1)) - 1
    new = []
    for A, B in states:
        s = [((b[i] >> k) & 1) ^ (((A[i] + B[(i+3) % 16]) >> k) & 1) for i in range(16)]
        t = [s[i] ^ ((c[(i+3) % 16] >> k) & 1) for i in range(16)]
        if any(t[i] != t[i+8] for i in range(8)): continue
        for bits in range(256):
            Ak = [(bits >> i) & 1 for i in range(8)]
            Ak += [Ak[i] ^ t[i] for i in range(8)]
            A2 = [A[i] | (Ak[i] << k) for i in range(16)]
            B2 = [B[j] | ((Ak[(j+5) % 16] ^ ((c[j] >> k) & 1)) << k) for j in range(16)]
            if all((A2[i] * B2[i]) & mask == a[i] & mask for i in range(16)):
                new.append((A2, B2))
    states = new
```

`s` の計算で、`(A[i] + B[i+3]) >> k` の最下位ビットが「下からの繰り上がり」になっている（A と B の k ビット目はまだ 0 なので）。

### 5. 確かめて復号

残った候補から p と q を組み立て、`p * q == n` になるものを選ぶ。あとはふつうの RSA の復号。

## 実行結果

```
bit 29 candidates 2
bit 30 candidates 2
bit 31 candidates 2
b'shellmates{bff803a2847d28a5dc3f3befcfc27f90}\n'
```

Python の標準ライブラリだけで、1 秒かからない。

## 学び

- 足し算・掛け算（mod 2^k）・XOR・AND・OR・左シフトは、どれも「下位のビットだけで下位が決まる」。こういう演算だけでできた式は、最下位ビットから順に解ける。右シフトや割り算、比較が混ざるとこの性質が崩れる。
- 候補が増えすぎないかは、「1 段あたりの未知数の数」と「式の数」を比べれば見当がつく。今回は線形の式（XOR と和）で 32 個 → 8 個に減り、積の 16 本が残りを絞った。
- 掛け算の式は、区切りが偶数だと絞る力が弱くなる（`A · B` の k ビット目に相手の k ビット目が効かなくなる）。今回は候補が 2 個で安定していたので、気にせず済んだ。
- 「easy」と書いてあっても、解いたチームが少ない問題はある。式を眺めて性質に気づけば短く解ける型だった。
