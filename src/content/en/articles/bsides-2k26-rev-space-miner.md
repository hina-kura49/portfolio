---
title: "Reporting a score without mining | BSides Algiers 2k26 Space Miner writeup"
summary: "A game where mining 1000 asteroids wins. From the disassembly I saw that it just reports the score to a server, so I sent the same HTTP requests with curl, without running the game, and got the flag."
comment: "If the game just reports your score to the server, you can win without mining. A classic example of why you can't trust what the client says."
---

A writeup of "Space Miner", a reverse challenge from BSides Algiers 2k26 CTF. Only the game side counts the score, so you just imitate its report.

> Deep-space mining shift

- Connection: not given in the description. `http://reverse-spaceminer.challenges.bsides.shellmates.club:11500` is embedded in the binary
- Files: `dist.zip` (`spaceminer` = x86-64 ELF, PIE, stripped, 228KB, plus `LICENSE`)
- Tags: reverse, game, glfw, http, client-side-trust
- Flag: `shellmates{m1n3_1000_1s_just_4_sugg3st10n}`

I never ran the game. I read the disassembly (machine code turned back into a list of instructions) and sent what the game sends to the server by hand.

## First look

`LICENSE` is MIT, and the copyright holder is James William Fletcher. Since the files deliberately include a license, I guessed there is a public original game and this is a modified version of it (I did not compare it with the original code).

`objdump -p` shows the libraries it uses: `libglfw.so.3`, `libm.so.6`, and `libc.so.6`. `strings` shows the controls and the goal.

```
Space Miner | Mission complete | %s
Space Miner | %s | Fuel %u | Speed %.2f | Mined %u
Q = Mine nearby asteroids
MINE 1000 TO WIN
MISSION COMPLETE
```

Mining 1000 prints something with `%s`. But the list of imported functions includes some a game should not need.

```
getaddrinfo  socket  connect  send  recv  poll  getenv  strstr
```

It talks over the network. Looking at the end of `.rodata` (where strings and similar data live) with `xxd -s 0x34540 -l 0x240`, everything was there.

```
SPACEMINER_SERVER
http://
Authorization: Bearer %s\r\n
/token   GET
score=%u   /score   POST
flag
UPLINK: STANDBY / READY / OK / LOST / DENIED
http://reverse-spaceminer.challenges.bsides.shellmates.club:11500
%s %s HTTP/1.1\r\nHost: %s:%s\r\nUser-Agent: SpaceMiner\r\nAccept: application/json\r\n%sConnection: close\r\n…
```

## Analysis

The flag is not in the file. The game tells the server "I mined 1000", and the server returns the flag. Only the game side counts the score, so **you can skip mining and send the same kind of report yourself**. What is left is to check whether the request is signed or encrypted.

## Solution

### 1. Find the network functions

After `objdump -d --no-show-raw-insn spaceminer > dis.asm`, look for calls through the PLT (the entry points for calling external functions).

```
$ grep -n call dis.asm | grep 'addrinfo\|socket\|connect\|getenv\|strstr'
f51f: callq <strstr@plt>
f633: callq <getenv@plt>
f75b: callq <getaddrinfo@plt>
f7a0: callq <socket@plt>
f7e3: callq <connect@plt>
```

The network code was grouped at `0xf340` to `0xfda6`, added after the original game code.

### 2. What each function does

| Address | Role |
|---|---|
| `0xf600` | Sends one HTTP request and returns the status code (such as 200) and the body. First checks `getenv("SPACEMINER_SERVER")`, and uses the embedded URL if it is not set |
| `0xf4e0` | Extracts the value of `"name": "value"` from the returned JSON (finds `"%s"` with `strstr`, follows `:` and `"`, then `memcpy`) |
| `0xfc70` | Sends `GET /token`, and on 200 takes the `token` value |
| `0xfcf0` | Builds `score=%u`, sends `POST /score`, and on 200 takes the `flag` value |
| `0xf410` | A watcher called every frame. When the conditions are met, it calls `0xfcf0` |

Inside `0xfc70` (I matched the string addresses of the arguments against the `xxd` output):

