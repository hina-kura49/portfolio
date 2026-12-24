---
title: "上位ビットの漏れを隠れ数問題で解く｜BSides Algiers 2k26 Boneh Appetit writeup"
slug: bsides-2k26-crypto-boneh-appetit
date: 2026-12-19
kind: writeup
field: security
summary: "大きな数を N で割った小数が 32 回返ってくる問題。浮動小数から漏れる上位 53 ビットを集めて隠れ数問題（HNP）として格子で f(flag) を戻し、Coppersmith の方法でフラグを求めるまでの記録。"
comment: "浮動小数から上位ビットが漏れてるっていうのが、まず面白い。HNP と Coppersmith の合わせ技、きれいにはまると気持ちいい。"
draft: true
status: "⏳ 2027/01/26 公開予定"
queue: 45
---

BSides Algiers 2k26 CTF の crypto の問題「Boneh Appetit」の writeup。浮動小数の表示から漏れる上位ビットを集め、隠れ数問題と Coppersmith の方法の 2 段で解く。

> well, that's on you

- 接続先: `nc crypto-boneh-appetit.challenges.bsides.shellmates.club 11101`
- 配布物: `server.py` だけ
- 作者: sp1n0z4
- タグ: crypto, hidden-number-problem, lattice, LLL, coppersmith
- フラグ: `shellmates{3v3n_th3_w4lls_h4v3_34rs}`

## 最初に見たもの

```python
FLAG = os.environ.get("FLAG", "shellmates{dummy_flag}").encode()
assert len(FLAG) <= 36
N = getPrime(512) * getPrime(512)
g, a = 4, randbelow(N)
f = [randbelow(N) for _ in range(4)]
lucky = sum(c * bytes_to_long(FLAG) ** i for i, c in enumerate(f)) % N
print(f"{N = }\n{g = }\nA = {pow(g, a, N)}\n{f = }")

for _ in range(32):
    X = int(input("your public key > "))
    assert 1 < X < N - 1
    print(f"ticket = {lucky * pow(X, a, N) % N / N}")   # ← 整数どうしの「/」＝浮動小数
```

- `N` は 1024 ビットの RSA の法（2 つの素数の積）。`g = 4`、`A = g^a mod N`、`f`（3 次の多項式の係数 4 個）は公開。
- `lucky = f(flag) mod N`。フラグは 36 バイト以下なので、数にすると 288 ビット以下。
- 32 回まで `X` を送れる。返ってくるのは `lucky * X^a mod N` を `N` で割った**小数**。
- 接続のたびに `N`・`a`・`f` は作り直される。

## 穴

1. `ticket` は Python の浮動小数（倍精度。有効な桁は 2 進で 53 ビット）で表示される。つまり、1024 ビットある `lucky * X^a mod N` の**上位およそ 53 ビットだけ**が毎回漏れる。
2. `a` は知らないが、`X = g^r mod N` を送れば `X^a = (g^a)^r = A^r mod N` で、**こちらで計算できる数**になる。「分かっている数 `t` を掛けた `lucky * t mod N` の上位ビット」が 32 個集まる。これは隠れ数問題（HNP。秘密の数に既知の数を掛けたものの一部のビットから秘密を当てる問題。Boneh と Venkatesan が定式化した。題名はここから）。
3. 集まる情報は 32 × 約 53 ビット ≒ 1700 ビットで、`lucky`（1024 ビット）より多い。だから `lucky` は 1 つに決まる。
4. `lucky` が分かると、`f(x) ≡ lucky (mod N)` という 3 次の合同式が残る。`N` の素因数が分からないと普通は解けないが、根が `N^(1/3)`（約 2^341）より小さいときは Coppersmith の方法で求まる。フラグは 288 ビット以下なので条件に入る。

## 解き方

### 1. 32 個の値を集める

乱数 `r` を選び、`X = 4^r mod N` を送る。`1 < X < N-1` の検査があるので `r = 0`（`X = 1`）は使えない。乱数の `r` なら実質当たらない。

```python
for i in range(32):
    r = randbelow(N); X = pow(4, r, N)
    assert 1 < X < N-1
    s.sendall(str(X).encode() + b"\n")
    ...
    tk.append(float(...)); rs.append(r)
```

接続し直すと `N` も `a` も変わるので、1 回の接続で 32 個を取り切って、`N`・`A`・`f`・`r`・`ticket` をファイルに残した。返ってきた値はこういうもの:

