---
title: "Approximate common divisor with LLL | BSides Algiers 2k26 Camel writeup"
summary: "The flag integer a is multiplied by a 256-bit prime, a 128-bit prime is added, and 15 such values are given. I treated it as an approximate common divisor problem, built a 7-dimensional lattice, and recovered a with my own LLL."
comment: "Once you see it's approximate GCD, all that's left is building the lattice. I wrote LLL myself because I wanted to see how it works by hand."
---

A writeup of "Camel", a crypto challenge from BSides Algiers 2k26 CTF. It solves an "approximate common divisor", a common number with small errors added, using lattice reduction (LLL).

> s3iba lkhobza ah

- Files: `chall.py`, `output.txt`
- Flag: `shellmates{b4by_LLL_3ich_ya_galil}`

## The challenge

```python
from Crypto.Util.number import bytes_to_long,getPrime
flag = b"shellmates{REDACTED}"
a = bytes_to_long(flag)
for _ in range(15):
	b = getPrime(256)
	c = getPrime(128)
	print(a*b+c)
```

The flag as an integer, `a`, is multiplied by a different 256-bit prime `b` each time, and a 128-bit prime `c` is added. 15 such values are printed.

## Analysis

Without `c`, taking the GCD of the 15 values would give `a`. A small `c` is added, so they do not divide evenly. This type of problem is called an "approximate common divisor", and it can be solved with lattice reduction (LLL).

Rough sizes:

- The outputs N_i are 526 to 527 bits → `a` is about 270 bits (the flag is around 34 bytes)
- `b` is 256 bits, `c` is 128 bits

## Solution

### 1. Eliminate `a`

Since N_i = a·b_i + c_i,

```
b_0·N_i − b_i·N_0 = b_0·c_i − b_i·c_0
```

The `a` term cancels. The right side is about 256 + 128 = 384 bits, much smaller than N (526 bits). If you search for "an integer combination of N_0, N_1, … that produces an unusually small value", you find `b_0`.

### 2. Build the lattice

Use t additional outputs (t+1 dimensions).

```
row 0:  ( 2^128,  N_1,   N_2,  …,  N_t )
row 1:  (   0,   −N_0,    0,   …,   0  )
row 2:  (   0,     0,   −N_0,  …,   0  )
 ⋮
row t:  (   0,     0,     0,   …, −N_0 )
```

Multiply row 0 by b_0 and row i by b_i, then add:

```
( b_0·2^128,  b_0·N_1 − b_1·N_0,  …,  b_0·N_t − b_t·N_0 )
= ( b_0·2^128,  b_0·c_1 − b_1·c_0,  …,  b_0·c_t − b_t·c_0 )
```

Every component is about 2^384, so this is a short vector. The leading weight `2^128` scales `b_0` (256 bits) to the same size as the other components.

### 3. Choose the dimension

LLL can find vectors that are much shorter than the lattice's "typical shortness". A rough guide is the (t+1)-th root of the volume, about 2^((128 + 526·t)/(t+1)).

- t = 6 (7 dimensions): about 2^469 → much larger than 2^384, so it is found

You do not need all 15. A smaller dimension is faster.

### 4. LLL

I had no math library, so I wrote textbook LLL with Python's `fractions.Fraction` (exact fractions) (δ = 3/4). 7 dimensions at 526 bits took about 3.4 seconds.

```python
def lll(B, delta=F(3,4)):
    n = len(B)
    dot = lambda u, v: sum(x*y for x, y in zip(u, v))
    def gs():                          # Gram-Schmidt coefficients and norms
        Bs = []; mu = [[F(0)]*n for _ in range(n)]; nr = []
        for i in range(n):
            v = [F(x) for x in B[i]]
            for j in range(i):
                mu[i][j] = dot(B[i], Bs[j]) / nr[j]
                v = [a - mu[i][j]*b for a, b in zip(v, Bs[j])]
            Bs.append(v); nr.append(dot(v, v))
        return mu, nr
    mu, nr = gs(); k = 1
    while k < n:
        for j in range(k-1, -1, -1):   # size reduction
            q = round(mu[k][j])
            if q:
                B[k] = [a - q*b for a, b in zip(B[k], B[j])]
                for l in range(j): mu[k][l] -= q*mu[j][l]
                mu[k][j] -= q
        if nr[k] >= (delta - mu[k][k-1]**2) * nr[k-1]: k += 1     # Lovász condition
        else:
            B[k], B[k-1] = B[k-1], B[k]; mu, nr = gs(); k = max(k-1, 1)
    return B
```

### 5. Recover `a`

From a reduced row whose first component is divisible by `2^128`, `b_0 = |first| >> 128`.

`a = N_0 // b_0` (since `c_0 < b_0`, floor division gives exactly `a`).

### 6. Check

For all 15 values, I confirmed that `N_i mod a` is at most 128 bits and `N_i // a` is exactly 256 bits.

## Result

```
$ python3 solve.py output.txt 6
b0 bits 256
b'shellmates{b4by_LLL_3ich_ya_galil}'
```

## Takeaways

- "Common number × random + small error" is an approximate common divisor. If the error is small, a lattice solves it.
- The lattice weight (`2^128` here) is there to "make the components of the target vector the same size".
- In small dimensions, you can write LLL without any tools.