```
fc7a: leaq 0x24915(%rip), %rsi   # 0x34596  "/token"
fc85: leaq 0x24911(%rip), %rdi   # 0x3459d  "GET"
fc99: callq 0xf600
fc9e: cmpl $0xc8, %eax           ← is it 200
fcab: leaq 0x248e5(%rip), %rsi   # 0x34597  "token" (reuses "/token" from 1 character later)
fcb5: callq 0xf4e0
```

Inside `0xfcf0`:

```
fd06: leaq 0x24894(%rip), %rdx   # 0x345a1  "score=%u"
fd26: callq snprintf
fd34: leaq 0x2486f(%rip), %rsi   # 0x345aa  "/score"
fd3b: leaq 0x2486f(%rip), %rdi   # 0x345b1  "POST"
fd42: callq 0xf600
fd4b: cmpl $0xc8, %eax
fd58: leaq 0x24857(%rip), %rsi   # 0x345b6  "flag"
fd62: callq 0xf4e0
```

`score=%u` is sent exactly as `snprintf` builds it. The token is also just the received string placed into `Authorization: Bearer %s`. **There is no signing and no encryption.**

### 3. When it sends

The watcher `0xf410`:

```
f431: cmpl $0x3e7, %r12d         ← do nothing if the score is 999 or less (send at 1000 or more)
f441: subq 0x2e4ad18(%rip), %rax ← current time − time of the last attempt
f448: cmpq $0x9, %rax            ← do nothing if 9 seconds or less (try every 10 seconds)
f49e: callq 0xfcf0               ← send the score
f4a7: cmpl $-0x2, %eax           ← if rejected, drop the token and get a new one
f4d0: movl $0x1, (%rbx)          ← success. The returned string is at (%rbx)+4
```

The caller (`0x3904`) passes the 16-bit number at `0x38308` as the score (it is compared with 1000, so I took it to be the mined count). Looking at where the returned string's buffer (`0x2e588e4`) is used, I found nothing like decryption. I read it as being shown as-is in the title's `Mission complete | %s` and so on (I did not check this on screen).

### 4. Sending by hand

Send two requests with `curl`, using the same headers as the game (`User-Agent: SpaceMiner`, `Accept: application/json`). The game gets the token when it starts and sends after mining is done, so sending right after getting the token might look suspicious. To be safe, I waited 15 seconds.

```
$ curl -A SpaceMiner -H 'Accept: application/json' \
    http://reverse-spaceminer.challenges.bsides.shellmates.club:11500/token
{"token": "<about 120 hex characters>"}

(wait 15 seconds)

$ curl -A SpaceMiner -H 'Accept: application/json' \
    -H 'Authorization: Bearer <token>' -d 'score=1000' \
    http://reverse-spaceminer.challenges.bsides.shellmates.club:11500/score
{"flag": "shellmates{m1n3_1000_1s_just_4_sugg3st10n}"}
```

With `-d`, `curl` switches to `POST` and adds `Content-Type: application/x-www-form-urlencoded`. This matches what the game sends.

## Output

The first try returned 200 and I got the flag.

```
{"flag": "shellmates{m1n3_1000_1s_just_4_sugg3st10n}"}
```

The server identifies itself as `SpaceMinerMission/1.0 Python/3.12.16`. The flag text says "mine 1000 is just a suggestion".

## Pitfalls

- The description gives no connection target, so at first I assumed "the flag is hidden in the file" and searched strings and data. Seeing `socket` and `getaddrinfo` imported made me change direction.
- Whether a wait is needed cannot be told from the file (it is on the server side). I used the game's 10-second interval as a guide and waited a bit longer, 15 seconds. I did not test what happens without waiting, or with a score below 1000.
- Most of the 228KB is 3D model and image data (`.rodata` is 0x24780 bytes). The code worth reading was only about 0xa70 bytes at the end.

## Takeaways

- Look at the list of imported functions first. An "out-of-place function", like `socket` in a game, is the way in.
- When there is a public original, you only need to read the added parts. Here the network functions were grouped at the end of the code.
- A design where the client counts the score and reports it to the server breaks as soon as you imitate the report. To defend it, the server has to verify what happened in the game.
- The target can be changed with an environment variable (`SPACEMINER_SERVER`), so another option was to run a fake server locally and watch what the game sends.