```
0.15719270733810078
0.424503813970968
0.5510547000746849
```

### 2. 格子で `lucky` を戻す

記号を置く。`t_i = A^(r_i) mod N`（既知）、`u_i = ticket_i × N` の整数部分（既知）。

小数の表示は、Python では「読み戻すと同じ浮動小数になる最短の文字列」なので、`float()` で読めばサーバーが持っていた値そのものに戻る。`Fraction(float)` にすると誤差なしの分数になり、`N` を掛けても丸めが入らない。

```python
us = [int(Fraction(x) * N) for x in tickets]
```

漏れているのは上位 53 ビットほどなので、ある整数 `k_i` があって

```
lucky * t_i - k_i * N - u_i = e_i      （|e_i| は N / 2^53 くらい）
```

となる。未知なのは `lucky` と `k_i` と `e_i`。`e_i` が「小さい」ことを使う。

`K = 2^53` として、次の 34 行 × 34 列の行列を作る（行が格子の基底）。

```
[ K·N                          0    0 ]   ← 32 行（対角に K·N）
[       K·N                    0    0 ]
[             ...              0    0 ]
[ K·t_1  K·t_2  ...  K·t_32    1    0 ]   ← t の行
[ K·u_1  K·u_2  ...  K·u_32    0    N ]   ← u の行
```

「t の行を `lucky` 倍」＋「上の行を `-k_i` 倍」−「u の行」を作ると、

```
( K·e_1, K·e_2, ..., K·e_32,  lucky,  -N )
```

というベクトルが格子の中にあることになる。成分はどれも `N` くらいの大きさ（`K·e_i` は `2^53 × N/2^53`）。

一方、この格子の「ふつうの」短いベクトルの長さは、行列式の 34 乗根くらい、つまり `N × K^(32/34)` ≒ `N × 2^50` くらい。上のベクトルはそれより 2^50 倍ほど短いので、格子の中で飛び抜けて短い。LLL（格子の基底を短いベクトルに整える手順）をかければ、基底の中にこれが出てくる。

`K` を掛けるのは、誤差の成分（もとは `N/2^53` くらい）と `lucky` の成分（`N` くらい）の大きさをそろえるため。そろえないと、`lucky` の成分が大きいベクトルが「短い」と見なされない。

LLL のあと、最後の成分が `±N` の行を探し、その手前の成分を（符号を合わせて）`lucky` とする。

```python
L = fmpz_mat(M).lll()
for r in range(n+2):
    row = [int(L[r, c]) for c in range(n+2)]
    if abs(row[n+1]) == N:
        s = -1 if row[n+1] == N else 1
        cands.append((s*row[n]) % N)
```

候補は 1 個だけ出た。念のため、その `lucky` で 32 個の `(lucky * t_i mod N) / N` を計算し直し、表示された値との差が全部 2^-50 未満であることを確かめた。

### 3. Coppersmith でフラグを戻す

`f(x) - lucky ≡ 0 (mod N)` の小さい根を探す。

**未知の部分を小さくする。** フラグは `shellmates{` で始まり `}` で終わる。長さを `L` バイトと仮定すると、

```
x = P + 256·y
P = "shellmates{" × 256^(L-11) + 0x7d     （既知の部分）
y < 256^(L-12)                            （中身。L = 36 なら 192 ビット）
```

`y` についての 3 次式 `q(y) = f(P + 256y) - lucky` に直し、最高次の係数の逆元を掛けて、先頭の係数を 1 にする（Coppersmith の方法は先頭が 1 の多項式を前提にしている）。長さ `L` は分からないので、36 から下へ順に試す。

**格子の組み方（Howgrave-Graham の形）。** `y_0` が本当の根なら、`q(y_0)` は `N` の倍数。だから

```
g_{i,j}(y) = N^(m-i) · y^j · q(y)^i
```

はどれも、`y = y_0` で `N^m` の倍数になる。これらを整数で足し合わせた多項式 `h(y)` も同じ。もし `h` の係数が十分小さくて `|h(y_0)| < N^m` になれば、「`N^m` の倍数で、絶対値が `N^m` 未満」なので `h(y_0) = 0` が**整数の上で**成り立つ。合同式が普通の方程式に変わるので、あとは整数の根を求めるだけでよい。

