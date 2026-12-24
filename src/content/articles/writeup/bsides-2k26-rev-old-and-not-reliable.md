---
title: "XOR を外して読む｜BSides Algiers 2k26 Old and Not Reliable writeup"
slug: bsides-2k26-rev-old-and-not-reliable
date: 2026-12-19
kind: writeup
field: security
summary: "落ちた画像処理サービスのコンテナを調べる問題。細工された画像の ROP とシェルコードを読み、AES-CTR・UPX・AES-CTR の順に中身を戻して、最後の JPEG に描かれたフラグを読むまでの記録。"
comment: "AES-CTR と UPX が何重にも重なってて、はがすたびに次が出てくる。最後が JPEG の絵っていうオチが好き。"
draft: true
status: "⏳ 2027/02/02 公開予定"
queue: 51
---

BSides Algiers 2k26 CTF の rev の問題「Old and Not Reliable」の writeup。落ちたサービスに残った画像から、失敗した攻撃の中身を 1 段ずつ戻す。

> Our image-parsing service runs on ancient in-house code. Last night it crashed, and we don't think it was an accident -- the legacy parser finally caught up with us, and someone seems to be abusing it. Our old reliable code isn't reliable any more. Trace the crash and figure out what that image was really doing.

- 接続先: なし（配布物だけで解く）
- 配布物: `old-not-reliable.tar.xz`（20MB。Docker のコンテナを丸ごと固めたもの）
- タグ: rev, forensics, stack overflow, rop, shellcode, aes-ctr, upx
- フラグ: `shellmates{m3mfd_3x3c_th3_l4st_f4ult_n3v3r_r4n}`

## 最初に見たもの

中身は Ubuntu のファイル一式（約 3500 件）。全部は展開せず、まず一覧を出して、日付が新しいもの・`/opt`・`/var` を拾った。

```
opt/imgsvc/bin/thumbnail-worker                         ← 画像を読むプログラム（14KB）
opt/imgsvc/share/README.libarray
var/spool/thumbnail-worker/incoming/incident.arim       ← 落ちたときの画像（24836 バイト）
var/spool/thumbnail-worker/incoming/job_0007.arim ほか  ← 普通の画像（524 バイト）
var/crash/thumbnail-worker.core                         ← コアダンプ
var/log/thumbnail-worker.log, var/log/kern.log
```

ログと README が、ほぼ答えを言っている。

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

- コメント（`CMT`）は 64 バイトまでの想定なのに、288 バイト来ている。
- 落ちた番地 `0x13372000` は、普通のプログラムが使う場所ではない。攻撃する側が自分で用意した場所に見える。
- 80x64 の画像なのに画素が 24416 バイトある。多すぎる。何か入っている。

## 穴

`thumbnail-worker` の解析の関数（`0x4012ed`）を `objdump` で読んだ。

ファイルの形:

- 先頭 12 バイト: `ARIM`・版 2・幅・高さ・チャンクの数（`+0xa`）・鍵の種（`+0xb`）
- そのあと `タグ 4 バイト + 長さ 4 バイト + 本体` の繰り返し

本体は簡単な XOR で隠されている。

```
4013f1: mov  eax, r15d            ; r15d = チャンクの番号 i
4013f4: shl  eax, 0x5
4013f7: sub  eax, r15d            ; i*31
4013fa: xor  al, byte ptr [r12 + 0xb]
40140a: xor  byte ptr [rdx], al   ; 1 バイト戻す
40140c: lea  ecx, [rax + 2*rax]
40140f: lea  eax, [rax + 4*rcx + 0x5b]   ; k = k*13 + 0x5b
```

そして `CMT` のとき:

```
40148d: lea  rbp, [rsp + 0x20]    ; スタックの上のバッファ
401492: mov  rdx, rbx             ; 長さはファイルに書いてある値そのまま
40149d: call memcpy
```

