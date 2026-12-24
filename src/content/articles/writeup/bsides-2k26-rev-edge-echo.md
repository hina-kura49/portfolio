---
title: "XOR で隠した中身を取り出して読む｜BSides Algiers 2k26 Edge_echo writeup"
slug: bsides-2k26-rev-edge-echo
date: 2026-12-19
kind: writeup
field: security
summary: "Edge に機械語を注入する Windows の exe の問題。exe は動かさず、XOR で隠された中身を取り出して逆アセンブルし、xorshift32 と RC4 を順に戻してフラグを出すまでの記録。"
comment: "exe は動かさずに、中身を取り出して読むだけで解く。xorshift32 と RC4 を順にはがしていくのは、玉ねぎむいてる気分だった。"
draft: true
status: "⏳ 2027/01/07 公開予定"
queue: 18
---

BSides Algiers 2k26 CTF の reverse の問題「Edge_echo」の writeup。ほかのプロセスに注入される機械語を取り出して、動かさずに読む。

> A strange module has started speaking through Microsoft Edge. Find out what it says.

- 接続先: なし（手元で完結）
- 配布物: `edge_echo.exe`（PE32+ x86-64 のコンソール、30KB、strip 済み）
- タグ: reverse, windows, process-injection, shellcode, xor, xorshift, rc4
- フラグ: `shellmates{3dg3_3ch03s_p0st_1337}`

Windows の実機は使わず、exe は一度も動かしていない。逆アセンブル（機械語を命令の並びに戻すこと）を読むだけで解いた。

## 最初に見たもの

`strings` を掛けると、`r` ばかりの長い行が出てくる。

```
rrrrrrrrrrrrrrrr
OzSrrr
rrs7C
...
rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr…
```

ふつうのプログラムは 0 のバイトが多い。それが全部 `r`（0x72）になっているのは、**中身が 0x72 で XOR されている**しるし（0 ^ 0x72 = 0x72）。

区画の大きさ（`objdump -h`）も偏っている。

```
.text   0x3a0     ← コードは 928 バイトしかない
.rdata  0x5230    ← データが 21KB
```

読み込む関数（`objdump -p`）は、ほかのプロセスに入り込むときの定番の組み合わせ。

```
CreateToolhelp32Snapshot / Process32First / Process32Next   ← プロセスの一覧
OpenProcess / VirtualAllocEx / WriteProcessMemory / VirtualProtectEx
CreateRemoteThread / WaitForSingleObject
```

## 見立て

exe の本体は「運び役」で、本当の中身は `.rdata` に XOR で隠してある。これを Edge（`msedge.exe`）に書き込んで動かす作り。だから、XOR を外して中身のほうを読めばよい。

## 解き方

### 1. 運び役を読む

`objdump -d --no-show-raw-insn edge_echo.exe` の先頭の関数（`0x140001020`）。

```
14000105a: movdqu 0xf9e(%rip), %xmm1      # 0x140002000   ← 鍵 16 バイト
140001064: leaq   0xfc5(%rip), %rdx       # 0x140002030   ← 隠してある中身
140001070: movdqu (%rdx,%rax), %xmm0
140001075: pxor   %xmm1, %xmm0                            ← XOR
140001079: movups %xmm0, (%rbx,%rax)
140001081: cmpq   $0x51e0, %rax                           ← 長さ 0x51e0
...
1400010cf: leaq   0x614a(%rip), %r15      # 0x140007220   ← 比べる名前
...
14000123e: leaq   0x254(%rdx), %r9                        ← 開始位置は先頭 + 0x254
140001261: callq  *0x8e41(%rip)           # CreateRemoteThread
```

読み取れること:

- `.rdata` の先頭（`0x140002000`）の 16 バイトが鍵、`0x140002030` からの `0x51e0` バイトが中身。
- プロセスの一覧から、名前が `0x140007220` の文字列と同じものを探す。
- 見つけたら、相手の中に場所を取り（`VirtualAllocEx`）、中身を書き（`WriteProcessMemory`）、実行できるようにして（`VirtualProtectEx`）、**先頭 + 0x254** から動かす（`CreateRemoteThread`）。

### 2. 中身を取り出す

PE のヘッダーから `.rdata` のファイル上の位置を引いて、鍵で XOR するだけ（`dump.py`）。

```python
key = d[raw:raw+16]
sc  = bytes(d[raw+0x30+i] ^ key[i % 16] for i in range(0x51e0))
```

```
$ python3 -I dump.py edge_echo.exe sc.bin
72727272727272727272727272727272
b'msedge.exe\x00\x00\x00\x00\x00\x00'
```

鍵は見立てどおり全部 0x72、探す相手は `msedge.exe`。

### 3. 中身の文字列を見る

`strings -t x sc.bin` の末尾に手がかりが並ぶ。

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

「RC4（鍵から乱数の列を作って XOR する暗号）の鍵とフラグを、`POST` という形で送る」と読める。その直後に、文字にならないかたまりがある。

