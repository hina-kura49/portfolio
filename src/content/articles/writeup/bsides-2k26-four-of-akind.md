---
title: "Wagner の一般化誕生日攻撃｜BSides Algiers 2k26 Four Of A Kind writeup"
slug: bsides-2k26-four-of-akind
date: 2026-12-19
kind: writeup
field: security
summary: "SHA-256 を 64 ビットに切り詰めたハッシュで、4 つとも異なり XOR が 0 になる入力を 120 秒以内に答える問題。Wagner の一般化誕生日攻撃を C で実装して 4 つ組を見つけた記録。"
comment: "Wagner の一般化誕生日攻撃、知識としては知ってても書くのは初めてだった。120 秒の制限で C を選んだのは正解だったと思う。"
draft: true
status: "⏳ 2027/01/13 公開予定"
queue: 27
---

BSides Algiers 2k26 CTF の crypto の問題「Four Of A Kind」の writeup。64 ビットに切り詰めたハッシュで、XOR が 0 になる 4 つ組を、Wagner の一般化誕生日攻撃で探す。

> wiiiiw

- 接続先: `nc crypto-four-of-a-kind.challenges.bsides.shellmates.club 11103`
- 配布物: `server.py`
- フラグ: `shellmates{th3_4byss_g4z3s_b4ck}`

## 問題

```python
signal.alarm(120)
salt = os.urandom(8)
H = lambda x: int.from_bytes(sha256(salt + x).digest()[:8], "big")

print(f"salt = {salt.hex()}")
xs = [bytes.fromhex(input(f"card {i} > ")) for i in range(4)]
hs = [H(x) for x in xs]
if len(set(hs)) == 4 and hs[0] ^ hs[1] ^ hs[2] ^ hs[3] == 0:
    print(FLAG)
```

接続ごとに変わる `salt` が示される。`H(x)` は `sha256(salt + x)` の先頭 64 ビット。**4 つの入力で、ハッシュがすべて異なり、XOR が 0** になるものを、120 秒以内に答える。

## 見立て

- 2 つで同じハッシュ（ふつうの衝突）を探すなら、誕生日攻撃で約 2^32 個のハッシュが要る。しかも「4 つとも異なる」条件があるので、衝突 2 組を並べる手は使えない。
- 4 つの XOR が 0 になる組を探す問題は、**Wagner の一般化誕生日攻撃**（k = 4）で、およそ 2^(64/3) ≈ 2^21〜22 個のリスト 4 本で解ける。

## 解き方

### 考え方

4 本のリスト L0〜L3 から 1 つずつ選んで XOR を 0 にしたい。いきなり 64 ビット全部を合わせようとせず、2 段に分ける。

1. **下位 ℓ ビットを先に消す。** L0 と L1 から、ハッシュの下位 ℓ ビットが一致する組 (a, b) を集める。`h_a ^ h_b` は下位 ℓ ビットが 0 になる。L2 と L3 も同じ。
2. **残りを合わせる。** 2 つの組リストから、`h_a ^ h_b == h_c ^ h_d` になるものを探す（下位 ℓ ビットはどちらも 0 なので、上位 64 − ℓ ビットの一致を探すだけ）。

### 大きさ

各リストを 2^ℓ 個にすると、

- 1 段目: 2^ℓ × 2^ℓ 通りのうち、下位 ℓ ビットが合うのは 2^ℓ 組ほど
- 2 段目: 2^ℓ × 2^ℓ 通りのうち、残り 64 − ℓ ビットが合うのは 2^(2ℓ − (64−ℓ)) = 2^(3ℓ − 64) 組ほど

ℓ = 22 だと期待される解は約 4 個、ℓ = 23 だと約 32 個。外れると salt が変わってやり直しになるので、余裕を見て **ℓ = 23**（各リスト約 839 万個）にした。

### 実装（C）

Python だと 3,300 万回の SHA-256 と並べ替えが遅いので、C で書いた。

```c
#define NB 23
#define N (1u<<NB)
#define MASK ((uint64_t)N-1)
typedef struct { uint64_t h; uint32_t i, j; } E;      // ハッシュと連番（16 バイト）

// 入力は「リスト番号 1 バイト + 連番 4 バイト」の 5 バイト
static uint64_t H(int l, uint32_t i){
  uint8_t m[13], d[32]; memcpy(m, salt, 8); m[8] = l; memcpy(m+9, &i, 4);
  CC_SHA256(m, 13, d);                                 // macOS の CommonCrypto
  uint64_t r = 0; for (int k = 0; k < 8; k++) r = r<<8 | d[k]; return r;
}
```

流れ:

1. 4 本のリストを 4 スレッドで作る（pthread）。
2. それぞれ下位 23 ビットで並べ替える（`qsort`）。
3. (L0, L1) と (L2, L3) を、下位 23 ビットが等しいところで突き合わせ、`h_a ^ h_b` と 2 つの連番を残す。できた組は約 839 万ずつ（実測 8,389,387 と 8,384,813）。
4. 2 つの組リストを XOR の値で並べ替え、等しいものを探す。
5. 見つけた 4 つは、ハッシュを計算し直して「XOR が 0・4 つとも異なる」を確かめてから出力する。

入力の頭にリスト番号を付けてあるので、4 つの入力は必ず別物になる。

- 所要時間: 約 3.4 秒（Apple Silicon、4 スレッド）
- メモリ: リストが 16 バイト × 2^23 × 4 = 512MB、組リスト用に確保する分を合わせて最大 1.3GB ほど

### つなぐ

```python
s = socket.create_connection((HOST, 11103), timeout=30)
# "card 0 > " まで読む
salt = re.search(rb'salt = ([0-9a-f]{16})', buf).group(1).decode()
out = subprocess.run(['./solve', salt], capture_output=True, text=True).stdout.split()
s.sendall(('\n'.join(out) + '\n').encode())      # 4 行まとめて送る
```

## 実行結果

```
b'salt = f60562ce02878825\ncard 0 > '
b'card 1 > card 2 > card 3 > shellmates{th3_4byss_g4z3s_b4ck}\n'
```

1 回目の接続で通った。

## 学び

- 「k 個の XOR（や和）が 0」は、k = 2 なら 2^(n/2)、k = 4 なら 2^(n/3) で解ける。ハッシュを 64 ビットに切り詰めた時点で、4 つ組に対しては 21 ビットほどの強さしか残らない。
- 期待される解の数が 1 桁だと外れることがある。リストを 2 倍にすると解は 8 倍になるので、少し多めに作るのが安全。
- 時間制限のある問題は、手元で適当な salt で通ること・何秒かかるかを確かめてから本番につなぐ。
