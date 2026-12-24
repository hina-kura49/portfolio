---
title: "nonce の使い回しで秘密鍵を出す｜BSides Algiers 2k26 Baby ECC writeup"
slug: bsides-2k26-warmup-baby-ecc
date: 2026-12-19
kind: writeup
field: security
summary: "同じ nonce で 2 回署名してしまった ECDSA の問題。2 つの署名の式を引き算して nonce を求め、そこから秘密鍵（フラグそのもの）を計算するまでの記録。"
comment: "nonce を使い回すと、署名 2 つで秘密鍵が出てくる。ECDSA で一番やっちゃいけないやつを、ちゃんと体で覚えられる問題。"
draft: true
status: "⏳ 2027/01/09 公開予定"
queue: 23
---

BSides Algiers 2k26 CTF の warmup の問題「Baby ECC」の writeup。ECDSA で同じ nonce を 2 回使うと、秘密鍵が計算で出てしまう。

> Who cares if the nonce has been reused

- 配布物: `dist.zip`（`chall.py`・`helper.py`・`output.txt`）
- フラグ: `shellmates{h4D_a_n1C3_W4RMuP?}`

## 最初に見たもの

`chall.py` の署名の部分。ECDSA（楕円曲線を使った電子署名）をそのまま書いたもの。

```python
def sign(msg, d, k):
    z = bytes_to_long(sha256(msg).digest())
    R = mul(k, G)
    r = R[0] % n
    s = (pow(k, -1, n) * (z + r * d)) % n
    return r, s, z

d = bytes_to_long(flag)          # 秘密鍵 d がフラグそのもの
k = randbelow(n - 1) + 1 # My nonce

r1, s1, z1 = sign(msg1, d, k)
r2, s2, z2 = sign(msg2, d, k) # Ops!
```

- `helper.py` は曲線の定義。値は secp256k1（よく使われる標準の曲線）のもので、細工はない。
- `output.txt` には `r`・`s1`・`s2`・`z1`・`z2`・`n` が入っている。

## 穴

- `k` は nonce（署名のたびに新しく作る、使い捨ての乱数）。ここでは 2 つの署名で**同じ `k`** を使っている。
- `k` が同じなので `r` も同じになる。すると 2 本の式の未知数は `k` と `d` の 2 つだけになり、連立方程式として解ける。
- 曲線の計算は一切いらない。`n` を法とした足し算・掛け算・逆数だけで秘密鍵が出る。

## 解き方

式はすべて `mod n`。

1. 2 つの署名の式を並べる。
   - `s1 = k⁻¹ (z1 + r·d)`
   - `s2 = k⁻¹ (z2 + r·d)`
2. 引き算すると `d` が消える。`s1 − s2 = k⁻¹ (z1 − z2)`。よって
   - `k = (z1 − z2) · (s1 − s2)⁻¹`
3. `k` が分かれば、1 本目の式を `d` について解く。
   - `d = (s1·k − z1) · r⁻¹`
4. `d` をバイト列に戻すとフラグになる。

## スクリプトの要点と実行結果

スクリプトは標準ライブラリだけで動く。`output.txt` の値を写したあとの計算は、次の 3 行。

```python
k = (z1 - z2) * pow(s1 - s2, -1, n) % n
d = (s1*k - z1) * pow(r, -1, n) % n
print(repr(d.to_bytes((d.bit_length()+7)//8, 'big')))
```

実行結果:

```
$ python3 -I solve.py
b'shellmates{h4D_a_n1C3_W4RMuP?}'
```

## つまずいた点・学び

- つまずいた点は特にない。`helper.py` の先頭にも「標準どおりなので時間をかけなくてよい」という旨のコメントがあり、曲線側を疑う必要はなかった。
- `pow(x, -1, n)` は Python 3.8 以降で使える「`n` を法とした逆数」。負の数を渡しても正しく計算される。
- 学び: ECDSA の nonce は 1 回でも使い回すと秘密鍵が漏れる。同じ `r` を持つ署名が 2 つあれば、この問題と同じ計算で解ける。
