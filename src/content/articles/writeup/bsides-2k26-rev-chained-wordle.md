---
title: "鎖のように復号される段を読む｜BSides Algiers 2k26 Chained Wordle writeup"
slug: bsides-2k26-rev-chained-wordle
date: 2026-12-19
kind: writeup
field: security
summary: "段ごとに自分のコードを復号して実行する単語当ての問題。次の段の種が埋め込みの MD5 から決まることを使って全段を復号し、総当たりと辞書と推測で 3 つの単語を当てるまでの記録。"
comment: "段ごとに自分を復号していく作り、読むほうは根気がいる。最後に単語を当てるところだけ急にゲームっぽくなるのが面白かった。"
draft: true
status: "⏳ 2027/02/06 公開予定"
queue: 54
---

BSides Algiers 2k26 CTF の rev の問題「Chained Wordle」の writeup。段ごとに暗号化されたコードを、入力を知らないまま最後まで復号する。

> Our word game arrived chained

- 接続先: なし（配布物だけで解く）
- 配布物: `chained_wordle`（x86-64 の Linux ELF、記号なし）
- タグ: rev, 自己復号コード, xorshift, md5, 辞書攻撃
- フラグ: `shellmates{3x3cut3_th3n_d3crypt}`

## 最初に見たもの

実行はせず、`strings` と `objdump` で中を見た。

```
$ strings -n 6 chained_wordle
Part %u (%u characters):
mprotect
Correct.
shellmates{%s_%s_%s}
Final check failed.
All three parts correct!
Game over. Start again from part 1.
abcdefghijklmnopqrstuvwxyz0123456789
```

- 単語を 3 つ当てると、`shellmates{%s_%s_%s}` の形でフラグになる。使える文字は `a-z0-9`。
- `mprotect`（メモリの読み書き実行の許可を変える関数）を使っている。自分のコードを書き換えて動かす作りだと見当がつく。

区画（セクション）の一覧に、見慣れない名前が 4 つあった。

```
$ objdump -h chained_wordle
 17 .chk1   000002cf 0000000000403000 TEXT
 18 .chk2   000000d5 0000000000404000 TEXT
 19 .chk3   000000d5 0000000000405000 TEXT
 20 .fin    000000d5 0000000000406000 TEXT
```

`.chk1` を逆アセンブルしても、意味のない命令が並ぶだけだった。**暗号化されたコード**が入っている。

## 見立て

題名の「chained（鎖でつながれた）」は、段が鎖のようにつながって復号される、という意味。`.text` を読むと、部品は 3 つだった。

### 復号ルーチン（`0x400cd0`）

`main`（`0x401000`）が、範囲 `0x403000`〜`0x4032cf` と種 `0xb10c5eed` を渡して呼んでいる。

```
401006: mov  edx, 0xb10c5eed         ← 種
40100b: lea  rsi, [rip + 0x22bd]     # 0x4032cf  終わり
401012: lea  rdi, [rip + 0x1fe7]     # 0x403000  始まり
40101d: call 0x400cd0
```

中身は、`mprotect` で書き込みを許してから 1 バイトずつ戻し、最後にその番地へ飛ぶ（`call rbp`）。

```
400d28: mov ecx, ebx ; shl ecx, 0xd ; xor ecx, ebx    ← s ^= s << 13
400d2f: mov eax, ecx ; shr eax, 0x11 ; xor eax, ecx   ← s ^= s >> 17
400d36: mov ebx, eax ; shl ebx, 0x5 ; xor ebx, eax    ← s ^= s << 5
400d3d: movzx eax, byte ptr [rbp + rdx]
400d42: ror al, 0x3                                   ← 右に 3 ビット回す
400d45: sub eax, edx                                  ← 位置 i を引く
400d47: xor eax, ebx                                  ← 乱数と XOR
400d49: mov byte ptr [rbp + rdx], al
```

シフトの組が 13・17・5 なので、xorshift32（軽い疑似乱数）だと分かる。

### ハッシュ関数（`0x400d90`）

初期値が `0x67452301`・`0xefcdab89`・`0x98badcfe`・`0x10325476` で、64 回まわる。MD5 に見えるが、作り変えてあるかもしれないので、表を取り出して確かめた。

- `0x4011c0` の回転量の表: `7,12,17,22,…`、`5,9,14,20,…`、`4,11,16,23,…`、`6,10,15,21,…`
- `0x4012c0` の定数の表: `0xd76aa478, 0xe8c7b756, … , 0xeb86d391`
- `0x401870` の最後に足す値: 初期値と同じ 4 つ

どれも標準の MD5 と同じ。**普通の MD5** として扱える。

### 各段の確認（復号した `.chk1` から）

`.chk1` を復号すると、普通のコードになった。入力を MD5 にかけて、16 バイトの正解と `memcmp` で比べている。

```
403053: lea  rsi, [rip + 0x1c6]      # 0x403220  記述子
40305d: call 0x400870                ← 入力を受け取る
403082: call 0x400d90                ← MD5
403090: lea  rsi, [rip + 0x18e]      # 0x403225  正解の MD5
40309a: call 0x400560                ← memcmp（16 バイト）
...
4031d0: mov  edx, dword ptr [rsp + 0xf0]   ← 計算した MD5 の先頭 4 バイト
4031d7: lea  rsi, [rip + 0xef7]      # 0x4040d5
4031de: lea  rdi, [rip + 0xe1b]      # 0x404000
4031e5: call 0x400cd0                ← 次の段を復号して実行
```

