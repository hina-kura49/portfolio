---
title: "Bit-by-bit from the lowest bit | BSides Algiers 2k26 Easy Gauloises writeup"
summary: "A challenge that splits RSA's p and q into 32-bit limbs and gives only products, sums and XORs between limbs. A record of using the fact that every operation's low bits depend only on the input's low bits, recovering one bit at a time from the lowest, and decrypting."
comment: "Products, sums and XOR: the low bits depend only on the low bits. Obvious once someone says it, but the moment you notice, the whole thing falls apart."
---

A writeup of "Easy Gauloises", a crypto challenge from BSides Algiers 2k26 CTF. For products, sums and XORs, the low bits depend only on the low bits, so we can solve from the lowest bit up.

> This is just an easy version of the Gauloises challenges, mainly for onsite players

- Files: `chall.py`, `output.txt`
- Flag: `shellmates{bff803a2847d28a5dc3f3befcfc27f90}`
- When I submitted, no team had solved it yet

## The challenge

```python
p = getPrime(512)
q = getPrime(512)
n = p * q
ct = pow(bytes_to_long(m), 65537, n)

M = (1 << 32) - 1
A = [(p >> (32 * i)) & M for i in range(16)]       # split p into 16 pieces of 32 bits
B = [(q >> (32 * i)) & M for i in range(16)]       # same for q

a = [(A[i] * B[i]) & M for i in range(16)]          # low 32 bits of the product
b = [(A[i] + B[(i + 3) % 16]) & M for i in range(16)]   # low 32 bits of the sum
c = [A[(i + 5) % 16] ^ B[i] for i in range(16)]     # XOR
```

RSA's `p` and `q` are each split into 16 limbs of 32 bits. The output is 16 each of "products", "sums" and "XORs" between limbs, 48 values in total.

There are 32 unknowns (32 bits each) and 48 equations (32 bits each). There are more equations than unknowns.

## Analysis

Multiplication, addition and XOR share one property.

> **Bit k of the result depends only on bits k and below of the inputs.**

- XOR: only bit k of each input
- Addition: bit k of each input, plus the carry from below
- Multiplication (low 32 bits): combinations of bits 0 to k of the inputs

Higher bits never affect lower bits. So we can fix the bits of all limbs at once, **one bit at a time from the lowest**.

## Solution

Consider the step that fixes bit k. Assume bits 0 to k−1 are already known. The unknowns are A_i[k] and B_i[k] (i = 0 to 15), 32 in total.

### 1. Halve with the XOR equations

```
c_j = A_{j+5} ^ B_j   →   B_j[k] = A_{j+5}[k] ^ c_j[k]
```

The 16 B bits are determined by A. The unknowns are the 16 A bits.

### 2. Halve again with the sum equations

Bit k of `b_i = A_i + B_{i+3}` is

```
b_i[k] = A_i[k] ^ B_{i+3}[k] ^ (carry from below)
```

The carry can be computed from the known low bits. Substituting step 1 (B_{i+3}[k] = A_{i+8}[k] ^ c_{i+3}[k]) gives

```
A_i[k] ^ A_{i+8}[k] = known value t_i
```

This pairs i with i+8, so once the bits of A_0 to A_7 are fixed, the bits of A_8 to A_15 follow. That leaves **8 unknowns (256 cases)**. (The equations for i = 8 to 15 restate the same pairs, so we use them to check that t_i = t_{i+8}.)

### 3. Filter with the product equations

For each of the 256 cases, check the 16 equations `low k+1 bits of (A_i · B_i) == low k+1 bits of a_i`, and keep only the ones that match.

There are 16 equations for 8 unknowns, so almost nothing survives. In practice there were about 2 candidates at every step.

### 4. Repeat for 32 steps

```python
states = [([0]*16, [0]*16)]
for k in range(32):
    mask = (1 << (k + 1)) - 1
    new = []
    for A, B in states:
        s = [((b[i] >> k) & 1) ^ (((A[i] + B[(i+3) % 16]) >> k) & 1) for i in range(16)]
        t = [s[i] ^ ((c[(i+3) % 16] >> k) & 1) for i in range(16)]
        if any(t[i] != t[i+8] for i in range(8)): continue
        for bits in range(256):
            Ak = [(bits >> i) & 1 for i in range(8)]
            Ak += [Ak[i] ^ t[i] for i in range(8)]
            A2 = [A[i] | (Ak[i] << k) for i in range(16)]
            B2 = [B[j] | ((Ak[(j+5) % 16] ^ ((c[j] >> k) & 1)) << k) for j in range(16)]
            if all((A2[i] * B2[i]) & mask == a[i] & mask for i in range(16)):
                new.append((A2, B2))
    states = new
```

In the computation of `s`, the lowest bit of `(A[i] + B[i+3]) >> k` is the "carry from below" (because bit k of A and B is still 0).

### 5. Verify and decrypt

Build p and q from the remaining candidates, and pick the one where `p * q == n`. The rest is ordinary RSA decryption.

## Result

```
bit 29 candidates 2
bit 30 candidates 2
bit 31 candidates 2
b'shellmates{bff803a2847d28a5dc3f3befcfc27f90}\n'
```

It uses only the Python standard library and takes less than a second.

## Takeaways

- Addition, multiplication (mod 2^k), XOR, AND, OR and left shift all have the property that "low bits depend only on low bits". Equations built only from these operations can be solved from the lowest bit up. Right shifts, division or comparisons break this property.
- To estimate whether the candidates will blow up, compare "unknowns per step" with "number of equations". Here the linear equations (XOR and sum) cut 32 unknowns down to 8, and the 16 product equations filtered the rest.
- Product equations filter less when a limb is even (bit k of the other factor no longer affects bit k of `A · B`). Here the candidates stayed at 2, so it was not a problem.
- Even a challenge labeled "easy" can have few solves. This one is short once you look at the equations and notice the property.