長さの確認が無い。関数の入口は `push` 6 個と `sub rsp, 0x68` なので、バッファ（`rsp+0x20`）から戻り先までは `0x68 - 0x20 + 6×8 = 0x78` バイト。カナリア（あふれを見つけるための値）も無い。288 バイトのコメントは戻り先を大きく越えて書き込む。

さらに、プログラムの中に不自然な小片が置いてある（`0x4011b6` から）。

```
4011b6: pop rdi ; ret
4011b8: pop rsi ; ret
4011ba: pop rdx ; ret
4011bc: pop rcx ; ret
4011be: pop r8  ; ret
4011c1: pop r9  ; ret
```

引数を入れるための部品がそろっている。ROP（戻り先を並べて、既にある命令の切れ端をつないで動かす手法）のためのもの。

## 解き方

### 1. チャンクの XOR を解く

上の式をそのまま書いた。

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

### 2. `CMT` の中の ROP を読む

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

計算どおり `0x78` から戻り先が並んでいる。`0x401050` は `mmap`、`0x401080` は `memcpy`（PLT の番地）。読み下すと

```
mmap(0x13370000, 0x2000, 7 /*読み書き実行*/, 0x32, -1, 0)
memcpy(0x13370000, 0x434080, 0x400)
0x13370000 へ飛ぶ
```

実行できる場所を作り、そこへコードを写して飛ぶ、という定番の形。

### 3. なぜ落ちたか

写し元の `0x434080` が合っていない。ファイルを読み込むバッファは `0x404080` から（`main` の `fread` の引数）。`0x434080` はそこから `0x30000` 先で、24836 バイトのファイルは届いていない。中身はゼロ。

ゼロの並びは x86 では `add [rax], al` という命令になる。`rax` は `memcpy` の返り値（= `0x13370000`）で書き込める場所なので、これは何も起こさずに進む。そのまま `0x2000` バイトを素通りして、用意した場所の終わり `0x13372000` で落ちた。ログの番地とぴったり合う。

つまり攻撃は**失敗していて、本当のコードは一度も動いていない**。題名の「Not Reliable」と、フラグの文面（the last fault never ran）がこのこと。

### 4. 本当のシェルコードを読む

本来写されるはずだったコードを探す。多すぎた `PIX` チャンクを解いたものの先頭が、そのまま機械語だった（`55 48 89 e5` = `push rbp; mov rbp, rsp`）。生のバイト列は `objdump` で読めないので、capstone（逆アセンブルのライブラリ）で読んだ。

```
0x11  movdqu xmm2, xmmword ptr [rip + 0x3c7]   ; 0x3e0 の 16 バイト = 鍵
0x2b  aeskeygenassist xmm3, xmm2, 1            ; AES の鍵を広げる（10 回ぶん並ぶ）
0x59  mov rdx, qword ptr [rip + 0x390]         ; 0x3f0 の 8 バイト
0x2d0 mov r13, rdi / shr r13, cl / mov [rax-1], r13b   ; カウンターを上の桁から 8 バイトに
0x2f3 aesenc xmm0, xmmword ptr [rax] ...       ; 1 ブロック暗号化
0x32d xor byte ptr [rdx + rax + 0x24], cl      ; 0x404 からのデータに XOR
0x362 mov eax, 0x13f ... syscall               ; memfd_create("arim")
0x387 mov eax, 1 ... syscall                   ; write
0x3ad mov eax, 0x142 ... syscall               ; execveat
```

`aesenc` で作った値をデータに XOR しているので、AES-128 の CTR モード（カウンターを暗号化して鍵の流れを作るやり方）。値は命令の `rip + …` を足し算して場所を出し、そこを `xxd` で見た。

```
000003e0: aa00 bb11 cc22 dd33 ee44 ff55 6677 8899  ← 鍵
000003f0: 4152 494d 2d4c 4452 0000 0000 0000 0000  ← "ARIM-LDR"（カウンターの前半）
00000400: 5c5b 0000 c4a5 6549 ...                  ← 長さ 0x5b5c、0x404 から本体
```

