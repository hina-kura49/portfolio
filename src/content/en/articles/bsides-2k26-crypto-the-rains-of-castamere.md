---
title: "Lattice on partial bits | BSides Algiers 2k26 Rains of Castamere writeup"
summary: "A challenge that gives only the middle 59 bits of a linear expression, five times. The modulus is 2^127 − 1, so I rotate the bits to make the unknowns one block, take differences to remove b, and enumerate close points in an 8-dimensional lattice to recover the secret."
comment: "Because the modulus is 2^127 − 1, you can rotate the bits and fold everything into one unknown. Noticing that form took the longest."
---

A writeup of "The Rains of Castamere", a crypto challenge from BSides Algiers 2k26 CTF. It is a hidden number problem: recover a secret with a lattice from five equations where only the middle bits are known.

> The server hints a little bit too much but it is okay right?

- Author: krypt00
- Connection: `nc crypto-the-rains-of-castamere.challenges.bsides.shellmates.club 11102`
- Files: `server.py` (plus `Dockerfile`, `docker-compose.yml`, and a fake `flag.txt`)
- Tags: crypto, hidden number problem, lattice, LLL, CVP
- Flag: `shellmates{dcd4eac106f7ec1c93aebae019fe8068}`

## First look

```python
mod = 2**127 - 1
D = [43, 52, 61, 70]
min = 31
max = 37
mask = (1 << (127 - min - max)) - 1      # 59 bits
MAX_HINTS = 5

M = [[0] * i + [1] + [secrets.randbelow(6) + 1 for _ in range(3 - i)] for i in range(4)]
W = [secrets.randbelow(2**d) for d in D]                      # secret. 43, 52, 61, 70 bits
T = [sum(M[i][j] * W[j] for j in range(4)) for i in range(4)]
b = secrets.randbelow(mod)                                    # fixed for the connection, never revealed
secret = sum(W[i] << sum(D[:i]) for i in range(4))
key = sha256(long_to_bytes(secret)).digest()
ciphertext = AES.new(key, AES.MODE_ECB).encrypt(pad(flag, 16))
```

```python
    elif choice == "2":
        if hints_used >= MAX_HINTS: ...                       # up to 5 hints
        a = [secrets.randbelow(mod - 1) + 1 for _ in range(4)]
        val = (sum(coeff * t for coeff, t in zip(a, T)) + b) % mod
        hint = (val >> min) & mask                            # only the middle 59 bits
        print(f"a = {a}")
        print(f"hint = {hint}")
```

- The modulus is `p = 2^127 - 1`. `M` is upper triangular with 1 on the diagonal and 1–6 above it. Menu option 1 gives `M` and the ciphertext.
- The hint is the **middle 59 bits** of `val = Σ a_i·T_i + b mod p`. The top 37 bits and the bottom 31 bits are hidden. `a` is random each time and is made public.
- If we know `W`, we can build the key and decrypt the ciphertext.
- There was no hole in how the "up to 5" limit is counted or how input is handled. We have to solve it with 5 hints.

## First thoughts

"Several linear equations where only some bits of the value are known" is a hidden number problem (HNP: recovering a secret from partial bits). The standard way to solve it is with a lattice (a set of points made from integer combinations).

The question is whether 5 hints are enough. A naive count says they are not.

- Unknown: `W` (43+52+61+70 = **226 bits**) + `b` (127 bits) = 353 bits
- Known: 5 × 59 = 295 bits

But we only want `W`. We don't need `b`. If we count again after removing `b`, it is just barely enough (step 3 below). This was the key to the challenge.

## Solution

### 1. Turn the hidden top and bottom into one block

We can write `val = hi·2^90 + hint·2^31 + lo` (`hi` is 37 bits, `lo` is 31 bits). The unknown part is split into two places, top and bottom, which is awkward.

The modulus is `2^127 - 1`, so `2^127 ≡ 1`. In other words, **multiplying by a power of 2 is a 127-bit rotation**. Multiplying by `2^37`:

```
val·2^37 ≡ hi·2^127 + hint·2^68 + lo·2^37
         ≡ hint·2^68 + (lo·2^37 + hi)      (mod p)
```

The `hi` that overflows at the top wraps around to the very bottom. Let `E = lo·2^37 + hi`. Then `0 ≤ E < 2^68`, and the unknown is now **one block in the low 68 bits**.

