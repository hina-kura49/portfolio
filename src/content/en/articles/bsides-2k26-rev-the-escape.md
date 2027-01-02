---
title: "Collect the keys added en route | BSides Algiers 2k26 TheEscape writeup"
summary: "A pygame car game with source. I found that the AES-GCM key depends only on the values at 4 points, not on how you drive, then rebuilt the key without playing and decrypted the flag."
comment: "If the key doesn't depend on how you drive, you don't have to play. I kind of like solving a game challenge without playing the game."
---

A writeup of "TheEscape", a warmup challenge from BSides Algiers 2k26 CTF. I rebuild the decryption key from the source without playing the game.

> Hey, Rockey, I hope you know how to drive. The cops are on our tail.
> Get us to the dock before they catch us.
> Download the source and follow README.md to play.

- Connection: none (solved with the files only)
- Files: `TheEscape.zip` (`game.py`, `dock.map`, `README.md`, font and sound files)
- Tags: rev, warmup, python, pygame, aes-gcm, key reconstruction
- Flag: `shellmates{n0_r04dbl0ck_st0ps_th3_cr3w}`

## First look

A pygame car game where you escape police cars and drive to the port (Dock 4). The end of the README says:

> Reach the dock exit to read the crew's radio message. The source is yours if the road gives you trouble.

That means "read the source if driving is hard", so I read `game.py` without running the game. Searching for `flag` finds the code that runs when you reach the goal.

```python
if self.distance >= EXIT_AT:
    cipher = AES.new(bytes(self.radio_key), AES.MODE_GCM, nonce=NONCE)
    self.flag = cipher.decrypt_and_verify(MESSAGE, MAC).decode()
```

The flag is encrypted with AES-GCM (encryption with tamper detection). The ciphertext, nonce, and verification value are written in the source.

```python
NONCE = bytes.fromhex("09d18e85ac819bb7d61b59ea")
MESSAGE = bytes.fromhex("22597ff779f847e7e3124e86de59f41242a5569b09ccebb970ead9a6885b2dc4a2a171cbb3edbb")
MAC = bytes.fromhex("ff41814158f595d082bb91be17d81616")
```

Only the key `radio_key` is missing.

`dock.map` is a 12-character × 5-line map, with walls (`#`) on line 3.

```
............
............
####.#######
............
............
```

## Analysis

I traced how the key is built. There are 4 points (mileposts) along the road, and each time you pass one, 4 bytes are added to the key.

```python
# Mileposts in outbound driving order. The radio transmits four bytes at each one.
CAMERAS = (
    (440, "DINER", "f3a9734c"),
    (1180, "ARCADE", "4f539024"),
    (1970, "MOTEL", "2ddc4d70"),
    (2770, "DOCKS", "e7480790"),
)

def receive(packet, milepost, channel):
    fragment = bytearray()
    for byte in bytes.fromhex(packet):
        value = byte ^ channel
        fragment.append(value)
        channel = (value + milepost) & 255
    return fragment, channel
```

```python
while self.camera < len(CAMERAS) and self.distance >= CAMERAS[self.camera][0]:
    mile, _, packet = CAMERAS[self.camera]
    fragment, self.channel = receive(packet, mile, self.channel)
    self.radio_key.extend(fragment)
```

I found the initial value of `channel` with `grep -n channel game.py`.

```
95:        self.channel = 0x6d
```

Only the `CAMERAS` values and the initial `channel` go into the key. **Steering, speed, number of crashes, and the map walls do not affect the key.** If you pass the 4 points in order, you always get the same 16 bytes. So you can build the key locally without driving.

## Solution

### 1. Rebuild the key

Copy the `receive` logic as is and pass the 4 points in order.

```python
def run(ch):
    key = bytearray()
    for mile, pkt in CAMERAS:
        for b in bytes.fromhex(pkt):
            v = b ^ ch; key.append(v); ch = (v + mile) & 255
    return bytes(key)
```

### 2. Decrypt

I installed the crypto library (pycryptodome) in a virtual environment (venv). I put my own script in a different place from the distributed files and ran it there.

```python
ch0 = 0x6d
k = run(ch0)
print(hex(ch0), k.hex(), AES.new(k, AES.MODE_GCM, nonce=NONCE).decrypt_and_verify(MESSAGE, MAC).decode())
```

`decrypt_and_verify` raises an exception if the key is wrong. If it passes, the key is correct.

## Result

```
$ python -I solve.py
0x6d 9effc430a7103cfcb5bb20a2b3cd98fa shellmates{n0_r04dbl0ck_st0ps_th3_cr3w}
```

From left to right: the initial `channel`, the rebuilt key (16 bytes), and the decrypted text.

## Where I got stuck

- My local Python did not have the crypto library (`No module named 'Crypto'`). I created a venv and installed `pycryptodome`.
- I thought the walls in `dock.map` might hide some trick, but they do not appear in the key calculation. They are obstacles in the game and had nothing to do with the solve. The README note "press R to reload the map" is also just for a way of playing where you edit the map, remove the walls, and drive.

## Takeaways

- For a game with source, read backward from "the line that prints the flag" before playing. If you see what the needed value (the key here) depends on, you know whether you need to play at all.
- If the key does not depend on what you do, you only need to extract and rerun that calculation.
- With authenticated encryption (GCM), a successful decryption itself confirms that the key is right.
