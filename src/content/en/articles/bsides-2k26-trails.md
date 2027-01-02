---
title: "Rebuilding RSA primes from traces | BSides Algiers 2k26 Trails writeup"
summary: "An RSA challenge that says x, y and z are gone, so p and q cannot be recovered. A record of solving x, y and z back from the leftover trace formulas, rebuilding the primes, and decrypting."
comment: "Tell me it can't be recovered because it was thrown away, and I want to recover it. If the expressions are still in the trace, it was never thrown away."
---

A writeup of "Trails", a crypto challenge from BSides Algiers 2k26 CTF. The values that were supposed to be deleted can all be recovered from the formulas left in the output.

x, y and z are gone, there is no way to find p and q now

- Files: `chall.py`, `output.txt`
- Flag: `shellmates{f3272c9f33b998f0c8b270486ef2cd46}`

## The challenge

```python
g = 340282366920938463463374607431768211841        # 2^128 + 385 (prime)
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

The RSA primes `p` and `q` are derived from the 78–80 bit secrets `x, y, z`. `x, y, z` are thrown away, and only the three values `t` are output. If we can recover `x, y, z`, we can rebuild `p` and `q` with the same steps.

## First look

The three formulas in `t` have a familiar shape. For the matrix

```plain
    | x  y  z |
A = | z  x  y |
    | y  z  x |
```

(a circulant matrix, which can be written as x + y·s + z·s² using an s with s³ = 1), they are:

- The sum of A's diagonal (the trace) = 3x
- The trace of A² = 3x² + 6yz
- The trace of A³ = 3x³ + 18xyz + 3y³ + 3z³

The title "Trails" refers to trace. But you don't need this view to solve it. Just solve the three formulas in order.

## Solution

### 1. x

Since `x < 2^80`, we have `3x < g` (g is 128 bits). Taking mod does not change it.

```plain
x = t[0] / 3 = 524591540917760430932741   (79 bits)
```

### 2. y·z and y³+z³ (mod g)

Now that we know x:

```plain
P  = y·z     ≡ (t[1] − 3x²) / 6           (mod g)
S3 = y³ + z³ ≡ (t[2] − 3x³ − 18x·P) / 3   (mod g)
```

Division is the inverse mod g (`pow(6, -1, g)`). `y·z` is really about 160 bits, so here we only learn its value mod g.

### 3. s = y + z

Since `y³ + z³ = (y+z)³ − 3yz(y+z)`:

```plain
s³ − 3P·s − S3 ≡ 0   (mod g)
```

This is a cubic equation mod g. `s = y + z < 2^81` is small, so the root with 81 bits or fewer is the real one.

### 4. y and z

y and z are the two roots of `T² − s·T + P ≡ 0 (mod g)`. Both y and z are smaller than g, so the roots mod g are the real values.

```plain
y, z = 409484352007007919111006, 312352291219557374591306
```

### 5. Finding roots of an equation mod p

I didn't have sage, so I wrote it myself. The roots of a polynomial f over a finite field can be found in two steps.

1. **Pull out only the linear factors.** `X^g − X` is "a polynomial whose roots are every number mod g", so `gcd(f, X^g − X)` is the product of f's linear factors. Compute `X^g` modulo f using repeated squaring.
2. **Split.** Pick a random a and take `gcd(h, (X + a)^((g−1)/2) − 1)`. With about a 50% chance, this splits the roots into two groups. Repeat until each part is degree 1.

Polynomial multiplication, division, and gcd on lists of coefficients take about 60 lines.

### 6. Rebuild p and q

```python
seed = int.from_bytes(sha256(f"p_{x}_{y}_{z}".encode()).digest(), "big")
p = nextprime(random.Random(seed).getrandbits(512))
```

- `random.Random(seed).getrandbits(512)` is Python's standard random generator, so the same seed gives the same value.
- Instead of `sympy.nextprime`, I wrote my own Miller-Rabin primality test and searched by adding 1 each time.
- We don't know which of y and z is which, so try both orders and take the one where `n % p == 0`.

The rest is ordinary RSA decryption.

## Output

```plain
x = 524591540917760430932741 79
y,z = 409484352007007919111006 312352291219557374591306
b'shellmates{f3272c9f33b998f0c8b270486ef2cd46}'
```

## Takeaways

- When the unknowns are small (80 bits) but the modulus is large (128 bits), taking mod loses almost no information. The first formula works as is, and for the rest, "root mod g = real value".
- Given three symmetric expressions (corresponding to the sum, product, and sum of cubes), rewrite them as elementary symmetric polynomials and solve the equation. This is a standard approach.
- Roots of a polynomial over a finite field can be found with `gcd(f, X^p − X)` and random splitting. It is small enough to write even without tools.
