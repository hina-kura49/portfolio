---
title: "Reading the JS inside asar | BSides Algiers 2k26 CodeCracker writeup"
summary: "A safe app built with Electron. I extracted the squashfs and app.asar from the AppImage without running it, then reversed a XOR with a 3-digit code in JavaScript to get the flag."
comment: "With an Electron app, you don't need to launch it. Open the asar and the JS is right there to read. Something to remember when I'm the one building the app."
---

A writeup of "CodeCracker", a warmup (reverse) challenge from BSides Algiers 2k26 CTF. I pull the JavaScript out of an Electron app without launching it, and work out the safe's code.

> Welcome to the crew, Rockey. You said you could crack any safe. Let's see you prove it.
>
> Download both parts, then join them with `cat CodeCracker.part-00 CodeCracker.part-01 > CodeCracker.AppImage` before launching the AppImage.

- Connection: none (everything runs locally)
- Files: `CodeCracker.part-00` (80MB) and `CodeCracker.part-01` (about 40MB). Joined, they form an AppImage for Linux x86-64
- Tags: electron, reverse, warmup
- Flag: `shellmates{w3lc0m3_t0_th3_cr3w_r00k13}`

## First look

Join the two parts as the description says.

```
$ cat CodeCracker.part-00 CodeCracker.part-01 > CodeCracker.AppImage
$ file CodeCracker.AppImage
ELF 64-bit LSB executable, x86-64, version 1 (SYSV), dynamically linked, ... stripped
```

An AppImage is a small launcher ELF with a squashfs (a compressed file store) appended right after it. You do not need to run it on Linux. If you know where the squashfs starts, you can extract the contents. My machine is macOS, so I went this way.

## First thoughts

- The tag is `electron`, so the app itself is JavaScript. An Electron app keeps its source in an archive called `resources/app.asar`.
- It is a warmup, so reading the JS without any obfuscation should be enough.

## Solution

### 1. Find where the squashfs starts

An ELF puts its section header table (the list of sections) at the end of the file. So the end of the section header table is the end of the ELF, and the squashfs starts there. The position can be computed from three values in the ELF header.

```python
import sys, struct
d = open(sys.argv[1], 'rb').read(64)
shoff = struct.unpack('<Q', d[0x28:0x30])[0]            # e_shoff: position of the section header table
shentsize, shnum = struct.unpack('<HH', d[0x3a:0x3e])   # size of one entry and number of entries
print(shoff + shentsize * shnum)
```

```
188392
```

### 2. Extract the contents

```
$ unsquashfs -o 188392 -d extracted CodeCracker.AppImage
$ ls extracted/resources
app.asar
```

### 3. Unpack `app.asar`

asar is a simple format: a JSON index at the start, followed by the files. The first 16 bytes hold four numbers (the first three relate to the header size, the fourth is the JSON length). File contents start at `8 + (second number)`. I unpacked it with a short Python script (`npx @electron/asar extract` does the same).

```python
f = open(src, 'rb')
_, hs, _, jl = struct.unpack('<IIII', f.read(16))
hdr = json.loads(f.read(jl)); base = 8 + hs
# walk the index and read size bytes from base + offset for each file
```

Outside `node_modules`, this is all there was.

```
236    package.json
1763   src/index.html
1231   src/main.js
4319   src/renderer.js
4876   src/styles.css
```

### 4. Read `renderer.js`

The safe check is only this part.

```js
const sealedFlag = [
  0x47, 0x5a, 0x55, 0x58, 0x5e, 0x5d, 0x55, 0x46,
  ...
];

function decodeFlag(code) {
  const bytes = sealedFlag.map((byte, i) => byte ^ code.charCodeAt(i % code.length));
  return String.fromCharCode(...bytes);
}

function pullHandle() {
  const code = inputs.map((input) => input.value).join('');   // digits from the 3 dials
  const contents = decodeFlag(code);
  if (!contents.startsWith('she')) { /* Locked */ return; }
  flag.textContent = contents;
}
```

- It just XORs with the 3-digit code repeated, using the digits **as characters** (`'4'` = 0x34 and so on).
- If the result starts with `she`, the safe opens.

### 5. Get the code

There are two ways.

- **Work backwards**: The first 3 characters are known to be `she`, so `0x47 ^ 's' = 0x34 = '4'`, `0x5a ^ 'h' = 0x32 = '2'`, `0x55 ^ 'e' = 0x30 = '0'`. The code is `420`.
- **Brute force**: Try all 1000 codes from 000 to 999.

The brute-force result (only one starts with `she`):

```python
for c in range(1000):
    k = '%03d' % c
    t = ''.join(chr(b ^ ord(k[i % 3])) for i, b in enumerate(s))
    if t.startswith('she'): print(k, t)
```

```
420 shellmates{w3lc0m3_t0_th3_cr3w_r00k13}
```

## Pitfalls and lessons

- You do not have to run the AppImage. Compute the end of the ELF (`e_shoff + e_shentsize * e_shnum`) and extract with `unsquashfs -o`. This works even without a Linux machine.
- For Electron challenges, unpack `app.asar` first and read the JS.
- If the key is a short repeating XOR and you know the start of the plaintext, the key falls out in one step. The flag format (`shellmates{`) itself is the clue.
- The files come in two parts and total 120MB, but the only thing worth reading was one 4KB JS file. Do not be fooled by the size.
