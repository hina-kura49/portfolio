---
title: "A leak in the CAM lamp field | BSides Algiers 2k26 GTA VIIX writeup"
summary: "A challenge where you find the record of sent CAMs in a memory dump of a V2X vehicle client and decode them as UPER. The flag was leaked through the low 4 bits of the lamp state field."
comment: "Leaking data by hiding it in the field for a car's lights is such a fun idea. Reading UPER by hand was pretty rough, though."
---

A writeup of "Grand Theft Auto VIIX", a forensics challenge from BSides Algiers 2k26 CTF. From a memory dump with no executable, I dug out the messages (CAMs) the car sent and read the data hidden in the lamp field.

> Our V2X misbehaviour detection system flagged unusual lamp behaviour from one of the vehicles on the network. We suspect that vehicle is compromised and is leaking data off the fleet. We dumped the memory of its V2X client process, together with the process log. Find what is being leaked.
> The dump is from a 64-bit Linux x86-64 process. The executable is not included and neither are its symbols. The vehicle was not alone on the network and other stations were transmitting.

- Connection: none (solvable from the files alone)
- Files: `v2x-client.core` (4304712 bytes, a process memory dump), `v2x-client.log` (1226 lines)
- Tags: none
- Flag: `shellmates{gr4nd_th3ft_4ut0_thr0ugh_th3_3xt3r10r_l1ghts_R3SP3CT+}`

## First look

V2X is a system where cars broadcast their position and speed to each other over radio. A car sends a message called a CAM (Cooperative Awareness Message) every 0.1 seconds.

The log, excluding the receive lines:

```
[main ] v2x-client 4.2.1 (vanetza 12eb84d) starting
[asn1 ] codec uper, modules EN302637-2v141-CAM, TS102894-2v131-CDD
[sec  ] authorisation ticket pool loaded: 7 tickets
[vndr ] aux-telemetry 0.4.1 attached (profile 1, channel aux0)
[vndr ] aux-telemetry: parameter source /opt/mta/etc/aux.d/profile.bin opened, source removed
[cam  ] CA basic service started: station ID 2040966425, station type 5, T_GenCam 100 ms
...
[sec  ] authorisation ticket rotated (pool index 1), station ID reassigned by pseudonym manager
(the same line up to pool index 6, 6 times, about every 200 lines)
```

What this tells us:

- The CAM format is EN 302 637-2 v1.4.1, encoded as UPER (a format that packs data bit by bit).
- The car's own station ID (its name tag) starts as `2040966425`. It changes 6 times along the way (a mechanism that swaps name tags to avoid tracking; pseudonym = alias).
- An add-on part called `aux-telemetry` is attached. Suspicious.
- The other 1212 lines are `received packet from 02:1a:9c:40:11:2x`, received from 5 other cars.

Picking strings from the heap (the area the program uses dynamically) in the memory dump turns up descriptions of the startup settings.

```
Retained transmit slots.                  → tx-ring
Transmit slots keeping a decoded copy.    → decoded-retain
Awareness table slots.                    → rx-cache
Auxiliary parameter source.               → aux-profile
```

`tx-ring` is "a ring that keeps sent CAMs". If it survives, we can see what this car sent.

## Analysis

- The description says "unusual lamp behaviour". A CAM has a field called `exteriorLights` (the state of the exterior lamps, 8 bits). My guess was that data is being placed there a little at a time and leaked out.
- The leaker is this car itself. So what matters is not "received CAMs" but "**the CAMs it sent**".
- The name tag changes partway, so following the station ID breaks the trail. Reading the transmit ring in order keeps it connected.

## Solution

1. **Read the memory dump's map.** Reading the ELF program headers shows 61 regions. Right after the executable's data region, the writable region at address `0x55f3b5716000` with size `0x52000` is the heap. In the file it starts at `0x58dd0`. I cut it out into `heap.bin`.
2. **Find the transmit records.** Looking over the heap's strings, the 4 characters `POxa` appeared 111 times, every 0x38 bytes. Viewing the area around them in hex showed records of the same shape lined up.

   ```
   +0x00  8 bytes  time (looks like nanoseconds; grows by about 100,000,000)
   +0x08  4 bytes  sequence number (0x6f, 0x70, 0x71 … increasing by 1)
   +0x0c  4 bytes  station ID ("POxa" = 0x61784f50 = 1635274576)
   +0x10  2 bytes  generation time delta (grows by 100)
   +0x12  1 byte   length
   +0x18  8 bytes  address of the data start
   +0x20  8 bytes  address of the data end
   +0x28  8 bytes  address of the end of the allocated area
   +0x30  8 bytes  0
   ```

   "end − start" equals "length". All addresses point inside the heap. Searching the whole heap with these conditions found 634 records (sequence numbers 40 to 673).
