---
title: "Unpacking UPX by hand | BSides Algiers 2k26 LastMission writeup"
summary: "Extracting a flag hidden in a photo from an AppImage holding a Qt GUI app. On a Mac with no Linux machine and no upx, I opened the AppImage without running it and unpacked UPX myself."
comment: "I had a Mac and no real Linux machine, so I ended up opening the AppImage without running it. You can read what's inside even without the right tools. That was my biggest lesson here."
---

A writeup of "LastMission", a reverse challenge from BSides Algiers 2k26 CTF. I did not have the intended tools, so I took a detour: read the formats and unpack things myself.

> One last job, Rockey. The crew made the ferry. Find the flag in the dockside photo.
>
> On an x86-64 Linux desktop, make the AppImage executable and launch it. For the bench copy, run it with `--appimage-extract`. Inside, the technician packed `usr/bin/LastMission` with stock UPX and kept the function names.

- Files: `LastMission-x86_64.AppImage` (about 34MB, a Qt GUI app)
- Tags: reverse, warmup, ghidra, upx
- Flag: `shellmates{th3_l4st_fr4m3_n3v3r_l13s}`

The intended path is "run on Linux → `--appimage-extract` → `upx -d` → Ghidra". My machine was an Apple Silicon Mac. The AppImage would not run and `upx` was not installed, so I **extracted the contents without running it and unpacked UPX myself**.

## 1. Open the AppImage without running it

An AppImage is one file: a launcher ELF at the start, followed by a squashfs (a read-only file system). A squashfs starts with the marker `hsqs`.

```python
d = open("LastMission-x86_64.AppImage", "rb").read()
# search for b"hsqs" → found at 194183 and 944632
```

There were two hits. The first is a string inside the launcher ELF. The second (944632) is the real one.

```
$ unsquashfs -o 944632 -d root LastMission-x86_64.AppImage
$ ls root/usr/bin
dock.png  evidence.enc  LastMission  qt.conf
```

According to `README.txt`, the photo is restored once you find the "recovery sequence": 6 operations chosen from camera switch (1/2/3), rewind (R), and infrared (L). `evidence.enc` is that encrypted photo.

## 2. Unpack UPX myself

```
$ file root/usr/bin/LastMission
ELF 64-bit LSB pie executable, x86-64, statically linked, no section header
$ strings root/usr/bin/LastMission | grep UPX
$Id: UPX 4.24 Copyright (C) 1996-2024 the UPX Team. All Rights Reserved. $
```

### Reading the format

Starting 4 bytes before `UPX!`, the data is laid out in this order.

- `l_info` (12 bytes) and `p_info` (12 bytes; holds the unpacked size, 66624)
- Repeated blocks: `b_info` (12 bytes) + compressed data

`b_info` holds "unpacked length (4), compressed length (4), method (1), filter (1), cto (1), reserved (1)".

```
0x100  unc 0x318   cpr 0xd3    method 2  ftid 0     ← original ELF header
0x1df  unc 0x3d48  cpr 0x1174  method 2  ftid 0     ← rest of the first PT_LOAD
0x135f unc 0x4ee5  cpr 0x20ec  method 2  ftid 73    ← code (filter 0x49)
0x3457 unc 0x1501  cpr 0xb3b   method 2  ftid 0     ← read-only data
0x3f9e unc 0x9e8   cpr 0x258   method 2  ftid 0     ← writable data
```

Method 2 is NRV2B (the 32-bit little endian variant). It is UPX's standard compression.

### Unpacking NRV2B

It is a member of the LZ77 family. It reads one bit at a time and repeatedly chooses between "a literal byte" and "a copy of an earlier sequence (distance and length)".

```python
def nrv2b(src, ulen):
    # bit(): reads 32 bits at a time in little endian and returns one bit from the top
    out = bytearray(); last = 1
    while True:
        while bit():                         # 1 → one literal byte
            out.append(src[i]); i += 1
        m_off = 1
        while True:                          # distance (variable length)
            m_off = m_off * 2 + bit()
            if bit(): break
        if m_off == 2:
            m_off = last                     # same distance as before
        else:
            m_off = (m_off - 3) * 256 + src[i]; i += 1
            if m_off == 0xffffffff: break    # end marker
            m_off += 1; last = m_off
        m_len = bit(); m_len = m_len * 2 + bit()
        if m_len == 0:                       # length (variable length)
            m_len = 1
            while True:
                m_len = m_len * 2 + bit()
                if bit(): break
            m_len += 2
        if m_off > 0xd00: m_len += 1
        for _ in range(m_len + 1):
            out.append(out[-m_off])
    return out
```

### Undoing filter 0x49

To compress better, UPX replaces the relative targets of `call` (`E8`), `jmp` (`E9`), and conditional jumps (`0F 8x`) in the code with absolute addresses (big endian). Calls to the same function then become the same bytes and compress well. Each replaced spot has `cto` (3 here) as its first byte, as a marker.

To undo it, do the reverse.

