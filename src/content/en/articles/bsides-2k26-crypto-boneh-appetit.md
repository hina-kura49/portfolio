---
title: "HNP on leaked top bits | BSides Algiers 2k26 Boneh Appetit writeup"
summary: "A big number divided by N comes back as a decimal 32 times. I collected the top 53 bits leaked by the floats, recovered f(flag) with a lattice as a hidden number problem (HNP), and found the flag with Coppersmith's method."
comment: "Top bits leaking out of a float is already fun. And when HNP and Coppersmith click together like this, it feels great."
---

A writeup of "Boneh Appetit", a crypto challenge from BSides Algiers 2k26 CTF. I collect the top bits leaked by a floating-point display and solve it in 2 stages: the hidden number problem and Coppersmith's method.

> well, that's on you

- Connection: `nc crypto-boneh-appetit.challenges.bsides.shellmates.club 11101`
- Files: `server.py` only
- Author: sp1n0z4
- Tags: crypto, hidden-number-problem, lattice, LLL, coppersmith
- Flag: `shellmates{3v3n_th3_w4lls_h4v3_34rs}`

## First look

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
    print(f"ticket = {lucky * pow(X, a, N) % N / N}")   # ← "/" between integers = float
```

- `N` is a 1024-bit RSA modulus (product of 2 primes). `g = 4`, `A = g^a mod N`, and `f` (the 4 coefficients of a cubic polynomial) are public.
- `lucky = f(flag) mod N`. The flag is 36 bytes or less, so as a number it is 288 bits or less.
- You can send `X` up to 32 times. What comes back is `lucky * X^a mod N` divided by `N`, as a **decimal**.
- `N`, `a`, and `f` are regenerated on every connection.

## The hole

1. `ticket` is printed as a Python float (double precision, 53 significant binary digits). So **only the top ~53 bits** of the 1024-bit `lucky * X^a mod N` leak each time.
2. You do not know `a`, but if you send `X = g^r mod N`, then `X^a = (g^a)^r = A^r mod N`, **a number you can compute**. You collect 32 "top bits of `lucky * t mod N` for a known `t`". This is the hidden number problem (HNP: recovering a secret from some bits of the secret multiplied by known numbers. Formulated by Boneh and Venkatesan. The title comes from this).
3. The collected information is 32 × ~53 bits ≈ 1700 bits, more than `lucky` (1024 bits). So `lucky` is uniquely determined.
4. Once you know `lucky`, a cubic congruence `f(x) ≡ lucky (mod N)` remains. Normally you cannot solve it without the prime factors of `N`, but if the root is smaller than `N^(1/3)` (about 2^341), Coppersmith's method finds it. The flag is 288 bits or less, so it qualifies.

## Solution

### 1. Collect 32 values

Pick a random `r` and send `X = 4^r mod N`. There is a `1 < X < N-1` check, so `r = 0` (`X = 1`) cannot be used. With a random `r`, you will practically never hit it.

```python
for i in range(32):
    r = randbelow(N); X = pow(4, r, N)
    assert 1 < X < N-1
    s.sendall(str(X).encode() + b"\n")
    ...
    tk.append(float(...)); rs.append(r)
```

Reconnecting changes both `N` and `a`, so I got all 32 in one connection and saved `N`, `A`, `f`, `r`, and `ticket` to a file. The returned values look like this:

```
0.15719270733810078
0.424503813970968
0.5510547000746849
```

### 2. Recover `lucky` with a lattice

Notation: `t_i = A^(r_i) mod N` (known), `u_i` = integer part of `ticket_i × N` (known).

Python prints a float as "the shortest string that reads back to the same float". So reading it with `float()` gives back exactly the value the server had. `Fraction(float)` turns it into an exact fraction, so multiplying by `N` adds no rounding.

```python
us = [int(Fraction(x) * N) for x in tickets]
```

Only about the top 53 bits leak, so for some integer `k_i`:

```
lucky * t_i - k_i * N - u_i = e_i      (|e_i| is about N / 2^53)
```

The unknowns are `lucky`, `k_i`, and `e_i`. We use the fact that `e_i` is "small".

With `K = 2^53`, build the following 34 × 34 matrix (rows are the lattice basis).

```
[ K·N                          0    0 ]   ← 32 rows (K·N on the diagonal)
[       K·N                    0    0 ]
[             ...              0    0 ]
[ K·t_1  K·t_2  ...  K·t_32    1    0 ]   ← t row
[ K·u_1  K·u_2  ...  K·u_32    0    N ]   ← u row
```

Take "the t row × `lucky`" + "the upper rows × `-k_i`" − "the u row", and you get

```
( K·e_1, K·e_2, ..., K·e_32,  lucky,  -N )
```

so this vector is in the lattice. Every component is about the size of `N` (`K·e_i` is `2^53 × N/2^53`).

On the other hand, the length of a "typical" short vector in this lattice is about the 34th root of the determinant, that is, `N × K^(32/34)` ≈ `N × 2^50`. The vector above is about 2^50 times shorter, so it is by far the shortest in the lattice. Running LLL (a procedure that reduces a lattice basis to short vectors) brings it out in the basis.

Multiplying by `K` makes the error components (originally about `N/2^53`) the same size as the `lucky` component (about `N`). Without that, a vector with a large `lucky` component is not considered "short".

After LLL, find the row whose last component is `±N`, and take the component before it (with the sign fixed) as `lucky`.

```python
L = fmpz_mat(M).lll()
for r in range(n+2):
    row = [int(L[r, c]) for c in range(n+2)]
    if abs(row[n+1]) == N:
        s = -1 if row[n+1] == N else 1
        cands.append((s*row[n]) % N)
