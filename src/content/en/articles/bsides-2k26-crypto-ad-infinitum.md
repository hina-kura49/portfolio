---
title: "Periodic continued fraction | BSides Algiers 2k26 Ad Infinitum writeup"
summary: "The value of a continued fraction that repeats the flag bytes forever is given as a quadratic irrational multiplied by a random k. I brute-forced k, re-expanded it into a continued fraction with integer-only math, and read the flag."
comment: "An infinite continued fraction sounds scary, but redo the math with integers only and it comes back cleanly. Not relying on floats was the important part."
---

A writeup of "Ad Infinitum", a crypto challenge from BSides Algiers 2k26 CTF. The link between periodic continued fractions and quadratic irrationals is the whole challenge.

> even a toddler can solve this

- Connection: none (fully local)
- Files: `chall.py`, `output.txt`
- Tags: crypto, continued fractions, quadratic irrationals
- Flag: `shellmates{n0th1ng_n3w_und3r_th3_sun}`

## First look

```python
p, P, q, Q = 1, 0, 0, 1
for b in FLAG:
    p, P, q, Q = b * p + P, p, b * q + Q, q

k = 2**19 + randbelow(2**19)
print(f"k*x = ({k * (p - Q)} + sqrt({k * k * ((p - Q) ** 2 + 4 * P * q)})) / {2 * q}")
```

`output.txt` is a single line.

```
k*x = (22993305...3022890 + sqrt(52883918...1149300)) / 70601167...3994406
```

## Analysis

The loop shape `p, P = b*p + P, p` is the familiar recurrence that builds the convergents of a **continued fraction** (a fraction of the form `b0 + 1/(b1 + 1/(b2 + …))`). It uses each flag byte as a coefficient `b0, b1, …, b(n-1)`.

Together with the title "Ad Infinitum" (forever), `x` reads as the value of a continued fraction that **repeats the flag bytes forever**.

```
x = [b0; b1, …, b(n-1), b0, b1, …]
```

Using the recurrence result `p, P, q, Q` for one period, `x` appears again after one period, so

```
x = (p·x + P) / (q·x + Q)
⇔ q·x² + (Q − p)·x − P = 0
⇔ x = ((p − Q) + sqrt((p − Q)² + 4·P·q)) / (2q)
```

The output formula is exactly this multiplied by `k`. That is,

- the first number in the output is `A = k·(p − Q)`
- the second is `B = k²·((p − Q)² + 4Pq)`
- the third is `C = 2q`

and `x = (A/k + sqrt(B/k²)) / C`. Once you know `k`, you just re-expand `x` into a continued fraction and the flag bytes come out in order.

## Solution

### 1. Brute-force `k`

`k` has only about 520,000 options, from 2^19 to 2^20. Also, `A` must be divisible by `k` and `B` by `k²`, so most candidates drop out immediately.

### 2. Expand the quadratic irrational into a continued fraction

A number of the form `(P + sqrt(D)) / Q` (a quadratic irrational) can be expanded exactly into a continued fraction using only integers, without decimals.

```
a  = floor((P + floor(sqrt(D))) / Q)   ← next coefficient
P' = a·Q − P
Q' = (D − P'²) / Q
```

Repeat this. Start with `P = p − Q`, `D = (p − Q)² + 4Pq`, `Q = 2q`. The algorithm assumes `Q` divides `D − P²`. Here `D − P² = 4Pq` is divisible by `2q`, so the condition holds.

### 3. Look for readable characters

If a coefficient falls outside the printable range (32 to 126), discard that `k`. Stop when `}` (125) appears. Print results that start with `shell`.

## Script and output

`solve.py`:

```python
import sys, re
from math import isqrt
s = open(sys.argv[1]).read()
A, B, C = map(int, re.findall(r'\d+', s)[:3])
for k in range(2**19, 2**20):
    if A % k or B % (k*k): continue          # discard k that does not divide
    a = A // k; D = B // (k*k); c = C
    if (D - a*a) % c: continue
    r = isqrt(D); P, Q = a, c; out = []
    for _ in range(80):
        if Q == 0: break
        t = (P + r) // Q                      # next coefficient = next flag byte
        if not 32 <= t < 127: break
        out.append(t); P = t*Q - P; Q = (D - P*P) // Q
        if out[-1] == 125: break              # stop at '}'
    f = bytes(out)
    if f.startswith(b'shell'): print(k, f)
```

```
$ python3 solve.py output.txt
566390 b'shellmates{n0th1ng_n3w_und3r_th3_sun}'
```

Only `k = 566390` gave a readable string.

## Pitfalls and takeaways

- When you see the shape `p, P = b*p + P, p`, suspect a continued fraction. In matrix form, it is the same as multiplying `[[b, 1], [1, 0]]` in sequence.
- The correspondence "periodic continued fraction ⇔ quadratic irrational (of the form `(a + sqrt(D)) / c`)" (Lagrange's theorem) is the challenge itself. The flag's "nothing new under the sun" probably refers to this classic fact.
- If you compute `x` in floating point, precision runs out before you get 37 characters of coefficients. The key is an expansion algorithm that uses only integers.
- Even though `k` is meant to hide the value, its range is only 2^19, and the divisibility checks alone narrow the candidates to almost one.
