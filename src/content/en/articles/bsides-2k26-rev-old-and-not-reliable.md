---
title: "Peeling off XOR | BSides Algiers 2k26 Old and Not Reliable writeup"
summary: "A challenge about the container of a crashed image-processing service. A record of reading the ROP chain and shellcode in a crafted image, unwrapping AES-CTR, UPX, and AES-CTR in turn, and reading the flag drawn in the final JPEG."
comment: "Layers and layers of AES-CTR and UPX, and every time you peel one off there's another. I love that it all ends in a JPEG."
---

A writeup of "Old and Not Reliable", a rev challenge from BSides Algiers 2k26 CTF. Starting from the image left behind in a crashed service, we unwrap the failed attack one layer at a time.

> Our image-parsing service runs on ancient in-house code. Last night it crashed, and we don't think it was an accident -- the legacy parser finally caught up with us, and someone seems to be abusing it. Our old reliable code isn't reliable any more. Trace the crash and figure out what that image was really doing.

- Connection: none (solved from the files alone)
- Files: `old-not-reliable.tar.xz` (20MB. A whole Docker container packed up)
- Tags: rev, forensics, stack overflow, rop, shellcode, aes-ctr, upx
- Flag: `shellmates{m3mfd_3x3c_th3_l4st_f4ult_n3v3r_r4n}`

## First look

It contains a full set of Ubuntu files (about 3500). Instead of extracting everything, I listed them first and picked out recent files, `/opt`, and `/var`.

```
opt/imgsvc/bin/thumbnail-worker                         ← the program that reads images (14KB)
opt/imgsvc/share/README.libarray
var/spool/thumbnail-worker/incoming/incident.arim       ← the image at the time of the crash (24836 bytes)
var/spool/thumbnail-worker/incoming/job_0007.arim etc.  ← normal images (524 bytes)
var/crash/thumbnail-worker.core                         ← core dump
var/log/thumbnail-worker.log, var/log/kern.log
```

The logs and the README almost give away the answer.

```
[libarray] chunk 0 PAL  len=96
[libarray] chunk 1 PIX  len=24416
[libarray] pixels: 80x64, 24416 bytes, digest 6af3033c
[libarray] chunk 2 CMT  len=288
[libarray] comment: legacy export note
... worker crashed (SIGSEGV), core dumped to /var/crash
```

```
kernel: thumbnail-worker[1247]: segfault at 13372000 ip 0000000013372000 ...
```

```
NOTE(2023): comment (CMT) chunks are assumed short; do not send >64B notes.
TODO: migrate off the legacy stack path, add canary + bounds check. (never done)
```

- Comments (`CMT`) are expected to be at most 64 bytes, but 288 bytes came in.
- The crash address `0x13372000` is not a place a normal program uses. It looks like a place the attacker set up.
- The image is 80x64, but the pixels are 24416 bytes. Far too many. Something is hidden in there.

## The bug

I read the parsing function in `thumbnail-worker` (`0x4012ed`) with `objdump`.

File format:

- First 12 bytes: `ARIM`, version 2, width, height, chunk count (`+0xa`), key seed (`+0xb`)
- Then repeated `4-byte tag + 4-byte length + body`

The body is hidden with a simple XOR.

```
4013f1: mov  eax, r15d            ; r15d = chunk index i
4013f4: shl  eax, 0x5
4013f7: sub  eax, r15d            ; i*31
4013fa: xor  al, byte ptr [r12 + 0xb]
40140a: xor  byte ptr [rdx], al   ; restore one byte
40140c: lea  ecx, [rax + 2*rax]
40140f: lea  eax, [rax + 4*rcx + 0x5b]   ; k = k*13 + 0x5b
```

And for `CMT`:

```
40148d: lea  rbp, [rsp + 0x20]    ; buffer on the stack
401492: mov  rdx, rbx             ; length is exactly the value in the file
40149d: call memcpy
```

There is no length check. The function entry has 6 `push`es and `sub rsp, 0x68`, so from the buffer (`rsp+0x20`) to the return address is `0x68 - 0x20 + 6×8 = 0x78` bytes. There is no canary (a value that detects overflows) either. A 288-byte comment writes far past the return address.

On top of that, the program contains some suspicious small snippets (from `0x4011b6`).

```
4011b6: pop rdi ; ret
4011b8: pop rsi ; ret
4011ba: pop rdx ; ret
4011bc: pop rcx ; ret
4011be: pop r8  ; ret
4011c1: pop r9  ; ret
```

All the pieces for loading arguments are there. They are for ROP (a technique that lines up return addresses to chain together fragments of existing instructions).

## Solution

### 1. Undo the chunk XOR

