---
title: "Reading an XOR-hidden payload | BSides Algiers 2k26 Edge_echo writeup"
summary: "A Windows exe challenge that injects machine code into Edge. A record of extracting the XOR-hidden payload without running the exe, disassembling it, and undoing xorshift32 and RC4 in turn to get the flag."
comment: "Solved without ever running the exe, just by pulling out the contents and reading. Stripping off xorshift32 and then RC4 felt like peeling an onion."
---

A writeup of "Edge_echo", a reverse challenge from BSides Algiers 2k26 CTF. We extract the machine code that gets injected into another process and read it without running it.

> A strange module has started speaking through Microsoft Edge. Find out what it says.

- Target: none (solved locally)
- Files: `edge_echo.exe` (PE32+ x86-64 console, 30KB, stripped)
- Tags: reverse, windows, process-injection, shellcode, xor, xorshift, rc4
- Flag: `shellmates{3dg3_3ch03s_p0st_1337}`

I did not use a real Windows machine and never ran the exe. I solved it just by reading the disassembly (machine code turned back into a list of instructions).

## First look

Running `strings` shows long lines made almost entirely of `r`.

```
rrrrrrrrrrrrrrrr
OzSrrr
rrs7C
...
rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr…
```

Normal programs have lots of 0 bytes. If they have all turned into `r` (0x72), that is a sign that **the data is XORed with 0x72** (0 ^ 0x72 = 0x72).

The section sizes (`objdump -h`) are also lopsided.

```
.text   0x3a0     ← only 928 bytes of code
.rdata  0x5230    ← 21KB of data
```

The imported functions (`objdump -p`) are the classic set for getting into another process.

```
CreateToolhelp32Snapshot / Process32First / Process32Next   ← process list
OpenProcess / VirtualAllocEx / WriteProcessMemory / VirtualProtectEx
CreateRemoteThread / WaitForSingleObject
```

## Analysis

The exe itself is a "carrier", and the real payload is hidden in `.rdata` with XOR. It writes the payload into Edge (`msedge.exe`) and runs it. So we just need to remove the XOR and read the payload.

## Solution

### 1. Read the carrier

The first function in `objdump -d --no-show-raw-insn edge_echo.exe` (`0x140001020`).

```
14000105a: movdqu 0xf9e(%rip), %xmm1      # 0x140002000   ← 16-byte key
140001064: leaq   0xfc5(%rip), %rdx       # 0x140002030   ← hidden payload
140001070: movdqu (%rdx,%rax), %xmm0
140001075: pxor   %xmm1, %xmm0                            ← XOR
140001079: movups %xmm0, (%rbx,%rax)
140001081: cmpq   $0x51e0, %rax                           ← length 0x51e0
...
1400010cf: leaq   0x614a(%rip), %r15      # 0x140007220   ← name to compare
...
14000123e: leaq   0x254(%rdx), %r9                        ← entry point is start + 0x254
140001261: callq  *0x8e41(%rip)           # CreateRemoteThread
```

What we can read from it:

- The 16 bytes at the start of `.rdata` (`0x140002000`) are the key, and the `0x51e0` bytes from `0x140002030` are the payload.
- It searches the process list for a name equal to the string at `0x140007220`.
- When found, it allocates memory in the target (`VirtualAllocEx`), writes the payload (`WriteProcessMemory`), makes it executable (`VirtualProtectEx`), and runs it from **start + 0x254** (`CreateRemoteThread`).

### 2. Extract the payload

Look up the file offset of `.rdata` from the PE header, then XOR with the key (`dump.py`).

```python
key = d[raw:raw+16]
sc  = bytes(d[raw+0x30+i] ^ key[i % 16] for i in range(0x51e0))
```

```
$ python3 -I dump.py edge_echo.exe sc.bin
72727272727272727272727272727272
b'msedge.exe\x00\x00\x00\x00\x00\x00'
```

As expected, the key is all 0x72, and the target is `msedge.exe`.

### 3. Look at the strings in the payload

The end of `strings -t x sc.bin` has a row of clues.

```
50f0 0123456789abcdef
5108 POST rc4_flag:
5118 POST rc4_key:
5128 WSASend
5130 send
5135 sendto
5140 connect
5148 socket
5150 WSAStartup
5160 ws2_32.dll
```

This reads as "send the RC4 (a cipher that builds a random stream from a key and XORs with it) key and the flag in a `POST` form". Right after it there is a blob that is not text.