```
$ xxd -s 0x51a0 -l 0x38 sc.bin
000051a0: 4545 4331 0d00 2100 c344 743a 3196 6be6  EEC1..!..Dt:1.k.
000051b0: 02b7 c471 f0e5 9d0e a792 f387 3447 710c  ...q........4Gq.
000051c0: b561 5c09 6055 4435 b717 45ee fb9f 2c69  .a\.`UD5..E...,i
000051d0: a828 b5eb f162 b9ac                      .(...b..
```

`EEC1` という印のあとの `0d 00` と `21 00` は 13 と 33。フラグの形 `shellmates{…}` で 33 文字はありそうな長さなので、「鍵 13 バイト・フラグ 33 バイト」と当たりを付けた。`0x51ac` から数えると 13 + 33 = 46 バイトでちょうどかたまりが終わる。

### 4. かたまりを戻す処理を探す

中身は生の機械語なので、capstone（逆アセンブル用の Python ライブラリ）で読んだ（`dis.py`）。開始位置 `0x254` の関数の中で、`0x51a8` を指している所を探すと、ここに当たる。番地は「次の命令の番地 + 書いてある数」で出す（`0x7f5 + 0x49b3 = 0x51a8`、`0x7fc + 0x49b0 = 0x51ac`）。

```
0x7ee lea rcx, [rip + 0x49b3]     ; rcx = 0x51a8
0x7f5 lea r8,  [rip + 0x49b0]     ; r8  = 0x51ac
0x7fc call 0                      ; 0 番地の関数は mov eax,[rcx]; ret → eax = 種（4 バイト）
0x801 xor ecx, ecx
0x803 mov edx, eax
0x805 shl edx, 0xd                ; x ^= x << 13
0x808 xor eax, edx
0x80c shr edx, 0x11               ; x ^= x >> 17
0x80f xor edx, eax
0x813 shl eax, 5                  ; x ^= x << 5
0x816 xor eax, edx
0x818 mov dl, byte ptr [r8 + rcx]
0x81c ror dl, 3                   ; 右に 3 ビット回す
0x81f sub edx, ecx                ; 何番目かを引く
0x821 xor edx, eax                ; 乱数の下位 1 バイトと XOR
0x823 mov byte ptr [rdi + rcx], dl
0x829 cmp rcx, 0x2e               ; 46 バイトぶん
```

シフトが 13・17・5 なので、xorshift32（XOR とシフトだけで作る簡単な乱数）。1 バイトごとに乱数を 1 つ進めて、

```
out[i] = (ror8(data[i], 3) - i) ^ (x の下位 8 ビット)
```

- 種: `0x51a8` の 4 バイト（`c3 44 74 3a` = `0x3a7444c3`）
- data: `0x51ac` からの 46 バイト

### 5. 戻したあとの使われ方

続きを読むと、戻した 46 バイトは 2 つに分けて使われている。

- `0x839`〜`0x869`: `POST rc4_key:`（13 バイト）のあとに `out` の先頭 13 バイトと改行を付ける（合わせて 0x1b = 27 バイト）。
- `0x87b`〜`0x8e3`: `POST rc4_flag:`（14 バイト）のあとに、`out` の 13 バイト目からの 33 バイトを `0123456789abcdef` の表で 16 進の文字にして付ける（合わせて 0x51 = 81 バイト）。

つまり先頭 13 バイトが RC4 の鍵、残り 33 バイトが RC4 で暗号化されたフラグ。当たりを付けた長さと合った。

そのあと `127.0.0.1` の 31337 番につないで、この 2 つを送っている（`0x9b4` の `0x100007f697a0002` が、アドレスの種類 2・ポート `0x7a69` = 31337・`127.0.0.1`）。送る関数は横取りされているようで（`0xbb` と `0x11f` の関数が、`POST` で始まるデータかを調べてから元の関数に飛ぶ）、`POST` で始まるデータは `0x3` の関数でさらにかき混ぜられ、`127.0.0.1` の 1337 番あてにも送られると読んだ（`0x7d` の `0x100007f39050002`）。フラグの文面（`3ch03s_p0st_1337`）はこの動きのことだろう。この部分は読んだだけで、動かして確かめてはいない。ただ、フラグを出すだけなら、このかき混ぜは追わなくてよい。鍵と暗号文は送る前の姿で手に入るから。

### 6. 復号する

`solve.py` の要点:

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

## 実行結果

```
$ python -I solve.py sc.bin
b'3dg3_3ch0_k3y' 722fd668975de4cd80b04fbff2b4e3ddb3de0b4c3560af936fe0ff0f208bfae075 b'r/\xd6h…'
b'shellmates{3dg3_3ch03s_p0st_1337}'
```

- RC4 の鍵: `3dg3_3ch0_k3y`
- フラグ: `shellmates{3dg3_3ch03s_p0st_1337}`

## つまずいた点

- 手元の `objdump`（LLVM 版）は、取り出した生の機械語を逆アセンブルできない（ELF や PE の形をしていないと読めない）。capstone を venv に入れて 10 行ほどのスクリプトで読んだ。
- 中身の番地は「命令の次の番地 + 数」で自分で足す必要がある。`0x7ee` の `rip + 0x49b3` を `0x7ee` から足すと 7 バイトずれる。
- 中身は Windows の関数を名前ではなくハッシュ（名前から計算した数）で探していて（`0x1c8` の関数。`0x82f63b78` は CRC-32C の定数）、どの呼び出しがどの関数かがすぐには分からない。全部を追わず、「かたまり → 戻す処理 → 使われ方」の一本だけを追った。

## 学び

- `strings` で同じ文字ばかり並んでいたら、1 バイトの XOR を疑う。その文字が鍵。
- 注入する型の exe は、運び役より「運ばれる中身」が本体。まず取り出して別のファイルにする。
- 定数で見分ける: シフト 13・17・5 は xorshift32、`0123456789abcdef` は 16 進への変換、`0x82f63b78` は CRC-32C。
- 動かせない環境でも、復号の処理が 20 命令ほどなら、Python に書き写すほうが早い。
