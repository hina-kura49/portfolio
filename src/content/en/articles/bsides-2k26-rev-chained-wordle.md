---
title: "Unchaining self-decrypting code | BSides Algiers 2k26 Chained Wordle writeup"
summary: "A word-guessing challenge where each stage decrypts and runs its own code. A record of decrypting every stage using the fact that the next seed comes from an embedded MD5, then finding the three words by brute force, a dictionary, and guessing."
comment: "It decrypts itself stage by stage, so reading it takes patience. I liked how it suddenly turns into a game at the end, when you guess the word."
---

A writeup of "Chained Wordle", a rev challenge from BSides Algiers 2k26 CTF. The code is encrypted stage by stage, and we decrypt it all the way to the end without knowing the input.

> Our word game arrived chained

- Connection: none (solved from the files alone)
- Files: `chained_wordle` (x86-64 Linux ELF, stripped)
- Tags: rev, self-decrypting code, xorshift, md5, dictionary attack
- Flag: `shellmates{3x3cut3_th3n_d3crypt}`

## First look

I didn't run it. I looked inside with `strings` and `objdump`.

```
$ strings -n 6 chained_wordle
Part %u (%u characters):
mprotect
Correct.
shellmates{%s_%s_%s}
Final check failed.
All three parts correct!
Game over. Start again from part 1.
abcdefghijklmnopqrstuvwxyz0123456789
```

- Guess three words and they become the flag in the form `shellmates{%s_%s_%s}`. The allowed characters are `a-z0-9`.
- It uses `mprotect` (a function that changes read/write/execute permissions on memory). That suggests the program rewrites its own code and then runs it.

The section list had four unfamiliar names.

```
$ objdump -h chained_wordle
 17 .chk1   000002cf 0000000000403000 TEXT
 18 .chk2   000000d5 0000000000404000 TEXT
 19 .chk3   000000d5 0000000000405000 TEXT
 20 .fin    000000d5 0000000000406000 TEXT
```

Disassembling `.chk1` gave only meaningless instructions. It contains **encrypted code**.

## Analysis

"Chained" in the title means the stages are decrypted one after another, like links in a chain. Reading `.text`, there were three parts.

### Decryption routine (`0x400cd0`)

`main` (`0x401000`) calls it with the range `0x403000`–`0x4032cf` and the seed `0xb10c5eed`.

```
401006: mov  edx, 0xb10c5eed         ← seed
40100b: lea  rsi, [rip + 0x22bd]     # 0x4032cf  end
401012: lea  rdi, [rip + 0x1fe7]     # 0x403000  start
40101d: call 0x400cd0
```

Inside, it allows writes with `mprotect`, restores one byte at a time, and finally jumps to that address (`call rbp`).

```
400d28: mov ecx, ebx ; shl ecx, 0xd ; xor ecx, ebx    ← s ^= s << 13
400d2f: mov eax, ecx ; shr eax, 0x11 ; xor eax, ecx   ← s ^= s >> 17
400d36: mov ebx, eax ; shl ebx, 0x5 ; xor ebx, eax    ← s ^= s << 5
400d3d: movzx eax, byte ptr [rbp + rdx]
400d42: ror al, 0x3                                   ← rotate right by 3 bits
400d45: sub eax, edx                                  ← subtract position i
400d47: xor eax, ebx                                  ← XOR with the random value
400d49: mov byte ptr [rbp + rdx], al
```

The shift set is 13, 17, 5, so this is xorshift32 (a lightweight pseudo-random generator).

### Hash function (`0x400d90`)

The initial values are `0x67452301`, `0xefcdab89`, `0x98badcfe`, `0x10325476`, and it runs 64 rounds. It looks like MD5, but it might be modified, so I extracted the tables and checked.

- Rotation table at `0x4011c0`: `7,12,17,22,…`, `5,9,14,20,…`, `4,11,16,23,…`, `6,10,15,21,…`
- Constant table at `0x4012c0`: `0xd76aa478, 0xe8c7b756, … , 0xeb86d391`
- Final added values at `0x401870`: the same four as the initial values

All match standard MD5. It can be treated as **plain MD5**.

### The check in each stage (from the decrypted `.chk1`)

After decryption, `.chk1` is normal code. It hashes the input with MD5 and compares it to a 16-byte answer with `memcmp`.

```
403053: lea  rsi, [rip + 0x1c6]      # 0x403220  descriptor
40305d: call 0x400870                ← read input
403082: call 0x400d90                ← MD5
403090: lea  rsi, [rip + 0x18e]      # 0x403225  expected MD5
40309a: call 0x400560                ← memcmp (16 bytes)
...
4031d0: mov  edx, dword ptr [rsp + 0xf0]   ← first 4 bytes of the computed MD5
4031d7: lea  rsi, [rip + 0xef7]      # 0x4040d5
4031de: lea  rdi, [rip + 0xe1b]      # 0x404000
4031e5: call 0x400cd0                ← decrypt and run the next stage
```