```
$ xxd -s 0x51a0 -l 0x38 sc.bin
000051a0: 4545 4331 0d00 2100 c344 743a 3196 6be6  EEC1..!..Dt:1.k.
000051b0: 02b7 c471 f0e5 9d0e a792 f387 3447 710c  ...q........4Gq.
000051c0: b561 5c09 6055 4435 b717 45ee fb9f 2c69  .a\.`UD5..E...,i
000051d0: a828 b5eb f162 b9ac                      .(...b..
```

The `0d 00` and `21 00` after the `EEC1` marker are 13 and 33. 33 characters is a plausible length for a flag of the form `shellmates{…}`, so I guessed "13-byte key, 33-byte flag". Counting from `0x51ac`, 13 + 33 = 46 bytes ends exactly at the end of the blob.

### 4. Find the code that decodes the blob

The payload is raw machine code, so I read it with capstone (a Python disassembly library) (`dis.py`). Searching the function at the entry point `0x254` for references to `0x51a8` lands here. Addresses are "address of the next instruction + the written offset" (`0x7f5 + 0x49b3 = 0x51a8`, `0x7fc + 0x49b0 = 0x51ac`).

```
0x7ee lea rcx, [rip + 0x49b3]     ; rcx = 0x51a8
0x7f5 lea r8,  [rip + 0x49b0]     ; r8  = 0x51ac
0x7fc call 0                      ; the function at 0 is mov eax,[rcx]; ret → eax = seed (4 bytes)
0x801 xor ecx, ecx
0x803 mov edx, eax
0x805 shl edx, 0xd                ; x ^= x << 13
0x808 xor eax, edx
0x80c shr edx, 0x11               ; x ^= x >> 17
0x80f xor edx, eax
0x813 shl eax, 5                  ; x ^= x << 5
0x816 xor eax, edx
0x818 mov dl, byte ptr [r8 + rcx]
0x81c ror dl, 3                   ; rotate right by 3 bits
0x81f sub edx, ecx                ; subtract the index
0x821 xor edx, eax                ; XOR with the low byte of the random value
0x823 mov byte ptr [rdi + rcx], dl
0x829 cmp rcx, 0x2e               ; for 46 bytes
```

The shifts are 13, 17 and 5, so this is xorshift32 (a simple random generator built only from XOR and shifts). It advances the generator once per byte, and

```
out[i] = (ror8(data[i], 3) - i) ^ (low 8 bits of x)
```

- Seed: the 4 bytes at `0x51a8` (`c3 44 74 3a` = `0x3a7444c3`)
- data: 46 bytes from `0x51ac`

### 5. How the decoded data is used

Reading further, the decoded 46 bytes are used in two parts.

- `0x839`–`0x869`: after `POST rc4_key:` (13 bytes), append the first 13 bytes of `out` and a newline (0x1b = 27 bytes in total).
- `0x87b`–`0x8e3`: after `POST rc4_flag:` (14 bytes), append the 33 bytes of `out` starting at byte 13, converted to hex characters with the `0123456789abcdef` table (0x51 = 81 bytes in total).

So the first 13 bytes are the RC4 key, and the remaining 33 bytes are the RC4-encrypted flag. This matches the lengths I guessed.

After that it connects to `127.0.0.1` port 31337 and sends these two (`0x100007f697a0002` at `0x9b4` is address family 2, port `0x7a69` = 31337, `127.0.0.1`). The send functions appear to be hooked (the functions at `0xbb` and `0x11f` check whether the data starts with `POST` and then jump to the original function). My reading is that data starting with `POST` is further scrambled by the function at `0x3` and also sent to `127.0.0.1` port 1337 (`0x100007f39050002` at `0x7d`). The flag text (`3ch03s_p0st_1337`) probably refers to this behavior. I only read this part and did not confirm it by running it. But to get the flag, there is no need to follow this scrambling, because the key and ciphertext are available in their form before sending.

### 6. Decrypt

The key part of `solve.py`:

```python
x = struct.unpack_from('<I', d, 0x51a8)[0]
out = bytearray()
for i in range(0x2e):
    x ^= (x << 13) & 0xffffffff; x ^= x >> 17; x ^= (x << 5) & 0xffffffff
    b = d[0x51ac + i]; b = ((b >> 3) | (b << 5)) & 0xff     # ror8(b, 3)
    out.append(((b - i) ^ x) & 0xff)
k, f = bytes(out[:13]), bytes(out[13:])
print(ARC4.new(k).decrypt(f))
```

## Result

```
$ python -I solve.py sc.bin
b'3dg3_3ch0_k3y' 722fd668975de4cd80b04fbff2b4e3ddb3de0b4c3560af936fe0ff0f208bfae075 b'r/\xd6h…'
b'shellmates{3dg3_3ch03s_p0st_1337}'
```

- RC4 key: `3dg3_3ch0_k3y`
- Flag: `shellmates{3dg3_3ch03s_p0st_1337}`

## Pitfalls

- My local `objdump` (the LLVM version) cannot disassemble extracted raw machine code (it only reads files in ELF or PE form). I installed capstone in a venv and read it with a script of about 10 lines.
- You have to add up the payload addresses yourself as "address of the next instruction + offset". Adding `rip + 0x49b3` at `0x7ee` to `0x7ee` itself puts you 7 bytes off.
- The payload looks up Windows functions by hash (a number computed from the name), not by name (the function at `0x1c8`; `0x82f63b78` is the CRC-32C constant), so it is not obvious which call is which function. I did not trace everything, and followed only one thread: "blob → decoding code → how it is used".

## Takeaways

- If `strings` shows the same character over and over, suspect a 1-byte XOR. That character is the key.
- In an injecting exe, the "payload being carried" is the real program, not the carrier. First extract it into a separate file.
- Recognize things by constants: shifts 13, 17, 5 mean xorshift32; `0123456789abcdef` means hex conversion; `0x82f63b78` means CRC-32C.
- Even when you cannot run it, if the decoding code is about 20 instructions, it is faster to port it to Python.