```

Only one candidate came out. To be sure, I recomputed the 32 values `(lucky * t_i mod N) / N` with that `lucky` and confirmed that all differences from the printed values were under 2^-50.

### 3. Recover the flag with Coppersmith

Look for a small root of `f(x) - lucky ≡ 0 (mod N)`.

**Shrink the unknown part.** The flag starts with `shellmates{` and ends with `}`. Assuming a length of `L` bytes,

```
x = P + 256·y
P = "shellmates{" × 256^(L-11) + 0x7d     (known part)
y < 256^(L-12)                            (the inside; 192 bits if L = 36)
```

Rewrite it as a cubic in `y`, `q(y) = f(P + 256y) - lucky`, and multiply by the inverse of the leading coefficient to make it 1 (Coppersmith's method assumes a monic polynomial). The length `L` is unknown, so try from 36 downward.

**Building the lattice (Howgrave-Graham form).** If `y_0` is the true root, `q(y_0)` is a multiple of `N`. So

```
g_{i,j}(y) = N^(m-i) · y^j · q(y)^i
```

are all multiples of `N^m` at `y = y_0`. Any integer combination `h(y)` of them is too. If the coefficients of `h` are small enough that `|h(y_0)| < N^m`, then it is "a multiple of `N^m` with absolute value below `N^m`", so `h(y_0) = 0` holds **over the integers**. The congruence turns into a normal equation, and you only need to find integer roots.

Finding an `h` with small coefficients is LLL's job. With `X` (= `256^(L-12)`) as the root bound, build a matrix whose rows are the coefficients of `g_{i,j}(yX)` (multiplying by `X` aligns "small coefficients" with "small values for `|y| < X`").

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

With `m = 4` and `t = 2` extra rows, it is 3×4 + 2 = 14 dimensions. Turn the first few rows of the LLL result back into polynomials (divide by `X^k`), factor them, and pick integer roots from the linear factors.

```python
        _, facs = fmpz_poly(h).factor()
        for fac, _e in facs:
            if fac.degree() == 1:
                a0, a1 = int(fac[0]), int(fac[1])
                if a0 % a1 == 0: roots.add(-a0 // a1)
```

From each `y`, build `x = P + 256y`, and accept only those where `f(x) mod N == lucky`.

## Script highlights and results

- `solve.py local` : generates its own `N`, `a`, and flag, and solves a problem of the same shape (local test)
- `solve.py remote <output>` : connects, gets 32 values, saves them, and solves
- `solve.py file <json>` : solves again from saved values

For LLL, I used `python-flint` (`fmpz_mat.lll()`). It is enough without SageMath.

First I confirmed locally that both stages worked.

```
$ python solve.py local
hnp cands 1 0.2049999237060547 match
consistent True
lucky = 8795624683759200657377009196746017355672823528832808001854589944026818672176...
FLAG b'shellmates{t3st_fl4g_0f_s0me_l3ngth}' 0.24158501625061035
```

Solving again from the values taken from the live server (`data/run1.json`):

```
$ python solve.py file data/run1.json
hnp cands 1 0.3277139663696289 None
consistent True
lucky = 102185954831594618430381897623121463240320671931473601763775234475321640252355047365334756536571230466632734450733514113302937174023153640226908632606588912932814488974312520953868140019095398046200586990890290579579027546938774705689682861969763607323936908696648909599683018708475354483778123924715220850442
FLAG b'shellmates{3v3n_th3_w4lls_h4v3_34rs}' 0.38803720474243164
```

(`None` means "the correct `lucky` is not known". It shows `match` only in the local test.)

Both stages together took about 0.4 seconds. It hit on the first try, with length 36. The flag is exactly 36 bytes, and `f(flag) mod N` matches the recovered `lucky`.

## Where I got stuck

- I did not get badly stuck this time. I built a problem of the same shape locally and tested it first, so one connection was enough on the live server.
- What I was careful about was reading the decimals. If you round the printed string yourself in decimal, the low digits drift. Reading it with `float()` and turning it into a `Fraction` gives exactly the value the server had.
- `X = 1` (`r = 0`) and `X = N-1` are rejected by the check. It looks like you can choose `X` freely, but as long as you do not know `a`, only powers of `g` are useful.

## Takeaways

- "Dividing a big number and showing it as a decimal" is the same as leaking its top bits. With double precision, about 53 bits each time.
- If the total leaked bits exceed the bits of the secret, a lattice solves it as a hidden number problem. The matrix is just "the modulus on the diagonal, plus a row of multipliers and a row of observations". The key is the scale factor (2^53 here) that matches the sizes of the error and the secret.
- Even in a Diffie-Hellman shape, if the public value `A = g^a` is given, you can send `g^r` and compute `A^r` yourself. Without knowing the secret `a`, you can make as many known multipliers as you want.
- Even for a polynomial congruence modulo a number with unknown factors, Coppersmith's method solves it if the root is smaller than `N^(1/degree)`. Pulling out the known parts (the start and end of the flag) to shrink the unknown part keeps the lattice small.