復号したものを、ファイルを作らずメモリの上だけで実行する（`memfd_create` → `execveat`）作り。フラグの前半 `m3mfd_3x3c` はこれ。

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

### 5. 第 2 段をほどく

出てきた ELF はセクションの情報が無く、`strings` も `unp4ck_t`・`th3_c0r3` のように切れ切れ。中に `UPX!` の印があった（`grep -a -c UPX` で 5 件）。UPX（実行ファイルを縮める道具）でパックされているだけなので、`upx -d` で戻した。これは展開するだけで、実行はされない。

```
$ upx -d -o stage2.unp stage2.elf
     30856 <-     23388   75.80%   linux/amd64   stage2.unp
```

戻したものの `.rodata`:

```
 2000 01000200 2f746d70 2f2e6172 765f002e  ..../tmp/.arv_..
 2010 6a706700 6c696261 72726179 20766175  jpg.libarray vau
 2020 6c74202f 2f207061 7373776f 72643a20  lt // password: 
 20a0 41525631 0f756e70 34636b5f 7468335f  ARV1.unp4ck_th3_
 20b0 63307233 41525631 2d495621 a43c0000  c0r3ARV1-IV!.<..
 20c0 1ab85cd3 6fb09ca8 ...                 ← ここから 0x3ca4 バイトのデータ
```

`main`（`0x1260`）を読むと:

1. `libarray vault // password: ` と聞き、15 文字で `unp4ck_th3_c0r3` と同じかを `memcmp` で確かめる。
2. 合っていれば、`0x20c0` からの `0x3ca4` バイトを、さっきと同じ形の AES-128-CTR で復号する。鍵は `unp4ck_th3_c0r3` に 0 を 1 つ足した 16 バイト（`0x1345` と `0x135f` の `movabs` 2 つを 7 バイトずらして重ねて置いている）、カウンターの前半は `ARV1-IV!`。
3. `/tmp/.arv_<16 進 16 桁>.jpg` に書き出す。

パスワードも鍵もそのまま入っているので、動かさずに同じ復号をした。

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

### 6. 画像を見る

出てきた JPEG は「YOU COOKED」と書かれた画像で、上に赤い文字でフラグが描いてある。

```
SHELLMATES{M3MFD_3X3C_TH3_L4ST_F4ULT_N3V3R_R4N}
```

画像の書体は全部大文字。フラグの形式は `shellmates{…}` なので、全部小文字にして送ったら正解だった。

## つまずいた点

- コアダンプを開くところから始めるものだと思ったが、使わずに解けた。ログの落ちた番地と、画像ファイルそのものだけで足りた。コアを読む道具を用意する前に、まず画像の形式を読んだのがよかった。
- ROP が写す先（`0x434080`）を見て「ここにコードがあるはず」と探したが、何も無い。攻撃のほうが壊れていた、と気づくまで少しかかった。落ちた番地 `0x13372000` が「用意した場所のちょうど終わり」だと気づいて納得した。
- 画像の中のフラグは大文字・小文字が分からない。`3X3C` と `TH3` の間の `_` も薄くて、拡大して確かめた。文字で取り出せないフラグは、送る前に候補を決めておく。

## 学び

- 配布物が大きいときは、全部を展開する前に一覧を見る。日付の新しいファイルと、標準の OS に無い場所（`/opt`、`/var/spool`、`/var/crash`）を拾えば、見るものは数個に絞れる。
- 大きさが合わないデータ（80x64 なのに 24KB の画素）は、何かの入れ物になっている。
- 何段も重なっていても、1 段ずつは単純（XOR → AES-CTR → UPX → AES-CTR）。鍵が中に入っているなら、動かさずに同じ計算をすれば中身は取れる。
- 「落ちた」という事実から、攻撃が成功したとは限らない。どこで・なぜ落ちたかを番地で追うと、何が動いて何が動かなかったかが分かる。
