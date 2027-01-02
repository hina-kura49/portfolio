---
title: "RSA secrets from low bits | BSides Algiers 2k26 Gauloises writeup"
summary: "A challenge where you must find p and q within 5 seconds from values that mix RSA's p, q, dp, and dq 32 bits at a time. Using the small e = 17, I solved it with a search that fixes one bit at a time from the low end and drops candidates that do not fit."
comment: "Just because e is small, you can settle the bits one at a time from the bottom. The 5-second limit really teaches you why pruning the search matters."
---

A writeup of "Gauloises", a crypto challenge from BSides Algiers 2k26 CTF. You recover four mixed secrets with a search that fixes one bit at a time from the low end (branch and prune).

> Izouss would have loved this challenge

- Author: krypt00
- Connection: `nc crypto-gauloises.challenges.bsides.shellmates.club 11104`
- Files: `server.py` (plus `Dockerfile`, `docker-compose.yml`, and a fake `flag.txt`)
- Tags: crypto, rsa, crt, partial-key-exposure, branch-and-prune
- Flag: `shellmates{4f02cb4cdb34fdd82694cc260a153fcc}`

## First look

```python
e = 17
while True:
    p, q = getPrime(512), getPrime(512)
    if (p - 1) % e and (q - 1) % e:
        break

n = p * q
dp, dq = pow(e, -1, p - 1), pow(e, -1, q - 1)      # secret exponents for CRT

M = (1 << 32) - 1
P  = [(p  >> (32 * i)) & M for i in range(16)]     # split into 16 words of 32 bits
Q  = [(q  >> (32 * i)) & M for i in range(16)]
DP = [(dp >> (32 * i)) & M for i in range(16)]
DQ = [(dq >> (32 * i)) & M for i in range(16)]

w = [
    (P[i] ^ (DP[i] >> 3)) + ((Q[i] ^ DQ[i]) << 8) + (P[i] & Q[i])
    for i in range(16)
]
```

- It prints `n`, `e`, and `w`. If you answer `p` and `q` **within 5 seconds**, you get the flag.
- The key is regenerated on every connection. So you cannot solve it slowly by hand. You need a method that finishes in seconds, prepared in advance.
- `dp` and `dq` are secret values used in a trick to speed up RSA decryption (CRT = Chinese Remainder Theorem). `dp = e^-1 mod (p-1)`, `dq = e^-1 mod (q-1)`.

## Analysis

`w[i]` is a single number that mixes the words at the same position of `p`, `q`, `dp`, and `dq` with XOR, AND, and addition. Four secrets are squashed into one, so you cannot recover them from `w` alone.

However, the four secrets are not unrelated.

- `p * q = n`
- `e * dp = 1 + kp * (p - 1)`
- `e * dq = 1 + kq * (q - 1)`

Each of these three equations **can be checked using only the low bits** (the low t bits of a product or sum depend only on the low t bits of the inputs). The contents of `w[i]` can also be checked from the low bits up, since carries in addition only move from low to high.

So you can use a search that "fixes one bit at a time from the low end and drops candidates that do not fit" (branch and prune; the same idea as the Heninger–Shacham method used when part of a private key leaks). The small `e = 17` is what makes this work.

## Solution

### 1. `kp` and `kq` have only 16 options each

Since `e * dp ≡ 1 (mod p-1)`, for some integer `kp`

```
e * dp = 1 + kp * (p - 1)
```

Since `dp < p - 1`, the right side is less than `e * (p-1)`, so `kp < e`. That is, `kp` is one of 1 to 16. The same goes for `kq`. Trying all of them is only 16 × 16 = 256 pairs.

### 2. Fixing `kp` fixes `kq`

Rewriting the equations above:

```
e*dp - 1 + kp = kp * p
e*dq - 1 + kq = kq * q
```

Multiplying the two gives `kp * kq * n` on the right. Taking both sides mod `e` removes the `e*dp` and `e*dq` terms:

```
(kp - 1) * (kq - 1) ≡ kp * kq * n   (mod 17)
```

`n` is known, so once you fix `kp`, this is a linear equation in `kq`. You only try the `kq` that fit, so the pairs to try drop well below 256.

### 3. Extend one bit at a time from the low end

`p` and `q` are odd, so both lowest bits are 1. Starting there, fix bit t (t = 1, 2, …, 511) in order.

- **Bit t of `p`**: try both 0 and 1 (this is the only branch).
- **Bit t of `q`**: fixed uniquely by `p * q ≡ n (mod 2^(t+1))`. Since `p` is odd, setting bit t of `q` flips exactly bit t of the product. So "set it if bit t of the current `p * q` differs from `n`" is enough.

  ```python
  q2 = q | ((((n - p2*q) >> t) & 1) << t)
  ```

- **Low t+1 bits of `dp` and `dq`**: `e = 17` is odd, so it has an inverse modulo `2^(t+1)`. Dividing the equation from step 1 by `e` gives

  ```python
  dp = ((1 + kp*(p2-1)) * einv) & mod      # einv = 17^-1 mod 2^(t+1)
  dq = ((1 + kq*(q2-1)) * einv) & mod
  ```

  directly from the low bits of `p` and `q`.

In the end, only the bits of `p` are free choices. The other three all follow.

### 4. Drop candidates with `w[i]`

