---
title: "隠しセクションを自分で復号する｜BSides Algiers 2k26 TrickyTricks writeup"
slug: bsides-2k26-rev-tricky-tricks
date: 2026-12-19
kind: writeup
field: security
summary: "実行中に自分のコードを復号する、デバッガー嫌いの暗号化プログラムの問題。隠されたコードと文字列を動かさずに戻し、RC4 の鍵が OS 名の SHA-256 だと読み取って、名前の候補から当てるまでの記録。"
comment: "デバッガー嫌いのプログラムは、動かさずに読めばいい。鍵が OS 名のハッシュだったのは、当てられてちょっとうれしかった。"
draft: true
status: "⏳ 2026/12/26 公開予定"
queue: 1
---

BSides Algiers 2k26 CTF の rev の問題「TrickyTricks」の writeup。実行時に復号されるコードを動かさずに戻し、環境から来る鍵を当てる。

> This binary encrypts my gamingpad. Can you reveal what it really does?

- 接続先: なし（配布物だけで解く）
- 配布物: `TrickyTricks`（x86-64 の Linux PIE ELF、stripped、27KB）・`flag.enc`（38 バイト）
- タグ: rev, anti-debug, self-decrypting code, sha256, rc4
- フラグ: `shellmates{4n07h3r_7r1ck_up_my_sl33v3}`

## 最初に見たもの

実行はせず、`strings` と `objdump` だけで読んだ。

```
$ objdump -h TrickyTricks
 16 .text              00000fa4 0000000000002620 TEXT
 17 tricky             00000a9d 00000000000035c4 TEXT    ← 見慣れない名前のセクション
 19 .rodata            00000210 0000000000005000 DATA
```

- `strings` には `ptrace`・`fork`・`prctl`・`mprotect`・`pthread_create`・`socketpair` が並ぶ。デバッガーを嫌う作り（アンチデバッグ）と、実行中に自分のコードを書き換える作りが見える。
- 読める文字列は `%.*s%ld%s` くらいで、メッセージやファイル名は見当たらない。隠されている。
- `tricky` セクションを逆アセンブルすると、意味のない命令の列になる。暗号化されている。

```
35c4: insd  dword ptr es:[rdi], dx
35c5: <unknown>
35c6: ret   -0x77b1
```

## 見立て

`.text` に入っているのは「見張り」と「本体を復号する処理」だけで、暗号化の本体は `tricky` セクションの中にある。だから、やることは 3 つ。

1. `tricky` セクションを自分で復号して読めるようにする。
2. 隠された文字列を戻す。
3. 本体の暗号化を読んで、逆向きの処理を書く。

## 解き方

### 1. `tricky` セクションを復号する

`main`（`0x2620`）は `0x3110` の関数に `0x3903`（`tricky` の中の番地）を渡している。`0x3110` は `fork` して、子で `ptrace(PTRACE_TRACEME)`、親はそれを見張る。その途中、渡された番地を呼ぶ直前に `0x3500` を呼んでいる。ここが復号の処理だった。

```
3539: lea  rbx, [rip + 0xb1d]      # 0x4060   終わり
3543: lea  r12, [rip + 0x7a]       # 0x35c4   tricky の先頭
3567: call mprotect                # 書き込めるようにする（権限 7）
3579: lea  rcx, [rip + 0x1c80]     # 0x5200   16 バイトの鍵
3588: mov  rsi, rax
358b: and  esi, 0xf
358e: mov  dil, byte ptr [rcx + rsi]
3592: add  edi, eax
3594: xor  byte ptr [r12 + rax], dil    # byte ^= key[i & 0xf] + i
```

つまり `0x35c4` から `0x4060` まで、`i` 番目のバイトに `key[i & 0xf] + i` を XOR しているだけ。プログラムヘッダーを見ると、コードの入った領域はファイル上の位置と番地が同じ（`off 0x2000 vaddr 0x2000`）なので、ファイルの同じ位置をそのまま書き換えればよい。

```python
key = d[0x5200:0x5210]
for i in range(0x4061 - 0x35c4):
    d[0x35c4 + i] ^= (key[i & 0xf] + i) & 0xff
```

書き換えた写しを `objdump` にかけると、先頭が `endbr64 / push r13 / …` になり、普通の関数として読めるようになった。

### 2. 隠された文字列を戻す

あちこちで `0x34e4` が呼ばれている。引数は「場所・長さ・1 バイトの鍵・書き出し先」で、1 バイトの XOR をかけるだけの関数。呼び出しの直前の `lea rdi` / `mov esi` / `mov edx` から場所・長さ・鍵を拾って戻した。

```
0x5020 b'challenge failed\n'
0x50a8 b'/proc/{}/status'
0x5098 b'TracerPid:'
0x5080 b'No tracing allowed!\n'
0x5068 b'Enter text: '
0x5038 b'flag.enc'
0x5040 b'Encrypted text written to flag.enc\n'
```