小さい係数の `h` を探すのが LLL の仕事。根の上限を `X`（= `256^(L-12)`）として、`g_{i,j}(yX)` の係数を行に並べた行列を作る（`X` を掛けておくと、「係数が小さい」と「`|y| < X` の範囲で値が小さい」がそろう）。

```python
def small_roots(p, N, X, m=4, t=2):
    d = len(p)-1
    polys = []; pw = [1]
    for i in range(m+1):
        for j in range(d if i < m else t):
            polys.append([0]*j + [c * N**(m-i) for c in pw])
        pw = pmul(pw, p)
    dim = len(polys)
    M = [[(q[k] * X**k if k < len(q) else 0) for k in range(dim)] for q in polys]
    L = fmpz_mat(M).lll()
```

`m = 4`、追加の行 `t = 2` で、3×4 + 2 = 14 次元。LLL の結果の先頭の数行を多項式に戻し（`X^k` で割る）、因数分解して 1 次の因数から整数の根を拾う。

```python
        _, facs = fmpz_poly(h).factor()
        for fac, _e in facs:
            if fac.degree() == 1:
                a0, a1 = int(fac[0]), int(fac[1])
                if a0 % a1 == 0: roots.add(-a0 // a1)
```

出てきた `y` から `x = P + 256y` を作り、`f(x) mod N == lucky` になるものだけを答えとする。

## スクリプトの要点と実行結果

- `solve.py local` : 自分で `N`・`a`・フラグを作って、同じ形の問題を解く（手元の試験）
- `solve.py remote <保存先>` : つないで 32 個取り、保存して解く
- `solve.py file <json>` : 保存した値から解き直す

LLL は `python-flint`（`fmpz_mat.lll()`）を使った。SageMath が無くても足りる。

先に手元の試験で両方の段が当たることを確かめた。

```
$ python solve.py local
hnp cands 1 0.2049999237060547 match
consistent True
lucky = 8795624683759200657377009196746017355672823528832808001854589944026818672176...
FLAG b'shellmates{t3st_fl4g_0f_s0me_l3ngth}' 0.24158501625061035
```

本番で取った値（`data/run1.json`）からの解き直し:

```
$ python solve.py file data/run1.json
hnp cands 1 0.3277139663696289 None
consistent True
lucky = 102185954831594618430381897623121463240320671931473601763775234475321640252355047365334756536571230466632734450733514113302937174023153640226908632606588912932814488974312520953868140019095398046200586990890290579579027546938774705689682861969763607323936908696648909599683018708475354483778123924715220850442
FLAG b'shellmates{3v3n_th3_w4lls_h4v3_34rs}' 0.38803720474243164
```

（`None` は「正解の `lucky` を知らない」という意味の表示。手元の試験のときだけ `match` になる。）

計算は両方の段を合わせて 0.4 秒ほど。長さ 36 の 1 回目で当たった。フラグは 36 バイトちょうどで、`f(flag) mod N` が求めた `lucky` と一致する。

## つまずいた点

- 今回は大きくつまずかなかった。先に手元で同じ形の問題を作って確かめたので、本番は 1 回の接続で済んだ。
- 気をつけたのは小数の読み方。表示された文字列を 10 進のまま自分で丸めると、下の桁がずれる。`float()` で読んで `Fraction` にすれば、サーバーが持っていた値と厳密に同じになる。
- `X = 1`（`r = 0`）と `X = N-1` は検査で弾かれる。`X` を自由に選べるように見えて、`a` を知らない以上、使えるのは `g` のべき乗だけ。

## 学び

- 「大きな数を割って小数で見せる」は、上位ビットを漏らしているのと同じ。倍精度なら 1 回で約 53 ビット。
- 漏れたビットの合計が秘密のビット数を超えていれば、隠れ数問題として格子で解ける。行列は「法を対角に並べ、乗数の行と観測値の行を足す」だけで、誤差と秘密の大きさをそろえる倍率（今回は 2^53）が肝心。
- Diffie-Hellman の形をしていても、公開値 `A = g^a` があれば `g^r` を送って `A^r` を自分で計算できる。秘密の `a` を知らなくても、既知の乗数を好きなだけ作れる。
- 法の素因数が分からない多項式の合同式でも、根が `N^(1/次数)` より小さければ Coppersmith の方法で解ける。分かっている部分（フラグの先頭と末尾）を外に出して未知の部分を小さくすると、小さい格子で済む。