I wrote the formula above as is.

```python
n = d[0xa]; off = 0xc
for i in range(n):
    tag = bytes(d[off:off+4]); ln = struct.unpack_from('<I', d, off+4)[0]
    k = ((i*31) ^ d[0xb]) & 0xff
    body = bytearray(d[off+8:off+8+ln])
    for j in range(ln):
        body[j] ^= k; k = (k*13 + 0x5b) & 0xff
```

```
4152494d020050004000037a
0 b'PAL ' 96 0xc
1 b'PIX ' 24416 0x74
2 b'CMT ' 288 0x5fdc
```

### 2. Read the ROP chain in `CMT`

```
00000000: 6c65 6761 6379 2065 7870 6f72 7420 6e6f  legacy export no
00000010: 7465 0041 4141 4141 4141 4141 4141 4141  te.AAAAAAAAAAAAA
  ...
00000070: 4141 4141 4141 4141 b611 4000 0000 0000  AAAAAAAA..@.....
00000080: 0000 3713 0000 0000 b811 4000 0000 0000  ..7.......@.....
00000090: 0020 0000 0000 0000 ba11 4000 0000 0000  . ........@.....
000000a0: 0700 0000 0000 0000 bc11 4000 0000 0000  ..........@.....
000000b0: 3200 0000 0000 0000 be11 4000 0000 0000  2.........@.....
000000c0: ffff ffff ffff ffff c111 4000 0000 0000  ..........@.....
000000d0: 0000 0000 0000 0000 5010 4000 0000 0000  ........P.@.....
000000e0: b611 4000 0000 0000 0000 3713 0000 0000  ..@.......7.....
000000f0: b811 4000 0000 0000 8040 4300 0000 0000  ..@......@C.....
00000100: ba11 4000 0000 0000 0004 0000 0000 0000  ..@.............
00000110: 8010 4000 0000 0000 0000 3713 0000 0000  ..@.......7.....
```

As calculated, the return addresses start at `0x78`. `0x401050` is `mmap` and `0x401080` is `memcpy` (PLT addresses). Decoded:

```
mmap(0x13370000, 0x2000, 7 /*read, write, execute*/, 0x32, -1, 0)
memcpy(0x13370000, 0x434080, 0x400)
jump to 0x13370000
```

The standard pattern: make an executable region, copy code into it, and jump there.

### 3. Why it crashed

The copy source `0x434080` is wrong. The buffer the file is read into starts at `0x404080` (the argument to `fread` in `main`). `0x434080` is `0x30000` past that, and the 24836-byte file doesn't reach it. It is all zeros.

A run of zeros on x86 is the instruction `add [rax], al`. `rax` is the return value of `memcpy` (= `0x13370000`), which is writable, so this executes harmlessly. Execution slides through all `0x2000` bytes and crashes at the end of the region, `0x13372000`. That matches the address in the log exactly.

So the attack **failed, and the real code never ran**. That is what "Not Reliable" in the title and the flag text (the last fault never ran) refer to.

### 4. Read the real shellcode

Look for the code that should have been copied. After decoding the oversized `PIX` chunk, its start was raw machine code (`55 48 89 e5` = `push rbp; mov rbp, rsp`). `objdump` can't read raw bytes, so I used capstone (a disassembly library).

```
0x11  movdqu xmm2, xmmword ptr [rip + 0x3c7]   ; 16 bytes at 0x3e0 = key
0x2b  aeskeygenassist xmm3, xmm2, 1            ; expand the AES key (10 rounds in a row)
0x59  mov rdx, qword ptr [rip + 0x390]         ; 8 bytes at 0x3f0
0x2d0 mov r13, rdi / shr r13, cl / mov [rax-1], r13b   ; counter into 8 bytes, high byte first
0x2f3 aesenc xmm0, xmmword ptr [rax] ...       ; encrypt one block
0x32d xor byte ptr [rdx + rax + 0x24], cl      ; XOR into the data starting at 0x404
0x362 mov eax, 0x13f ... syscall               ; memfd_create("arim")
0x387 mov eax, 1 ... syscall                   ; write
0x3ad mov eax, 0x142 ... syscall               ; execveat
```

It XORs the output of `aesenc` into the data, so this is AES-128 in CTR mode (encrypting a counter to make a keystream). I worked out the locations by adding the `rip + …` offsets in the instructions, then looked there with `xxd`.

```
000003e0: aa00 bb11 cc22 dd33 ee44 ff55 6677 8899  ← key
000003f0: 4152 494d 2d4c 4452 0000 0000 0000 0000  ← "ARIM-LDR" (first half of the counter)
00000400: 5c5b 0000 c4a5 6549 ...                  ← length 0x5b5c, body from 0x404
```