Let j (0 to 31) be the position inside the word. Looking at the three terms of `w[i]` from the low bits:

| Term | Needed to get the low m bits |
|---|---|
| `P ^ (DP >> 3)` | Low m bits of `P` and low m+3 bits of `DP` |
| `(Q ^ DQ) << 8` | Low m−8 bits of `Q` and `DQ` |
| `P & Q` | Low m bits of `P` and `Q` |

The low m bits of a sum depend only on the low m bits of each term (carries only go up). The tightest is `DP >> 3`, which **needs `DP` 3 bits ahead**. So when you know up to bit j of the word, you can check only the low `j - 2` bits of `w[i]`.

```python
S = (P ^ (DP >> 3)) + ((Q ^ DQ) << 8) + (P & Q)
if j == 31:
    ok = (S == wi)                       # the whole word is known: check full equality
else:
    ok = ((S ^ wi) & ((1 << (j-2)) - 1)) == 0
```

- The first 3 bits of a word (j = 0, 1, 2) cannot be checked, so they just branch.
- For j ≥ 3, each extension by one bit splits into two and is checked against one bit of `w`. Wrong candidates disappear about half at a time.
- **At the end of a word (j = 31), check against all of `w[i]`.** `w[i]` is about 40 bits, so the high bits that could not be seen before (where the top 3 bits of `DP` matter, and the 8 bits that spill over from `<< 8`) all take effect at once, and wrong candidates drop off sharply here.

If the `kp`, `kq` pair is wrong, no candidates survive partway, so you move to the next pair. Among the candidates that survive to bit 511, the one with `p * q == n` is the answer.

## Script highlights

`solve.py` (pure Python. The only external library is pycryptodome, used to generate primes for local tests).

```python
def solve(n, w):
    for kp in range(1, e):
        kqs = [kq for kq in range(1, e) if ((kp-1)*(kq-1) - kp*kq*n) % e == 0]
        for kq in kqs:
            r = run(n, w, kp, kq)
            if r: return r

def run(n, w, kp, kq):
    cands = [(1, 1)]
    for t in range(1, 512):
        i, j = divmod(t, 32)
        mod = (1 << (t+1)) - 1
        einv = pow(e, -1, 1 << (t+1))
        sh = 32*i; wi = w[i]
        m = j - 2
        mm = (1 << m) - 1 if m > 0 else 0
        new = []
        for p, q in cands:
            for b in (0, 1):
                p2 = p | (b << t)
                q2 = q | ((((n - p2*q) >> t) & 1) << t)
                if j < 3:
                    new.append((p2, q2)); continue
                dp = ((1 + kp*(p2-1))*einv) & mod
                dq = ((1 + kq*(q2-1))*einv) & mod
                P = p2 >> sh; Q = q2 >> sh; DP = dp >> sh; DQ = dq >> sh
                S = (P ^ (DP >> 3)) + ((Q ^ DQ) << 8) + (P & Q)
                if j == 31:
                    if S == wi: new.append((p2, q2))
                elif (S ^ wi) & mm == 0:
                    new.append((p2, q2))
        cands = new
        if not cands: return None
    for p, q in cands:
        if p*q == n: return p, q
```

`p2 >> sh` drops "everything below the current word", so `P`, `Q`, `DP`, and `DQ` are the known bits of the current word.

## Output

Because of the 5-second limit, I first built the same kind of problem locally (random keys made the same way as the server) to check correctness and speed. The left column is "did the answer match the original `p` and `q`", and the right is the time in seconds.

```
$ python solve.py test
True 0.010584115982055664
True 0.09166216850280762
True 0.011647939682006836
True 0.010307073593139648
True 0.01115107536315918
```

All 5 were correct, and even the longest took under 0.1 seconds. Plain Python is fast enough, so I connected to the real server.

```
$ python solve.py remote
solved True 0.026666879653930664
b'q = Well done here is your flag: shellmates{4f02cb4cdb34fdd82694cc260a153fcc}\n'
```

It passed on the first connection. I looked at the response as raw bytes (`repr`) to confirm there were no extra characters around the flag.

## Pitfalls

- The offset in `DP[i] >> 3`. To check bit j of `w[i]`, you need bit j+3 of `DP`. If you miscount here, you compare while treating undecided bits as 0, and throw away even the correct candidate. I wrote it with the rule "once you know up to bit j, you may check only the low j−2 bits".
- Do not check only the low 32 bits at the end of a word. Because of `<< 8`, `w[i]` does not fit in 32 bits. Comparing the whole value, including the overflow, makes pruning much stronger.
- I considered rewriting it in C, but timing it locally first showed that was unnecessary. For challenges with a time limit, it is faster to build the same setup locally and measure before connecting to the real server.

## Takeaways

- Even if secret values are mixed into one with XOR and addition, if the original values are linked by "equations you can check with only the low bits" (`p*q = n`, `e*dp = 1 + kp*(p-1)`, and so on), you can recover them one bit at a time from the bottom.
- When `e` is small, you can brute-force `kp` and `kq`. In addition, `(kp-1)(kq-1) ≡ kp*kq*n (mod e)` fixes one from the other.
- In a pruning search, writing out a table of "when, and how many bits, can be checked" makes it harder to get offsets and carries wrong.