3. **Decode the CAMs.** The data each record points to starts with `02 02`. After CAM version 2 and type 2 (CAM), 4 bytes of station ID follow. I read the rest one bit at a time according to UPER rules.
   - The basic part (vehicle type, latitude, longitude, altitude, etc.) is 132 bits.
   - The high-frequency part (heading, speed, acceleration, etc.).
   - The low-frequency part: role 4 bits, **`exteriorLights` 8 bits**, and 0 to 40 path points.
   
   For all 634 records, the gap between where decoding ended and the actual length was 0 to 7 bits (padding to a byte boundary), so the decoding is correct. The latitude and longitude are also near the startup setting (53.1066, 8.7279) and move a little at a time.
4. **Line up the lamp field.** The high 4 bits of `exteriorLights` are always `1000` (low beam on). **The low 4 bits change with each record.** In sequence-number order they read `5 f 7 4 6 8 3 3 6 6 7 4 …`. Pairing them gives `5f 74 68 33 66 74` = `_th3ft`. Each record leaks 4 bits.
5. **Find the frame.** `AA 55 01 41` appears repeatedly in the sequence. `AA 55` is a marker, `01` looks like a version, and `41` = 65 is the length. The next 65 bytes are the body, and the last 2 bytes are a CRC16. Computing the CRC16 (CCITT, initial value `0xffff`) over the whole frame (from the marker through the body) matched the stored `9cbe`. The same frame is sent repeatedly.
6. **Check the other cars.** I decoded the received CAMs left in the heap (5 cars, excluding the car's own 7 name tags) the same way. `exteriorLights` was always `0x80`, with no change. Only this car is leaking.

## Script highlights and output

Scripts:

- `a.py` … lists the ELF regions and which file is mapped where
- `ring.py` … searches the heap for transmit records
- `cam.py` … decodes CAMs as UPER and writes a list to `cams.txt`
- `lights.py` … lines up the low 4 bits of the lamps and checks the frame and CRC

The key part of `ring.py` (keep only things that match the record shape):

```python
ts,seq,sid,gdt,ln,b,e,c,z=struct.unpack_from('<QIIHB5xQQQQ',d,o)
if z==0 and B<=b<e<=c<B+len(d) and e-b==ln and 0<ln<200 and c-b<4096:
    recs.append(...)
```

Part of the output of `cam.py` (`cams.txt`). From the left: sequence number, time, station ID, generation time delta, …, latitude, longitude, heading, speed, role, **lamps (binary)**, number of path points, bits read, total bits:

```
41 179110140706160 2040966425 37655 (0, 1, 0, 0, 0, 0, 0) 64 531072845 87282997 188 1958 0 10000101 4 624 624
42 179110240751696 2040966425 37755 (0, 1, 0, 0, 0, 0, 0) 64 531073011 87283093 190 1960 0 10001111 4 624 624
43 179110340879484 2040966425 37855 (0, 1, 0, 0, 0, 0, 0) 64 531073177 87283190 194 1961 0 10000111 4 624 624
44 179110440862553 2040966425 37955 (0, 1, 0, 0, 0, 0, 0) 64 531073343 87283289 198 1959 0 10000100 4 624 624
45 179110540939162 2040966425 38055 (0, 1, 0, 0, 0, 0, 0) 64 531073508 87283390 202 1956 0 10000110 4 624 624
```

Record count per station ID (they change in order from the top; 7 name tags):

```
  70 2040966425
 110 1635274576
 110 1208028493
 110 1044179758
 110 1017119308
 110 1070671262
  14 1347842283
```

Output of `lights.py`:

```
frame at nibble 103 len 65
b'shellmates{gr4nd_th3ft_4ut0_thr0ugh_th3_3xt3r10r_l1ghts_R3SP3CT+}'
crc 9cbe calc 9cbe
```

## Pitfalls and takeaways

- **I got the UPER decoding wrong once.** I read the curvature field as 16 bits, and decoding ran past the end of the data. The CAMs in this challenge use an older definition (TS 102 894-2 v1.3.1, written on line 2 of the log), where the range is −1023 to 1023 in 11 bits. After fixing that, every record decoded exactly. Do not skip over the version numbers in the log.
- You can check whether the decoding is right by "does decoding stop just before the actual length?". In UPER, being off by one bit breaks everything after it, so this check works well.
- Even without the executable, if records of the same shape are lined up in the heap, you can infer the layout from the relationships between addresses, lengths, and sequence numbers.
- Only the record with sequence number 40 had a time jump (the seam of the ring, in the middle of being overwritten). The first frame's marker comes after it, so it had no effect.
- Only 634 records of the transmit ring remain, but the same frame is sent repeatedly, so one full cycle (65 bytes + 6 bytes of frame = 142 records) is enough.
- The flag was not left as a plain string anywhere in the memory dump.