`0x403220` には `CHNK`（4 バイト）＋長さ（1 バイト）＋正解の MD5（16 バイト）が並んでいた。

ここが急所。**次の段の種は「正解の MD5 の先頭 4 バイト」で、その MD5 は記述子にそのまま書いてある。** 単語を知らなくても、鎖を最後まで外せる。

## 解き方

### 1. 鎖を全部外す

復号を Python で書き直した。

```python
def dec(start, end, seed):
    o = off(start); out = bytearray()
    s = seed
    for i in range(end-start):
        s ^= (s<<13)&0xffffffff; s ^= s>>17; s ^= (s<<5)&0xffffffff
        b = data[o+i]; b = ((b>>3)|(b<<5))&0xff
        out.append(((b - i) ^ s) & 0xff)
    return bytes(out)
```

各段の末尾から `CHNK` を探し、その MD5 の先頭 4 バイトを次の種にして進める。

```
$ python3 -I chain.py chained_wordle scripts
desc1 len 7 md5 1f4b97280c7044ccdffaec71835649b8
0x404000 seed 0x28974b1f … CHNK at 0xc0
  len 4 md5 c509fdd0714e635f19595cb161253ef5
0x405000 seed 0xd0fd09c5 … CHNK at 0xc0
  len 7 md5 b3a063282589a7de75af7c9ed3c51adc
0x406000 seed 0x2863a0b3 … CHNK at 0xc0
  len 0 md5 b79ad3aee5fef5aa02e28dfefff2fee6
```

| 段 | 文字数 | 正解の MD5 |
|---|---|---|
| 第 1 部（`.chk1`） | 7 | `1f4b97280c7044ccdffaec71835649b8` |
| 第 2 部（`.chk2`） | 4 | `c509fdd0714e635f19595cb161253ef5` |
| 第 3 部（`.chk3`） | 7 | `b3a063282589a7de75af7c9ed3c51adc` |
| 最後（`.fin`） | — | `b79ad3aee5fef5aa02e28dfefff2fee6` |

`.fin` は、3 つの単語を `shellmates{%s_%s_%s}` に入れて作った文字列の MD5 を、最後の値と比べている。フラグ全体の答え合わせに使える。

### 2. 第 2 部（4 文字）を総当たり

36 種の文字で 4 文字なら約 168 万通り。C で MD5 の総当たりを書いた。

```
$ ./brute 4 c509fdd0714e635f19595cb161253ef5
FOUND target 0: th3n
done
```

`th3n` = then。文字を数字に置き換える書き方（leet）だと分かった。

### 3. 第 1 部（7 文字）を辞書 + leet で当てる

7 文字の総当たりは約 783 億通り。手元の速さ（5 文字の約 6000 万通りに 2.7 秒）から見積もると 1 時間ほどかかる。先に辞書を試した。`/usr/share/dict/words` の 7 文字の語について、置き換えの組み合わせを全部作る。

```python
L = {'a':'a4','e':'e3','i':'i1','o':'o0','s':'s5','t':'t7','l':'l1','b':'b8','g':'g9'}
for c in itertools.product(*[L.get(ch,ch) for ch in w]):
    s=''.join(c).encode()
    if hashlib.md5(s).digest() in T: print('FOUND', s.decode(), hashlib.md5(s).hexdigest())
```

```
$ python3 -I dict.py /usr/share/dict/words 1f4b97280c7044ccdffaec71835649b8 b3a063282589a7de75af7c9ed3c51adc
FOUND 3x3cut3 1f4b97280c7044ccdffaec71835649b8
words 23723
```

第 1 部は `3x3cut3` = execute。第 3 部は、この辞書では出なかった。

### 4. 第 3 部（7 文字）は文の流れから

「execute then ◯◯」で、このプログラムがやっているのは「復号してから実行」。`decrypt` はちょうど 7 文字なので、置き換えを試した。

```
$ python3 -I final.py b3a063282589a7de75af7c9ed3c51adc b79ad3aee5fef5aa02e28dfefff2fee6 decrypt
part3 d3crypt | flag shellmates{3x3cut3_th3n_d3crypt} | final md5 match: True
```

第 3 部の MD5 と、フラグ全体の MD5（`.fin` の値）の両方が合った。

## つまずいた点

- 最初に `.chk1` をそのまま逆アセンブルして、でたらめな命令の列を眺めてしまった。区画の名前と `mprotect` を見た時点で、先に `.text` の復号ルーチンを探すべきだった。
- `decrypt` は macOS の `/usr/share/dict/words` に入っていなかった。辞書で出ないからといって、すぐ総当たりに回さず、ほかの部分から文を推測すると早い。
- MD5 らしく見えても、定数や回転量を変えた偽物のことがある。表を取り出して標準値と比べてから、`hashlib` に任せた。

## 学び

- 段ごとに復号する作りでも、「次の鍵」がファイルの中の値から決まるなら、入力を知らなくても全部復号できる。鍵がどこから来るかを最初に追う。
- 文字数が短い部分（4 文字）を先に解くと、言葉の書き方（leet）が分かり、長い部分の探し方が絞れる。
- 最後にフラグ全体のハッシュと比べる作りなら、手元で答え合わせができる。