### 2. Rewrite in terms of `W` and remove `b`

Since `T = M·W`, we have `Σ_i a_i·T_i = Σ_j c_j·W_j` (`c_j = Σ_i a_i·M[i][j] mod p`). `W` is smaller than `T` and its size is clearly known, so we make `W` the unknown.

The equation for the k-th hint is

```
2^37·(c_k·W + b) ≡ hint_k·2^68 + E_k   (mod p)
```

Subtracting the 0th equation from the equations for k = 1–4 removes `b`.

```
A_k·W ≡ H_k + d_k   (mod p)
  A_k = 2^37·(c_k − c_0) mod p     (computable from public values)
  H_k = (hint_k − hint_0)·2^68     (known)
  d_k = E_k − E_0,  |d_k| < 2^68   (unknown but small)
```

### 3. Count the bits again

- There are 4 equations. Each is mod p (127 bits), so the constraints are worth 4 × 127 = **508 bits**.
- The unknowns are the 226 bits of `W` and `d_1..d_4` (69 bits each, signed), 276 bits. Together that is **502 bits**.

508 > 502, so we can expect a unique `W` that satisfies the conditions. The margin is only about 6 bits (meaning the chance that a false solution happens to slip in is about 2^-6). The count of 5 hints is chosen to be just enough.

Note that `b` itself is not uniquely determined (there is freedom left in the choice of `E_0`). The first count, "353 vs 295, not enough", was wrong because it also counted this freedom in `b`.

### 4. Build the lattice

`W_j` is in the range 0 to 2^D_j, so subtract the center `cen_j = 2^(D_j−1)` and let `w_j = W_j − cen_j` (`|w_j| ≤ 2^(D_j−1)`). Centering on 0 makes the vector shorter for the same range (one bit gained for each).

Build an 8-dimensional lattice from the following 8 rows. The first 4 columns are the equation errors `d`, and the last 4 columns are `w`.

```
( p  0  0  0 | 0    0    0    0   )
( 0  p  0  0 | 0    0    0    0   )
( 0  0  p  0 | 0    0    0    0   )
( 0  0  0  p | 0    0    0    0   )
( A_10 A_20 A_30 A_40 | s_0  0    0    0   )
( A_11 A_21 A_31 A_41 | 0    s_1  0    0   )
( A_12 A_22 A_32 A_42 | 0    0    s_2  0   )
( A_13 A_23 A_33 A_43 | 0    0    0    s_3 )
```

`s_j = 2^(69 − D_j)` is the column weight. The bit widths of `w_j` vary (43–70), so we scale them so that every `s_j·w_j` is around 2^68. Without this, the lattice reduction would care mostly about the small `w_0`. (With `D_3 = 70`, `s_3 = 1/2`, so in practice I multiplied everything by 4 to make it integer.)

The target point is

```
t = ( H_k − Σ_j A_kj·cen_j mod p  (k=1..4) | 0 0 0 0 )
```

Take the lattice point `v` made by adding the bottom 4 rows times `w_j`, then adjusting mod p with the p rows. Then

```
v − t = ( d_1, d_2, d_3, d_4 | s_0·w_0, …, s_3·w_3 )
```

and every component is at most 2^68. In other words, **the lattice point for the correct `w` is right next to `t`**. It becomes the problem of finding the lattice point closest to `t` (CVP).

### 5. Collect all close points and filter with a box

- First, run LLL (an algorithm that makes the lattice basis short and close to orthogonal).
- The margin is only 6 bits, so "LLL, then round, done" can miss. Instead, I enumerated **all** lattice points within radius `√8.5 × 2^68` of `t` (it is 8 dimensions, so this is instant).
- Of the points found, keep only those that satisfy `|d_k| < 2^68` and `0 ≤ W_j < 2^D_j` (the box condition).

The lattice volume is `p^4 × Π s_j ≈ 2^558`, and the box volume is `(2^69)^8 = 2^552`. On average 2^-6 lattice points fall in the box, so besides the correct one, almost nothing gets in (the same 6 bits as the count in step 3).

### 6. Decrypt

From the remaining `W`, compute `secret` → `sha256` → decrypt with AES-ECB, and check that it starts with `shellmates{`.