```python
def unfilter49(b, cto8):
    ic = 0; lastcall = 0
    while ic < len(b) - 5:
        c = b[ic]
        hit = c in (0xe8, 0xe9) or (lastcall != ic and b[ic-1] == 0x0f and 0x80 <= c <= 0x8f)
        if hit and b[ic+1] == cto8:
            jc = struct.unpack_from('>I', b, ic+1)[0] - (cto8 << 24)   # absolute address
            struct.pack_into('<I', b, ic+1, (jc - ic - 1) & 0xffffffff)  # back to relative
            ic += 5; lastcall = ic
        else:
            ic += 1
```

806 spots were restored.

### Putting it together

Using the program headers in the unpacked header, place each PT_LOAD at its position in the file. This gives an ELF that `file` recognizes as "dynamically linked".

### Recovering the symbol table

At this point it is still `stripped` (no function names). The symbol table and section header table are outside the PT_LOADs (at the end of the file, 0x4428 bytes from `0xc018`), and are not in the 5 blocks.

I searched the later part of the packed file (after the small unpacking stub) for a `b_info` whose unpacked length is exactly 66624 − 0xc018 = 0x4428, and found one at `0x4d26`. I unpacked it and placed it at the end.

```
$ file LastMission.unpacked
ELF 64-bit LSB pie executable, x86-64, dynamically linked, ..., not stripped
$ nm -C LastMission.unpacked | grep ' [tT] ' | grep -v Monitor
000000000000962a t check_recovery_order
00000000000097d6 t decrypt_frame
000000000000966f t play_log
0000000000009a9a t recover
000000000000a8f0 r recovery_tape
...
```

## 3. Read the sequence

`recover` does this: if there are 6 operations, call `check_recovery_order`, and if that passes, call `decrypt_frame`.

```
962a <check_recovery_order>:
    leaq  0x5(%rdi), %rsi            ; position of the 6th item
    movl  $0x4, %eax                 ; start at index 4
    leaq  recovery_tape, %rdx
  loop:
    movzbl 0x1(%rdx,%rcx,2), %ecx    ; tape[1 + 2*index] = expected operation
    cmpb  %cl, (%rdi)                ; compare with the input
    jne   fail
    movzbl 0x2(%rdx,%rax,2), %eax    ; tape[2 + 2*index] = next index
    ...
    cmpl  $0xff, %eax                ; success if 0xff comes after the 6th item
```

`recovery_tape` (`0xa8f0`) is a table of "operation value, next index" pairs linked like a chain.

```
a8f0: 04 | 11 ff | 13 06 | 30 07 | 20 00 | 12 05 | 20 01 | 30 03 | 12 ff
            idx 0   idx 1   idx 2   idx 3   idx 4   idx 5   idx 6   idx 7
```

Follow it from index 4: index 4 `12` → index 5 `20` → index 1 `13` → index 6 `30` → index 3 `20` → index 0 `11` → `ff` (end).

`play_log` gives the meaning of the values (`0x11`–`0x13` = cameras 1–3, `0x20` = rewind, `0x30` = infrared).

**The sequence is `12 20 13 30 20 11` = camera 2 → rewind → camera 3 → infrared → rewind → camera 1** (keys `2 R 3 L R 1`).

## 4. Decrypt

Checking the external functions that `decrypt_frame` calls with `objdump -R` shows `SHA256`, `EVP_aes_128_gcm`, `EVP_DecryptInit_ex`, `EVP_CIPHER_CTX_ctrl`, and others. From the order of the arguments,

- Key: the first 16 bytes of `SHA256(the 6 operation bytes)`
- Layout of `evidence.enc`: marker `D4F1` (4) + IV (12) + auth tag (16) + body

can be read.

My local Python had no crypto library, so I decrypted with just the `openssl` command. `openssl enc` cannot handle GCM, but **GCM's body encryption is the same as CTR starting from the IV with counter 2 appended**, so it can be decrypted with CTR (skipping the auth tag check).

```sh
E=root/usr/bin/evidence.enc
KEY=$(printf '\x12\x20\x13\x30\x20\x11' | openssl dgst -sha256 -binary | xxd -p -c 64 | cut -c1-32)
IV=$(xxd -p -s 4 -l 12 "$E")00000002
tail -c +33 "$E" | openssl enc -d -aes-128-ctr -K "$KEY" -iv "$IV" -out recovered.png
```

```
$ file recovered.png
PNG image data, 1280 x 744, 8-bit/color RGB, non-interlaced
```

It opened as a PNG, so the key was right. The flag was written below the photo of the ferry dock. The font makes `l` and `1` hard to tell apart, so I zoomed in to check.

## Takeaways

- An AppImage can be extracted with `unsquashfs -o` from the position of `hsqs`. There is no need to run it.
- UPX has a simple format, and an NRV2B unpacker takes about 40 lines. The symbol table is in a separate block from the PT_LOADs, so you have to pick that up too, or the result stays `stripped`.
- There are only 5 kinds × 6 operations = 15625 combinations. Even without reading the table, you could brute-force the decryption and look for the one that produces the PNG marker.
- GCM's body is CTR. Even with only `openssl enc`, you can decrypt it.