`/proc/<pid>/status` の `TracerPid:` を見るのは、デバッガーが付いているかを調べる定番の手。これらは見張りで、暗号化の結果には関わらない。

### 3. 本体を読む

復号した `tricky` の先頭（`0x35c4`）の流れ:

1. `Enter text: ` を出して 1 行読む。UTF-8 として正しいかを確かめ、行末の改行を落とす。
2. `0x3bda` → `0x3a5f` → `0x391d`: ファイルを開いて `キー=値` の行を探し、値を返す（前後の空白と `"` を外す）。ファイル名とキーも XOR で隠されていた。

   ```
   b'/etc/os-release' b'NAME'
   ```

3. `0x3c39`: その値からハッシュを作って 32 バイトを出す。初期値と 64 個の定数も XOR で隠されている（`0x51e0` を `0x5a` で、`0x50e0` を `0xa5` で戻す）が、戻すと `0x6a09e667 …` と `0x428a2f98 …`。SHA-256 の標準の値だった。回転の量も標準どおり。
4. `0x3f6a`: 256 個の表を鍵でかき混ぜ、1 バイトずつ鍵の流れを出して XOR する。RC4 そのもの。鍵は 3. の 32 バイト。
5. 結果を `flag.enc` に書く。

まとめると

```
flag.enc = RC4( key = SHA-256( /etc/os-release の NAME の値 ), 入力 )
```

RC4 は同じ処理をもう一度かければ元に戻るので、鍵さえ分かれば解ける。

### 4. 鍵を当てる

鍵のもとは、**暗号化した人のマシンの OS 名**。配布物の中には入っていない。問題文の「gamingpad」が手がかりで、ゲーム向けの Linux の名前を並べて試した。先頭が `shellmates{` になるものを探すだけなので、外れはすぐ分かる。

`Ubuntu`・`Debian GNU/Linux`・`Arch Linux`・`Kali GNU/Linux`・`SteamOS`・`ChimeraOS`・`Nobara Linux` などは外れで、`Bazzite`（ゲーム向けの Fedora 系の OS）で当たった。

## スクリプトの要点と実行結果

```python
x = lambda off, n, k: bytes(b ^ k for b in d[off:off+n])
IV = struct.unpack('>8I',  x(0x51e0, 0x20,  0x5a))
K  = struct.unpack('>64I', x(0x50e0, 0x100, 0xa5))
# h() は IV と K を使って自分で書いた SHA-256
print('std sha256?', h(b'abc') == hashlib.sha256(b'abc').digest())

def rc4(k, data):
    S = list(range(256)); j = 0
    for i in range(256):
        j = (j + S[i] + k[i % len(k)]) & 255; S[i], S[j] = S[j], S[i]
    i = j = 0; o = bytearray()
    for c in data:
        i = (i + 1) & 255; j = (j + S[i]) & 255; S[i], S[j] = S[j], S[i]
        o.append(c ^ S[(S[i] + S[j]) & 255])
    return bytes(o)

for v in sys.argv[3:]:
    print(repr(v), rc4(h(v.encode()), enc))
```

```
$ python3 -I solve.py TrickyTricks flag.enc Ubuntu Bazzite
b'/etc/os-release' b'NAME'
['0x6a09e667', '0xbb67ae85', '0x3c6ef372', '0xa54ff53a', '0x510e527f', '0x9b05688c', '0x1f83d9ab', '0x5be0cd19']
['0x428a2f98', '0x71374491', '0xb5c0fbcf', '0xe9b5dba5']
std sha256? True
'Ubuntu' b'\x82\x8evO\x05\xa9B\x15\x93\x03`DO\xc8\t\xbf\xa8[\x01y[:#\xd9\x9e…'
'Bazzite' b'shellmates{4n07h3r_7r1ck_up_my_sl33v3}'
```

（`Ubuntu` の行は長いので途中で切った。）

## つまずいた点

- 最初は `ptrace` や `socketpair` を使った親子のやり取りが暗号に関わるのかと思って、`.text` を丁寧に読んでしまった。結局どれも見張りで、暗号化の結果を変えるものは無かった。先に `tricky` の復号を済ませて本体を読めば早かった。
- 鍵が配布物の中に無い。ビルドに使われた `GCC: (Ubuntu 13.3.0…)` から `Ubuntu` を試したが外れた。作った環境と、暗号化した環境は別だった。
- ハッシュの定数が隠されていたので、独自のハッシュかと疑った。定数を戻して、`abc` のハッシュを標準の SHA-256 と比べて同じと確かめてから先へ進んだ。

## 学び

- 見慣れない名前のセクションと `mprotect` があれば、実行時に復号されるコードを疑う。復号の式が単純なら、動かさずにファイルを書き換えて読める。
- 定数を XOR で隠してあっても、戻してみれば標準の暗号であることが多い。戻した値を既知の定数と比べ、試しの入力で一致を確かめる。
- 鍵が環境から来る問題では、問題文の言葉が鍵の手がかりになる。答えの先頭（`shellmates{`）が分かっていれば、候補を並べて試すのは一瞬。
