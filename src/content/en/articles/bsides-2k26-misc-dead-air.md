---
title: "Covert channel in frame timing | BSides Algiers 2k26 Dead Air writeup"
summary: "Of 64 slow HTTP/2 connections, only 8 carried data by using 4 levels of gap between CONTINUATION frames. I turned the gaps into 2-bit symbols and read the table column by column to recover the hidden phrase."
comment: "Putting information in the gaps between frames is so sneaky. Finding the 8 out of 64 was the hardest part."
---

A writeup of "Dead Air", a misc challenge from BSides Algiers 2k26 CTF. I find and read a covert channel that carries data in frame gaps, hidden among a slow-header attack.

> A city signal gateway received 64 slow HTTP connections in about a minute. Nothing went down, so the incident was closed as a failed slow-header attack. Some of those connections were never part of an attack. Recover the phrase they carried.

- Connection: none (solvable with the files only)
- Files: `capture.pcap` (709245 bytes), `BRIEF.md`
- Tags: network, stega
- Flag: `shellmates{th3_g4ps_sp34k_l0ud3r_th4n_th3_b1ts}`
  - The traffic only gave the inner part, `th3_g4ps_sp34k_l0ud3r_th4n_th3_b1ts`. The challenge says "recover the phrase", so wrapping it in `shellmates{}` is a guess.

## First look

The key points of `BRIEF.md`:

```
`capture.pcap` was taken on the gateway, 192.0.2.80, port 80.

The slow clients all run the same software and ask for the same thing. Compare them anyway.
```

As references, it lists the HTTP/2 RFC 9113 (sections 4.3 and 6.10), a paper on slow DoS attacks, and a paper on covert timing channels.

Reading the pcap, there are 104 TCP connections. They split into 2 groups by peer address.

| Source | Count | Content |
|---|---|---|
| `198.51.100.x` | 40 | Normal HTTP/1.1 (`GET /v1/status` and so on). Ends in 0.2 to 0.6 seconds |
| `203.0.113.20` to `35` | 64 | HTTP/2. About 2 seconds each, 43 small packets from the client |

The "64 slow connections" in the challenge text are the latter.

Contents of one slow connection (reading its HTTP/2 frames):

- 4 requests (streams 1, 3, 5, 7).
- Each request is split into 1 `HEADERS` frame and 9 `CONTINUATION` frames. `CONTINUATION` is a frame that sends "the rest of the headers" (RFC 9113 section 6.10). Sending the headers 6 bytes at a time, with gaps, keeps the server waiting. This is the "slow-header attack".
- Joining the headers and decoding them with HPACK (HTTP/2 header compression) gives:

```
:method GET / :scheme http / :authority signals.city.example
:path /v1/intersections / user-agent signal-sync/2.1 / x-row-index 03
```

## Analysis

- The content is almost the same across all 64. Only the `x-row-index` value differs: 8 values from `00` to `07`, 8 connections each.
- If the content is the same, the only place for data is "time". The references also point to covert timing channels. The title, Dead Air (silent time), hints at it too.
- The attack connections should pick frame gaps at random. The covert connections should use "a fixed number of levels". Comparing the gap distributions should tell them apart.

## Solution