At `0x403220` there was `CHNK` (4 bytes) + length (1 byte) + expected MD5 (16 bytes).

This is the key point. **The next stage's seed is "the first 4 bytes of the expected MD5", and that MD5 is written as is in the descriptor.** We can unchain everything without knowing the words.

## Solution

### 1. Remove the whole chain

I rewrote the decryption in Python.

```python
def dec(start, end, seed):
    o = off(start); out = bytearray()
    s = seed
    for i in range(end-start):
        s ^= (s<<13)&0xffffffff; s ^= s>>17; s ^= (s<<5)&0xffffffff
        b = data[o+i]; b = ((b>>3)|(b<<5))&0xff
        out.append(((b - i) ^ s) & 0xff)
    return bytes(out)
```

Search for `CHNK` near the end of each stage, and use the first 4 bytes of its MD5 as the next seed.

```
$ python3 -I chain.py chained_wordle scripts
desc1 len 7 md5 1f4b97280c7044ccdffaec71835649b8
0x404000 seed 0x28974b1f … CHNK at 0xc0
  len 4 md5 c509fdd0714e635f19595cb161253ef5
0x405000 seed 0xd0fd09c5 … CHNK at 0xc0
  len 7 md5 b3a063282589a7de75af7c9ed3c51adc
0x406000 seed 0x2863a0b3 … CHNK at 0xc0
  len 0 md5 b79ad3aee5fef5aa02e28dfefff2fee6
```

| Stage | Length | Expected MD5 |
|---|---|---|
| Part 1 (`.chk1`) | 7 | `1f4b97280c7044ccdffaec71835649b8` |
| Part 2 (`.chk2`) | 4 | `c509fdd0714e635f19595cb161253ef5` |
| Part 3 (`.chk3`) | 7 | `b3a063282589a7de75af7c9ed3c51adc` |
| Final (`.fin`) | — | `b79ad3aee5fef5aa02e28dfefff2fee6` |

`.fin` builds a string by putting the three words into `shellmates{%s_%s_%s}`, and compares its MD5 to the final value. We can use it to check the whole flag.

### 2. Brute-force part 2 (4 characters)

With 36 characters and length 4, there are about 1.68 million candidates. I wrote an MD5 brute forcer in C.

```
$ ./brute 4 c509fdd0714e635f19595cb161253ef5
FOUND target 0: th3n
done
```

`th3n` = then. So the words use leet (replacing letters with digits).

### 3. Part 1 (7 characters) with a dictionary + leet

Brute-forcing 7 characters is about 78.3 billion candidates. Based on my local speed (2.7 seconds for about 60 million 5-character candidates), that would take about an hour. I tried a dictionary first. For each 7-letter word in `/usr/share/dict/words`, generate every combination of substitutions.

```python
L = {'a':'a4','e':'e3','i':'i1','o':'o0','s':'s5','t':'t7','l':'l1','b':'b8','g':'g9'}
for c in itertools.product(*[L.get(ch,ch) for ch in w]):
    s=''.join(c).encode()
    if hashlib.md5(s).digest() in T: print('FOUND', s.decode(), hashlib.md5(s).hexdigest())
```

```
$ python3 -I dict.py /usr/share/dict/words 1f4b97280c7044ccdffaec71835649b8 b3a063282589a7de75af7c9ed3c51adc
FOUND 3x3cut3 1f4b97280c7044ccdffaec71835649b8
words 23723
```

Part 1 is `3x3cut3` = execute. Part 3 did not come out of this dictionary.

### 4. Part 3 (7 characters) from context

"execute then ___", and what this program does is "decrypt, then execute". `decrypt` is exactly 7 characters, so I tried its substitutions.

```
$ python3 -I final.py b3a063282589a7de75af7c9ed3c51adc b79ad3aee5fef5aa02e28dfefff2fee6 decrypt
part3 d3crypt | flag shellmates{3x3cut3_th3n_d3crypt} | final md5 match: True
```

Both the part 3 MD5 and the MD5 of the whole flag (the `.fin` value) matched.

## Where I got stuck

- At first I disassembled `.chk1` as is and stared at a list of garbage instructions. Once I saw the section names and `mprotect`, I should have looked for the decryption routine in `.text` first.
- `decrypt` was not in macOS's `/usr/share/dict/words`. When the dictionary fails, don't jump straight to brute force. Guessing the phrase from the other parts is faster.
- Something that looks like MD5 may be a fake with changed constants or rotations. I extracted the tables and compared them to the standard values before handing it to `hashlib`.

## Takeaways

- Even with stage-by-stage decryption, if the "next key" comes from a value inside the file, you can decrypt everything without knowing the input. Trace where the key comes from first.
- Solving the short part (4 characters) first reveals the writing style (leet) and narrows the search for the longer parts.
- If the program checks a hash of the whole flag at the end, you can verify your answer locally.
