---
title: "Decrypting a hidden section | BSides Algiers 2k26 TrickyTricks writeup"
summary: "A debugger-hating encryption program that decrypts its own code at runtime. A record of recovering the hidden code and strings without running it, finding that the RC4 key is the SHA-256 of the OS name, and guessing the name from candidates."
comment: "If a program hates debuggers, just read it without running it. The key was a hash of the OS name, and I was a little pleased that I guessed it."
---

A writeup of "TrickyTricks", a rev challenge from BSides Algiers 2k26 CTF. Recover code that is decrypted at runtime without running it, then guess a key that comes from the environment.

> This binary encrypts my gamingpad. Can you reveal what it really does?

- Connection: none (solved with the files only)
- Files: `TrickyTricks` (x86-64 Linux PIE ELF, stripped, 27KB), `flag.enc` (38 bytes)
- Tags: rev, anti-debug, self-decrypting code, sha256, rc4
- Flag: `shellmates{4n07h3r_7r1ck_up_my_sl33v3}`

## First look

I did not run it. I read it with only `strings` and `objdump`.

```
$ objdump -h TrickyTricks
 16 .text              00000fa4 0000000000002620 TEXT
 17 tricky             00000a9d 00000000000035c4 TEXT    ← a section with an unfamiliar name
 19 .rodata            00000210 0000000000005000 DATA
```

- `strings` lists `ptrace`, `fork`, `prctl`, `mprotect`, `pthread_create`, and `socketpair`. You can see anti-debugging and code that rewrites itself at runtime.
- The only readable string is about `%.*s%ld%s`. No messages or file names. They are hidden.
- Disassembling the `tricky` section gives meaningless instructions. It is encrypted.

```
35c4: insd  dword ptr es:[rdi], dx
35c5: <unknown>
35c6: ret   -0x77b1
```

## First impressions

`.text` holds only the "watchdogs" and "the code that decrypts the main part". The actual encryption lives in the `tricky` section. So there are 3 things to do.

1. Decrypt the `tricky` section myself so it can be read.
2. Recover the hidden strings.
3. Read the main encryption and write the reverse.

## Solution

### 1. Decrypt the `tricky` section

`main` (`0x2620`) passes `0x3903` (an address inside `tricky`) to the function at `0x3110`. `0x3110` calls `fork`; the child does `ptrace(PTRACE_TRACEME)` and the parent watches it. Along the way, right before calling the given address, it calls `0x3500`. That was the decryption routine.

```
3539: lea  rbx, [rip + 0xb1d]      # 0x4060   end
3543: lea  r12, [rip + 0x7a]       # 0x35c4   start of tricky
3567: call mprotect                # make it writable (permission 7)
3579: lea  rcx, [rip + 0x1c80]     # 0x5200   16-byte key
3588: mov  rsi, rax
358b: and  esi, 0xf
358e: mov  dil, byte ptr [rcx + rsi]
3592: add  edi, eax
3594: xor  byte ptr [r12 + rax], dil    # byte ^= key[i & 0xf] + i
```

So from `0x35c4` to `0x4060`, it just XORs byte `i` with `key[i & 0xf] + i`. The program headers show that in the code region, the file offset equals the address (`off 0x2000 vaddr 0x2000`), so I can patch the same offset in the file directly.

```python
key = d[0x5200:0x5210]
for i in range(0x4061 - 0x35c4):
    d[0x35c4 + i] ^= (key[i & 0xf] + i) & 0xff
```

Running `objdump` on the patched copy, the start became `endbr64 / push r13 / …`, and it read as a normal function.

### 2. Recover the hidden strings

`0x34e4` is called in many places. Its arguments are "location, length, 1-byte key, output buffer", and it just applies a 1-byte XOR. I took the location, length, and key from the `lea rdi` / `mov esi` / `mov edx` right before each call and recovered them.

```
0x5020 b'challenge failed\n'
0x50a8 b'/proc/{}/status'
0x5098 b'TracerPid:'
0x5080 b'No tracing allowed!\n'
0x5068 b'Enter text: '
0x5038 b'flag.enc'
0x5040 b'Encrypted text written to flag.enc\n'
```

Checking `TracerPid:` in `/proc/<pid>/status` is a standard way to see if a debugger is attached. These are watchdogs and do not affect the encryption result.

### 3. Read the main part

The flow from the start of the decrypted `tricky` (`0x35c4`):