1. **Extract the gaps.** For each connection, list the time differences (ms) between packets sent by the client. Each request looks like this:
   - `HEADERS` → first `CONTINUATION`: always 50ms (fixed)
   - Between `CONTINUATION` frames: 8 gaps (these vary)
   - Last `CONTINUATION` → next `HEADERS`: 82 to 148ms (includes waiting for the server's reply)

   The 8 varying gaps × 4 requests = 32 values form the "gap sequence" of that connection.
2. **Compare the min and max per connection.** 56 of the 64 stay within a min of 15.0ms or more and a max of 65.1ms or less (uniform random from 15 to 65ms). Only the remaining 8 show values around 12ms or around 67ms.
3. **Count the gaps of those 8 in 1ms bins.** They split into 4 peaks.

   | Peak | Range | Symbol |
   |---|---|---|
   | 1 | 11 to 22ms | 0 |
   | 2 | 26 to 37ms | 1 |
   | 3 | 42 to 53ms | 2 |
   | 4 | 56 to 68ms | 3 |

   There is nothing between the peaks (23 to 25, 38 to 41, 54 to 55ms). With 4 levels, one gap carries 2 bits. The width of each peak is jitter to blend in with the attack connections.
4. **Decide the order.** The 8 connections had `x-row-index` `00` to `07`, one each. I treated this as the row number and stacked them from the top. This gives a table of 8 rows × 32 columns.
5. **Decide the reading direction.** Reading each row left to right did not give text. **Reading each column top to bottom** gives meaning. One column is 8 symbols = 16 bits = 2 bytes.
   - Column 0: `2,2,1,1,1,1,2,2` → `10 10 01 01 01 01 10 10` → `A5 5A` (a value often used as a marker)
   - Column 1: `0,0,0,0,0,2,0,3` → `00 23` → length 35
   - Column 2: `1,3,1,0,1,2,2,0` → `74 68` → `th`
6. **Read the frame.** In order: `A5 5A` (2-byte marker), length (2 bytes), 35-byte body, CRC32 (4 bytes). The rest is padding. The CRC32 of the body matched the stored value.

## Script highlights and results

Scripts:

- `p.py` … reads the pcap by hand and groups packets per connection (no external tools)
- `q3.py` … lists the HTTP/2 frames and shows the content differences between connections
- `q5.py` … shows the min, max, and distribution of gaps per connection
- `q6.py` … lists the gaps of the 8 connections and counts them in 1ms bins
- `solve.py` … picks the 8 connections, turns them into symbols, reads them vertically, and checks the frame

From the `q5.py` output (from left: connection number, raw `x-row-index` value, stats):

```
 0 033f mean 40.1 sd 14.8 min 15.0 max 64.1 ...
 1 00bf mean 43.1 sd 11.7 min 21.5 max 64.3 ...
...
14 00bf mean 32.8 sd 14.5 min 12.2 max 61.0 ...
52 033f mean 37.8 sd 20.6 min 12.1 max 67.2 ...
```

The `q6.py` output (gaps of the 8 connections in ms; the first value in each line is the connection number, followed by 32 gaps):

```
50 52 21 33 19 35 32 35 35 22 31 20 27 30 30 14 30 33 35 13 30 44 13 30 59 20 14 18 58 49 31 29 30
12 42 19 64 68 53 61 34 62 63 28 65 51 61 64 59 28 48 32 64 67 51 30 28 45 33 44 20 64 21 63 31 60
14 27 17 36 17 34 21 59 22 32 59 20 36 12 36 33 61 43 59 22 14 53 18 33 22 49 30 21 29 19 46 49 21
52 29 19 16 67 62 15 61 16 21 62 22 15 45 20 15 65 22 60 33 63 27 64 17 12 58 17 67 66 28 34 30 61
25 28 22 30 28 21 36 38 21 30 32 36 13 35 28 29 35 21 32 37 61 46 17 34 64 16 15 65 43 61 15 49 16
20 37 50 52 28 61 59 68 58 52 43 57 61 34 46 52 62 64 51 67 68 65 23 29 23 14 61 12 44 50 19 22 33
53 48 16 43 64 31 18 19 17 49 65 31 17 62 45 64 37 15 22 35 60 35 67 30 34 64 63 16 19 29 37 42 53
36 48 63 22 66 22 59 64 60 66 18 35 68 65 19 47 16 65 48 21 42 47 33 52 53 64 19 53 20 62 50 64 48
```

Key parts of `solve.py`:

```python
if min(gg) < 14.5 or max(gg) > 65.5:        # pick only connections that go outside 15-65ms
    rows[row] = (i, gg)
...
s = ''.join(str(0 if x < 24 else 1 if x < 40 else 2 if x < 55 else 3) for x in gg)
...
for c in range(32):                          # per column, stack 2 bits at a time from the top row
    v = 0
    for r in range(8): v = v * 4 + int(S[r][c])
    o += v.to_bytes(2, 'big')
```

Output (the 4 digits on the left are the `x-row-index` values `00` to `07` still in HPACK-compressed form):

```
003f conn 50 20101111010111011101201300032111
007f conn 12 20332313313233312133211212030313
00bf conn 14 10101030130101132300201021010220
033f conn 52 10033030030020030313130030331113
035f conn 25 10110110111011110113201300323020
037f conn 20 12213333223312233233301003022001
039f conn 53 20231000231032310013131133001122
03bf conn 36 23030333301330203202212230203232
a55a00237468335f673470735f737033346b5f6c30756433725f7468346e5f7468335f62317473fea9b6130d5456e0c61b0f243c03c2f7a081e77906598b731a
magic a55a len 35 body b'th3_g4ps_sp34k_l0ud3r_th4n_th3_b1ts' crc fea9b613 calc fea9b613
```

## Where I got stuck / takeaways

- **I was stuck on the reading direction for a long time.** I read each row left to right and brute-forced 24 symbol mappings, bit order, 7-bit characters, differences, and more, but none gave text.
- I got out when I noticed the symbol bias varied by row (some rows had many 0s and 1s, some many 3s), and looked at column 0 vertically. The symmetric sequence `2,2,1,1,1,1,2,2` became `A5 5A`. The header name is `x-row-index` (row number), so reading it as a table, top to bottom, was the natural way.
- Mean and standard deviation make the 8 hard to spot. Looking at the **min and max** made it obvious right away. The attack's random gaps stay strictly within 15 to 65ms, but the covert channel spills outside because of the added jitter.
- Even without pcap tools (tshark and so on), the pcap format is simple enough to read in a few dozen lines. Only HPACK has a large table, so I used a library (`hpack`).
- A CRC was attached at the end, so I could confirm on my own that my reading was correct.