## Key parts of the script

`solve.py`. LLL uses `fmpz_mat.lll()` from `python-flint`, and I wrote the enumeration myself.

```python
c = [[sum(a[i]*M[i][j] for i in range(4)) % p for j in range(4)] for a, _ in hints]
A = [[R*(c[k][j]-c[0][j]) % p for j in range(4)] for k in range(1, 5)]      # R = 2**37
H = [(hints[k][1]-hints[0][1]) << 68 for k in range(1, 5)]
cen = [1 << (d-1) for d in D]
sc = [1 << (71-d) for d in D]                                               # weights with everything multiplied by 4
rows = []
for k in range(4):
    r = [0]*8; r[k] = 4*p; rows.append(r)
for j in range(4):
    r = [4*A[k][j] for k in range(4)] + [0]*4; r[4+j] = sc[j]; rows.append(r)
B = fmpz_mat(rows).lll()
t = [4*((H[k]-sum(A[k][j]*cen[j] for j in range(4))) % p) for k in range(4)] + [0]*4
```

The enumeration is the usual approach. It uses the coefficients from Gram–Schmidt orthogonalization (the basis made orthogonal one vector at a time) and, starting from the last coordinate, tries only the integers that still fit in the radius.

```python
def rec(i, rem):
    if i < 0:
        sols.append(x[:]); return
    ctr = ftau[i] - sum(x[j]*fmu[j][i] for j in range(i+1, n))
    if rem < 0: return
    w = math.sqrt(rem/fnb[i])
    for xi in range(math.ceil(ctr-w), math.floor(ctr+w)+1):
        x[i] = xi
        rec(i-1, rem-(xi-ctr)**2*fnb[i])
```

## Output

First, I tested it locally on 20 random instances of the same form. From left: "points within the radius, points left in the box, whether the correct answer is included". In all 20 runs, only the correct answer remained.

```
$ python solve.py test
…
2 1 True
3 1 True
2 1 True
2 1 True
3 1 True
ok 20
```

The real run (connect once, get the parameters and 5 hints):

```
M [[1, 5, 2, 5], [0, 1, 3, 4], [0, 0, 1, 1], [0, 0, 0, 1]]
ct ce0fca85e588edf47bae61b6e24d59eb81ffeab9c64599eda9bbf0884691b225b2f5e6db73358aa5b1c359cef15c9dc1
enum 4 cands 1
[8127469654436, 482890712310194, 10728475832282983, 615882014671691240479] b'shellmates{dcd4eac106f7ec1c93aebae019fe8068}\x04\x04\x04\x04'
```

There were 4 points within the radius, and 1 left in the box. The four `\x04` at the end of the plaintext are correct padding (PKCS#7).

## Where I got stuck

- **The weight became a fraction.** `s_j = 2^(69 − D_j)` is 1/2 for `D_3 = 70`, and the code crashed on a negative shift count. I multiplied the whole lattice and target by 4 to make them integer.
- **Floating-point precision loss.** The target `t` is around 2^127 and the basis after LLL is around 2^70, so the coefficients of `t` in that basis are around 2^57. Holding them as floats (53 bits) lost the fractional part, the enumeration center shifted, and nothing was found (I noticed because the remaining radius went negative). I fixed it by first rounding exactly with fractions and subtracting the nearby lattice point from `t` (Babai rounding), so the coefficients became small, and then enumerating with floats. Subtracting a lattice point does not change the set of `v − t`, so the answer is not affected.
- I could not build `fpylll` locally. It is only 8 dimensions, so it was faster to hand just LLL to `python-flint` and write the rest myself.

## Takeaways

- If the modulus is `2^k − 1` (a Mersenne number), multiplying by a power of 2 is a bit rotation. "Top and bottom hidden, only the middle known" can be rotated into "only the bottom hidden".
- Count "unknown bits vs known bits" using **only what you want**. Remove unknowns you don't need (here, `b`) by taking differences before counting. Even if the count before removal says "not enough", don't give up.
- For a lattice with only a few bits of margin, don't trust the LLL result as is. Enumerate all close points and filter by the conditions. In low dimensions this is instant.
- If the unknowns have very different sizes, subtract the center to bring them around 0, and balance their sizes with column weights.
