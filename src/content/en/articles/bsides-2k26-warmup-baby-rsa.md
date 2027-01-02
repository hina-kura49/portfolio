---
title: "Fermat on close primes | BSides Algiers 2k26 Baby RSA writeup"
summary: "An RSA challenge where the two primes are very close. I rewrote n as a difference of squares with Fermat's method, split it into p and q, built the private key, and decrypted."
comment: "If the primes are too close, Fermat's method splits them instantly. The clearest way to see why choosing RSA primes matters."
---

A writeup of "Baby RSA", a warmup challenge from BSides Algiers 2k26 CTF. RSA with two primes that are too close can be split quickly with Fermat's method.

> Let's warm up for crypto

- Files: `dist.zip` (`chall.py`, `output.txt`)
- Flag: `shellmates{4a530388554fdd65e793139981cdd4fb}`

## First look

The key generation part of `chall.py`.

```python
e = 65537

while True:
    p = getPrime(512)
    q = p + 2 * randbelow(2**20)   # start searching for q right next to p
    while not isPrime(q):
        q += 2

    n = p * q
    phi = (p - 1) * (q - 1)
    if p != q and GCD(e, phi) == 1:
        break

c = pow(m, e, n)
```

`output.txt` holds three values: `n`, `e`, and `c`. `m` is the flag as an integer.

## The hole

- RSA relies on the fact that `n` cannot be split into its two primes `p` and `q`.
- But `q` is "`p` plus a number below 2^21, then moved up to the next prime". Both are 512-bit primes, yet their difference is very small.
- When two primes are close, **Fermat's method** (rewriting `n` as a difference of squares to split it) splits them quickly.

## Solution

1. With `a = (p+q)/2` and `b = (q-p)/2`, `n = p·q` can be written as `n = a² − b²`.
2. Since `p` and `q` are close, `a` is just above `√n`. Start `a` at `⌈√n⌉` and increase it by 1 until `a² − n` is a perfect square (the square of some integer).
3. Once found, `b = √(a² − n)`. Then `p = a − b` and `q = a + b`.
4. Compute `φ = (p−1)(q−1)` and `d = e⁻¹ mod φ`.
5. Compute `m = c^d mod n` and turn it back into bytes to get the flag.

## Script highlights and output

The script uses only the standard library. After copying the values from `output.txt`, the computation is as follows.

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

Output:

```
$ python3 -I solve.py
b'shellmates{4a530388554fdd65e793139981cdd4fb}'
```

The difference between the primes was `q - p = 544170` (20 bits). The `p*q == n` check also passes.

## Pitfalls and lessons

- No real pitfalls. Once you see how `q` is made, the approach is clear.
- Computing `√n` in floating point (`math.sqrt`) lacks precision and breaks. Use `math.isqrt`, which stays in integers.
- Lesson: The two RSA primes need more than just size. If they are not far apart, Fermat's method splits them instantly.
