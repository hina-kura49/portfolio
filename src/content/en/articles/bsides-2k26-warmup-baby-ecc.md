---
title: "Private key from a reused nonce | BSides Algiers 2k26 Baby ECC writeup"
summary: "An ECDSA challenge that signs twice with the same nonce. I subtracted the two signature equations to get the nonce, then computed the private key, which is the flag itself."
comment: "Reuse a nonce and two signatures give you the private key. A good challenge for learning, hands on, the one thing you must never do with ECDSA."
---

A writeup of "Baby ECC", a warmup challenge from BSides Algiers 2k26 CTF. If ECDSA uses the same nonce twice, the private key can be computed.

> Who cares if the nonce has been reused

- Files: `dist.zip` (`chall.py`, `helper.py`, `output.txt`)
- Flag: `shellmates{h4D_a_n1C3_W4RMuP?}`

## First look

The signing part of `chall.py`. It is a plain implementation of ECDSA (digital signatures over an elliptic curve).

```python
def sign(msg, d, k):
    z = bytes_to_long(sha256(msg).digest())
    R = mul(k, G)
    r = R[0] % n
    s = (pow(k, -1, n) * (z + r * d)) % n
    return r, s, z

d = bytes_to_long(flag)          # the private key d is the flag itself
k = randbelow(n - 1) + 1 # My nonce

r1, s1, z1 = sign(msg1, d, k)
r2, s2, z2 = sign(msg2, d, k) # Ops!
```

- `helper.py` defines the curve. The values are those of secp256k1 (a widely used standard curve), with no tampering.
- `output.txt` holds `r`, `s1`, `s2`, `z1`, `z2`, and `n`.

## The hole

- `k` is the nonce (a one-time random number that should be fresh for every signature). Here both signatures use **the same `k`**.
- Because `k` is the same, `r` is also the same. The two equations then have only two unknowns, `k` and `d`, and can be solved as a system.
- No curve arithmetic is needed. Addition, multiplication, and inverses modulo `n` are enough to get the private key.

## Solution

All equations are `mod n`.

1. Write the two signature equations side by side.
   - `s1 = k⁻¹ (z1 + r·d)`
   - `s2 = k⁻¹ (z2 + r·d)`
2. Subtracting them removes `d`: `s1 − s2 = k⁻¹ (z1 − z2)`. So
   - `k = (z1 − z2) · (s1 − s2)⁻¹`
3. With `k` known, solve the first equation for `d`.
   - `d = (s1·k − z1) · r⁻¹`
4. Turn `d` back into bytes to get the flag.

## Script highlights and output

The script uses only the standard library. After copying the values from `output.txt`, the computation is these three lines.

```python
k = (z1 - z2) * pow(s1 - s2, -1, n) % n
d = (s1*k - z1) * pow(r, -1, n) % n
print(repr(d.to_bytes((d.bit_length()+7)//8, 'big')))
```

Output:

```
$ python3 -I solve.py
b'shellmates{h4D_a_n1C3_W4RMuP?}'
```

## Pitfalls and lessons

- No real pitfalls. The top of `helper.py` also has a comment saying it is standard and not worth spending time on, so there was no need to suspect the curve.
- `pow(x, -1, n)` computes the inverse modulo `n` and is available from Python 3.8. It handles negative inputs correctly.
- Lesson: Reusing an ECDSA nonce even once leaks the private key. If two signatures share the same `r`, the same computation as in this challenge solves it.
