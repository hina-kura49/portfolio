---
title: "Bivariate Coppersmith on RSA | BSides Algiers 2k26 Zucker writeup"
summary: "An e = 3 RSA challenge: the same flag, padded with different random bytes, encrypted under two different moduli. I merge them into one equation with CRT and solve it with bivariate Coppersmith, adding the difference of the random pads as an unknown."
comment: "With e = 3, the same flag is encrypted twice under different moduli. The key was adding the difference in the randomness as an unknown and turning it into two-variable Coppersmith."
---

A writeup for "Zucker", a crypto challenge from BSides Algiers 2k26 CTF. I merge two ciphertexts under different moduli into one equation with CRT, then solve it with bivariate Coppersmith.

> Aegroto dum anima est, spes est

- Files: `chall.py` and `output.txt`
- Flag: `shellmates{h1dd3n_h4rm0ny_b34ts_th3_0bv10us}`

## The challenge

```python
FLAG = os.environ.get("FLAG", "shellmates{dummy_flag_dummy_flag_dummy_flag}").encode()
assert 44 <= len(FLAG) <= 46

def cup():
    while True:
        p, q = getPrime(512), getPrime(512)
        if (p - 1) % 3 and (q - 1) % 3:
            return p * q

m = bytes_to_long(FLAG)
for _ in range(2):
    n = cup()
    print(f"{n = }\nc = {pow((m << 64) | bytes_to_long(os.urandom(8)), 3, n)}")
```

RSA with e = 3. The same flag `m` gets a different 8-byte random value `r` appended at the bottom each time, and is encrypted under different moduli `n1` and `n2`. Two outputs are given.

```plain
c1 = ((m << 64) + r1)^3  mod n1
c2 = ((m << 64) + r2)^3  mod n2
```

## Standard attacks do not work as-is

- **Håstad's broadcast attack**: with e = 3 you need three ciphertexts of the same plaintext. We only have two, and the random pad means the plaintexts are not the same.
- **Franklin-Reiter / Coppersmith's short pad attack**: these need the same modulus. Here the moduli differ.
- **Coppersmith on a single ciphertext**: we know the plaintext prefix `shellmates{` (11 bytes). The unknown part is "contents + `}` + r", which is 328 bits for a 44-byte flag and 344 bits for a 46-byte flag. Univariate Coppersmith reaches only up to n^(1/3) ≈ 341 bits, so it is borderline or out of reach.

We need to combine the two.

## Solution

### 1. Merge into one equation with CRT

Let N = n1·n2 (about 2048 bits), and build

- a1: a number that is 1 mod n1 and 0 mod n2
- a2: a number that is 1 mod n2 and 0 mod n1

(`a2 = n1 · (inverse of n1 mod n2)`). Then C = a1·c1 + a2·c2 mod N.

### 2. Use two unknowns

Let

- u = (m << 64) + r1 … the first plaintext
- d = r2 − r1 … the difference of the two random pads (|d| < 2^64)

Then the second plaintext is u + d. Merging with CRT gives

```plain
a1·u³ + a2·(u + d)³ ≡ C   (mod N)
```

Since a1 + a2 ≡ 1 (mod N), this simplifies to

```plain
G(u, d) = u³ + a2·(3u²d + 3ud² + d³) − C ≡ 0   (mod N)
```

Next, set u = K + x. K is the known part with `shellmates{` in the high bits, and x is the unknown low part (X = 2^328 to 2^344).

There are two unknowns: x (up to 344 bits) and d (64 bits). The modulus is 2048 bits. For a bivariate polynomial of total degree 3, the Coppersmith rule of thumb is X·Y < N^(1/3) ≈ 2^682, and X·Y ≈ 2^408 is well below that.

### 3. Bivariate Coppersmith

The method: build many polynomials that vanish mod N^m, put their coefficients in a lattice, reduce it with LLL, and get polynomials that vanish **over the integers**.

- m = 2, using all monomials x^a·d^b with total degree ≤ 8 (a + b ≤ 8) → **45 dimensions**
- The row for monomial (a, b), with k = min(2, ⌊a/3⌋):

```plain
x^(a − 3k) · d^b · G^k · N^(2 − k)
```

  Every row is a multiple of N² when evaluated at the correct (x, d). The x³ coefficient of G is 1, so the matrix is triangular.

- The columns are weighted by x → x·X and d → d·Y.

Estimate: the log of the determinant is about 178,104 bits, and the bound (2·2048·45) is 184,320 bits, so there is room even for 46 bytes. With m = 2 and total degree 6 (28 dimensions), it is not enough for 46 bytes.

LLL with fpylll takes about 12 seconds. The norm of the first reduced row is about 2^3906, which is smaller than N² ≈ 2^4092 → it is a polynomial that vanishes over the integers.

### 4. Extract the roots

The first two reduced polynomials h1 and h2 both vanish at the correct (x, d).

1. Eliminate x with `polresultant(h1, h2, x)` to get a polynomial in d only (pari-gp)
2. Its integer root → d = 7369031705791078015
3. Substitute d into h1 and find the integer root in x

### 5. Verification and length

With u1 = K + x and u2 = u1 + d, check that both

```plain
pow(u1, 3, n1) == c1  and  pow(u2, 3, n2) == c2
```

hold. Converting `u1 >> 64` back to bytes gives the flag.

I tried all lengths 44, 45, and 46. Only 44 produced a root.

## Result

When verification passes, the script prints `VERIFIED`, the two random values, and then the flag.

- r1 = `0x7dce35cea58610aa`, r2 = `0xe4124519cfcaaf29`
- Flag: `shellmates{h1dd3n_h4rm0ny_b34ts_th3_0bv10us}` (44 bytes)

(I did not save the raw output of the run.)

## Tools

I did not have sage on my machine (Mac), so I installed three packages with apt in an `ubuntu:24.04` container.

```plain
apt-get install -y python3-fpylll python3-sympy pari-gp
```

- fpylll: LLL
- pari-gp: resultants and integer roots (`polresultant`, `nfroots`)
- sympy: prime generation for my own test instance (46 bytes)

I wrote the lattice construction myself, representing polynomials as a dictionary of "(degree in x, degree in d) → coefficient".

## Pitfalls

At first, I reduced the coefficients of the k = 0 rows (`x^a · d^b · N²`) mod N², which turned them into 0. The rows vanished, LLL finished instantly, and all the resultants were 0. **Rows that are just multiplied by N^m must go in as-is, without reduction.**

## Takeaways

- Even with different moduli, CRT turns them into "one equation over a large modulus." Adding the pad difference d as an unknown lets you solve it as a mix of Håstad and short pad.
- A known prefix (the flag format) helps shrink the unknowns.
- Estimating first "is the product of the unknown bounds smaller than some root of the modulus?" tells you roughly how big the lattice must be. Before the real run, check that your settings work on a self-made instance of the same shape. Then, if it fails, you can tell whether the settings are too small or the approach is wrong.