It runs the decrypted result only in memory, without creating a file (`memfd_create` → `execveat`). That is the first half of the flag, `m3mfd_3x3c`.

```python
key = d[0x3e0:0x3f0]; nonce = d[0x3f0:0x3f8]; n = int.from_bytes(d[0x400:0x403], 'little')
ct = d[0x404:0x404+n]
pt = AES.new(key, AES.MODE_CTR, counter=Counter.new(64, prefix=nonce, initial_value=0)).decrypt(ct)
```

```
aa00bb11cc22dd33ee44ff5566778899 b'ARIM-LDR' 0x5b5c 23388
7f454c46020101000000000000000000
stage2.elf: ELF 64-bit LSB shared object, x86-64, version 1 (SYSV), statically linked, no section header
```

### 5. Unpack the second stage

The resulting ELF has no section info, and `strings` only gives fragments like `unp4ck_t` and `th3_c0r3`. It contained the `UPX!` marker (5 hits with `grep -a -c UPX`). It is simply packed with UPX (a tool that compresses executables), so I restored it with `upx -d`. This only unpacks it; nothing is executed.

```
$ upx -d -o stage2.unp stage2.elf
     30856 <-     23388   75.80%   linux/amd64   stage2.unp
```

`.rodata` of the unpacked file:

```
 2000 01000200 2f746d70 2f2e6172 765f002e  ..../tmp/.arv_..
 2010 6a706700 6c696261 72726179 20766175  jpg.libarray vau
 2020 6c74202f 2f207061 7373776f 72643a20  lt // password: 
 20a0 41525631 0f756e70 34636b5f 7468335f  ARV1.unp4ck_th3_
 20b0 63307233 41525631 2d495621 a43c0000  c0r3ARV1-IV!.<..
 20c0 1ab85cd3 6fb09ca8 ...                 ← 0x3ca4 bytes of data start here
```

Reading `main` (`0x1260`):

1. It asks `libarray vault // password: ` and checks with `memcmp` whether the 15 characters equal `unp4ck_th3_c0r3`.
2. If so, it decrypts the `0x3ca4` bytes from `0x20c0` with the same kind of AES-128-CTR as before. The key is `unp4ck_th3_c0r3` plus one zero byte, 16 bytes in total (built from two `movabs` at `0x1345` and `0x135f`, stored overlapping with a 7-byte shift). The first half of the counter is `ARV1-IV!`.
3. It writes the result to `/tmp/.arv_<16 hex digits>.jpg`.

The password and the key are both stored as is, so I did the same decryption without running it.

```python
i = d.index(b'ARV1\x0funp4ck_th3_c0r3ARV1-IV!')
key = d[i+5:i+20] + b'\0'; nonce = d[i+20:i+28]
n = int.from_bytes(d[i+28:i+32], 'little'); ct = d[i+32:i+32+n]
```

```
b'unp4ck_th3_c0r3\x00' b'ARV1-IV!' 0x3ca4
ffd8ffe000104a464946000101000001
artifact.jpg: JPEG image data, JFIF standard 1.01, ..., baseline, precision 8, 480x371, components 3
```

### 6. Look at the image

The resulting JPEG is an image that says "YOU COOKED", with the flag drawn on top in red letters.

```
SHELLMATES{M3MFD_3X3C_TH3_L4ST_F4ULT_N3V3R_R4N}
```

The font in the image is all uppercase. The flag format is `shellmates{…}`, so I submitted it in all lowercase and it was accepted.

## Where I got stuck

- I assumed the solve would start with opening the core dump, but I solved it without it. The crash address in the log and the image file itself were enough. It was good that I read the image format before setting up tools to read the core.
- I looked at the ROP copy source (`0x434080`) and searched for code that "should be there", but there was nothing. It took a while to realize that the attack itself was broken. It clicked when I noticed that the crash address `0x13372000` was "exactly the end of the prepared region".
- From the image alone, you can't tell the letter case of the flag. The `_` between `3X3C` and `TH3` was also faint, so I zoomed in to check. For flags you can't extract as text, decide on the candidates before submitting.

## Takeaways

- When the provided files are large, look at the listing before extracting everything. Picking out recent files and locations not in a standard OS (`/opt`, `/var/spool`, `/var/crash`) narrows things down to a few files.
- Data whose size doesn't fit (24KB of pixels for 80x64) is a container for something.
- Even with many layers, each layer is simple (XOR → AES-CTR → UPX → AES-CTR). If the keys are inside, you can get the contents by doing the same computation without running anything.
- A crash does not mean the attack succeeded. Tracing where and why it crashed, by address, tells you what ran and what didn't.
