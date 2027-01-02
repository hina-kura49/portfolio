---
title: "Wagner's birthday attack | BSides Algiers 2k26 Four Of A Kind writeup"
summary: "With SHA-256 truncated to 64 bits, answer within 120 seconds with four distinct inputs whose hashes XOR to 0. I implemented Wagner's generalized birthday attack in C to find the four."
comment: "I knew about Wagner's generalized birthday attack, but this was my first time writing it. With a 120-second limit, I think choosing C was the right call."
---

A writeup of "Four Of A Kind", a crypto challenge from BSides Algiers 2k26 CTF. With a hash truncated to 64 bits, I use Wagner's generalized birthday attack to find four values whose XOR is 0.

> wiiiiw

- Connection: `nc crypto-four-of-a-kind.challenges.bsides.shellmates.club 11103`
- Files: `server.py`
- Flag: `shellmates{th3_4byss_g4z3s_b4ck}`

## The challenge

```python
signal.alarm(120)
salt = os.urandom(8)
H = lambda x: int.from_bytes(sha256(salt + x).digest()[:8], "big")

print(f"salt = {salt.hex()}")
xs = [bytes.fromhex(input(f"card {i} > ")) for i in range(4)]
hs = [H(x) for x in xs]
if len(set(hs)) == 4 and hs[0] ^ hs[1] ^ hs[2] ^ hs[3] == 0:
    print(FLAG)
```

A `salt` that changes on each connection is shown. `H(x)` is the first 64 bits of `sha256(salt + x)`. Within 120 seconds, answer with **four inputs whose hashes are all different and XOR to 0**.

## First thoughts

- Finding two inputs with the same hash (a normal collision) takes about 2^32 hashes with the birthday attack. On top of that, the "all four different" condition rules out lining up two collisions.
- Finding four values whose XOR is 0 can be solved with **Wagner's generalized birthday attack** (k = 4), using four lists of about 2^(64/3) ≈ 2^21–22 entries each.

## Solution

### The idea

Pick one entry from each of the four lists L0–L3 so that the XOR is 0. Instead of matching all 64 bits at once, split it into two stages.

1. **Cancel the low ℓ bits first.** From L0 and L1, collect pairs (a, b) whose hashes match in the low ℓ bits. `h_a ^ h_b` then has its low ℓ bits at 0. Do the same for L2 and L3.
2. **Match the rest.** From the two pair lists, find ones where `h_a ^ h_b == h_c ^ h_d` (the low ℓ bits are 0 on both sides, so we only need to match the top 64 − ℓ bits).

### Sizes

With 2^ℓ entries per list,

- Stage 1: out of 2^ℓ × 2^ℓ combinations, about 2^ℓ pairs match in the low ℓ bits
- Stage 2: out of 2^ℓ × 2^ℓ combinations, about 2^(2ℓ − (64−ℓ)) = 2^(3ℓ − 64) match in the remaining 64 − ℓ bits

With ℓ = 22 the expected number of solutions is about 4, and with ℓ = 23 it is about 32. A miss means a new salt and starting over, so to be safe I used **ℓ = 23** (about 8.39 million entries per list).

### Implementation (C)

In Python, 33 million SHA-256 calls plus the sorting are slow, so I wrote it in C.

```c
#define NB 23
#define N (1u<<NB)
#define MASK ((uint64_t)N-1)
typedef struct { uint64_t h; uint32_t i, j; } E;      // hash and index (16 bytes)

// the input is 5 bytes: 1 byte list number + 4 byte index
static uint64_t H(int l, uint32_t i){
  uint8_t m[13], d[32]; memcpy(m, salt, 8); m[8] = l; memcpy(m+9, &i, 4);
  CC_SHA256(m, 13, d);                                 // macOS CommonCrypto
  uint64_t r = 0; for (int k = 0; k < 8; k++) r = r<<8 | d[k]; return r;
}
```

Flow:

1. Build the four lists in four threads (pthread).
2. Sort each by the low 23 bits (`qsort`).
3. Merge (L0, L1) and (L2, L3) where the low 23 bits are equal, keeping `h_a ^ h_b` and the two indices. Each side yields about 8.39 million pairs (measured: 8,389,387 and 8,384,813).
4. Sort the two pair lists by the XOR value and look for equal ones.
5. For the four found, recompute the hashes and check "XOR is 0, all four different" before printing.

The list number is prepended to each input, so the four inputs are always distinct.

- Time: about 3.4 seconds (Apple Silicon, 4 threads)
- Memory: the lists take 16 bytes × 2^23 × 4 = 512MB. With the space allocated for the pair lists, peak use is about 1.3GB

### Connecting

```python
s = socket.create_connection((HOST, 11103), timeout=30)
# read until "card 0 > "
salt = re.search(rb'salt = ([0-9a-f]{16})', buf).group(1).decode()
out = subprocess.run(['./solve', salt], capture_output=True, text=True).stdout.split()
s.sendall(('\n'.join(out) + '\n').encode())      # send all 4 lines at once
```

## Output

```
b'salt = f60562ce02878825\ncard 0 > '
b'card 1 > card 2 > card 3 > shellmates{th3_4byss_g4z3s_b4ck}\n'
```

It worked on the first connection.

## Takeaways

- "The XOR (or sum) of k values is 0" can be solved in 2^(n/2) for k = 2 and 2^(n/3) for k = 4. Once the hash is truncated to 64 bits, only about 21 bits of strength remain against four-way matches.
- If the expected number of solutions is a single digit, you can miss. Doubling the lists gives 8 times as many solutions, so building a bit more is safer.
- For challenges with a time limit, check locally with a random salt that it works and how many seconds it takes before connecting to the real server.
