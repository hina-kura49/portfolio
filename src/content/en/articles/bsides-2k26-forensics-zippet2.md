---
title: "Deflate dictionary on zip leftovers | BSides Algiers 2k26 Zippet2 writeup"
summary: "A zip's local header and central directory disagree on the compressed size by 47 bytes. I inflate those extra 47 bytes with the extracted data.bin as the deflate history (dictionary) to get the flag."
comment: "After noticing the 47-byte gap, the hard part was getting to the idea of decompressing with a dictionary. There's a lot going on inside a zip."
---

A writeup for "Zippet2", a forensics challenge from BSides Algiers 2k26 CTF. I use deflate's history (references to data that appeared shortly before) to read extra data hidden inside a zip.

> Just learn how it works. What does ZIP even have to do with History ...?

- Server: none (the provided file is enough)
- Files: `Zippet2.zip` (16333 bytes)
- Tags: Recovery
- Flag: `shellmates{N0W_M4YB3_U_KN0W_M00R3_4B0U7_Z1P_F1L35}`

## First look

The zip holds a single file, `data.bin` (16384 bytes). It extracts normally, and the CRC matches (`0xf030f61b`).

The content of `data.bin` looks random. All 256 byte values appear, and there are no readable strings.

Comparing the zip's header at the start (the local header) and the index at the end (the central directory) in hex shows that **the compressed sizes disagree**.

| Location | Compressed size |
| --- | --- |
| Local header (byte 18 from the start) | `0x3f5b` = 16219 |
| Central directory (byte 20 from its start) | `0x3f2c` = 16172 |

The difference is 47 bytes.

## Approach

- Data inside a zip is compressed with a method called deflate. Deflate shrinks data by reusing sequences that appeared shortly before. This "data that appeared shortly before" is called the **history**. It is at most 32768 bytes.
- I took "History" in the challenge text to mean this history.
- If the local header is right, the compressed data has 16219 bytes of space. But maybe the real data ends at 16172 bytes, and **47 bytes are left over after it**.
- If those 47 bytes are "more deflate data that references `data.bin` as its history", a normal extraction tool stops at the end of the first stream and silently discards them.

## Solution

1. Find where the compressed data starts. The local header's fixed part is 30 bytes, the file name `data.bin` is 8 bytes, and the extra field is 0 bytes, so it starts at byte 38.
2. Read the deflate stream bit by bit with my own program to see where it ends.
    - There is only one block (marked as the final block, dynamic Huffman).
    - When all 16384 bytes have been output, 129373 bits have been used. Rounded up, that is 16172 bytes, the same as the central directory value.
    - The space is 16219 bytes = 129752 bits, so 379 bits (47 bytes) are left untouched.
3. The extra 47 bytes run from offset 38 + 16172 to 38 + 16219.
4. Inflating those 47 bytes alone fails with `invalid distance too far back` (the reference points outside the history). So they reference "data before themselves", as expected.
5. Give the 16384 bytes of `data.bin` as the history (dictionary), then inflate the 47 bytes. Python's `zlib.decompressobj(-15, zdict=...)` does this. `-15` means "raw deflate with no zlib header".
6. The output is `furyyzngrf{...}`. That is `shellmates` shifted by 13 letters (ROT13), so I apply ROT13 to get it back.

## Script highlights and output

Scripts:

- `inf.py` … reads the deflate stream bit by bit and prints where it ends
- `tail.py` … inflates the extra 47 bytes using `data.bin` as the history

Output of `inf.py` (first lines):

```plain
block 1 2 at out 0 bitpos 3
16384 bits used 129373 of 129752
7
```

- Line 1: final block, type 2 (dynamic Huffman).
- Line 2: it output 16384 bytes and used 129373 bits.
- Line 3: there are only 7 "reuse an earlier sequence" instructions (all chance 3-byte matches). Nothing is hidden here.

Key part of `tail.py`:

```python
t = z[start + csize_central:start + csize_local]   # the 47 leftover bytes
o = zlib.decompressobj(-15, zdict=d)               # d is data.bin
r = o.decompress(t).decode()
print(codecs.decode(r, 'rot13'))
```

Output:

```plain
start 38 local csize 16219 central csize 16172
tail 47 03ce6803272280cb67806b9e809d1ca02dc06d29c0d127e03e50e0be046032063692809d50e01c0968cb3b68f21e00
furyyzngrf{A0J_Z4LO3_H_XA0J_Z00E3_4O0H7_M1C_S1Y35}
shellmates{N0W_M4YB3_U_KN0W_M00R3_4B0U7_Z1P_F1L35}
```

## Pitfalls and lessons

- At first I thought information was hidden in the "reuse an earlier sequence" instructions (distance and length) inside `data.bin`, so I dumped all of them. There were only 7, and all were meaningless chance matches.
- The real clue was the gap between "bits used" and "the size of the space". Extraction tools stop at the end marker, so they say nothing about whatever comes after it.
- A zip stores the same information (the compressed size) in two places. A mismatch is a sign that something was added or removed.
- I found it odd that random data shrank by 1%. But this was because the byte distribution is uneven (the most common bytes appear about twice as often as average), not a trick.
- Inflating with a history only needs you to pass "the data that should have come just before" as `zdict`.