1. Print `Enter text: ` and read one line. Check that it is valid UTF-8, and drop the trailing newline.
2. `0x3bda` → `0x3a5f` → `0x391d`: open a file, find a `KEY=value` line, and return the value (stripping surrounding spaces and `"`). The file name and key were also hidden with XOR.

   ```
   b'/etc/os-release' b'NAME'
   ```

3. `0x3c39`: hash that value into 32 bytes. The initial values and 64 constants are also hidden with XOR (recover `0x51e0` with `0x5a` and `0x50e0` with `0xa5`), but once recovered they are `0x6a09e667 …` and `0x428a2f98 …`. These are the standard SHA-256 values. The rotation amounts are also standard.
4. `0x3f6a`: shuffle a 256-entry table with the key, produce a keystream one byte at a time, and XOR. This is plain RC4. The key is the 32 bytes from step 3.
5. Write the result to `flag.enc`.

In short:

```
flag.enc = RC4( key = SHA-256( NAME value from /etc/os-release ), input )
```

Applying RC4 again restores the original, so it can be solved once the key is known.

### 4. Guess the key

The key comes from **the OS name of the machine that did the encryption**. It is not in the files. The word "gamingpad" in the description was the hint, so I tried a list of gaming-oriented Linux names. I only need to look for an output that starts with `shellmates{`, so a miss is obvious right away.

`Ubuntu`, `Debian GNU/Linux`, `Arch Linux`, `Kali GNU/Linux`, `SteamOS`, `ChimeraOS`, `Nobara Linux`, and others missed. `Bazzite` (a Fedora-based gaming OS) hit.

## Script highlights and output

```python
x = lambda off, n, k: bytes(b ^ k for b in d[off:off+n])
IV = struct.unpack('>8I',  x(0x51e0, 0x20,  0x5a))
K  = struct.unpack('>64I', x(0x50e0, 0x100, 0xa5))
# h() is my own SHA-256 using IV and K
print('std sha256?', h(b'abc') == hashlib.sha256(b'abc').digest())

def rc4(k, data):
    S = list(range(256)); j = 0
    for i in range(256):
        j = (j + S[i] + k[i % len(k)]) & 255; S[i], S[j] = S[j], S[i]
    i = j = 0; o = bytearray()
    for c in data:
        i = (i + 1) & 255; j = (j + S[i]) & 255; S[i], S[j] = S[j], S[i]
        o.append(c ^ S[(S[i] + S[j]) & 255])
    return bytes(o)

for v in sys.argv[3:]:
    print(repr(v), rc4(h(v.encode()), enc))
```

```
$ python3 -I solve.py TrickyTricks flag.enc Ubuntu Bazzite
b'/etc/os-release' b'NAME'
['0x6a09e667', '0xbb67ae85', '0x3c6ef372', '0xa54ff53a', '0x510e527f', '0x9b05688c', '0x1f83d9ab', '0x5be0cd19']
['0x428a2f98', '0x71374491', '0xb5c0fbcf', '0xe9b5dba5']
std sha256? True
'Ubuntu' b'\x82\x8evO\x05\xa9B\x15\x93\x03`DO\xc8\t\xbf\xa8[\x01y[:#\xd9\x9e…'
'Bazzite' b'shellmates{4n07h3r_7r1ck_up_my_sl33v3}'
```

(The `Ubuntu` line is long, so I cut it off.)

## Pitfalls

- At first I thought the parent-child exchange using `ptrace` and `socketpair` was part of the encryption, so I read `.text` carefully. In the end, all of it was watchdogs, and none of it changed the encryption result. It would have been faster to decrypt `tricky` first and read the main part.
- The key is not in the files. I tried `Ubuntu` based on the build string `GCC: (Ubuntu 13.3.0…)`, but it missed. The build environment and the encryption environment were different.
- The hash constants were hidden, so I suspected a custom hash. I recovered the constants, checked that the hash of `abc` matched standard SHA-256, and only then moved on.

## Takeaways

- If you see a section with an unfamiliar name plus `mprotect`, suspect code that is decrypted at runtime. If the decryption formula is simple, you can patch the file and read it without running it.
- Even if constants are hidden with XOR, recovering them often reveals a standard cipher. Compare the recovered values with known constants, and confirm with a test input.
- When the key comes from the environment, the words in the challenge description are a hint to the key. If you know how the answer starts (`shellmates{`), trying a list of candidates takes no time.
