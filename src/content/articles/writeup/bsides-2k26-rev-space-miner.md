---
title: "掘らずにサーバーへ知らせを送る｜BSides Algiers 2k26 Space Miner writeup"
slug: bsides-2k26-rev-space-miner
date: 2026-12-19
kind: writeup
field: security
summary: "1000 個掘ると勝ちになるゲームの問題。逆アセンブルから、点数をサーバーに申告するだけの作りだと読み取り、ゲームを動かさずに同じ HTTP の要求を curl で送ってフラグを受け取るまでの記録。"
comment: "点数をサーバーに申告するだけの作りなら、掘らなくても勝てる。クライアントの言うことを信じちゃだめっていう典型。"
draft: true
status: "⏳ 2027/01/21 公開予定"
queue: 37
---

BSides Algiers 2k26 CTF の reverse の問題「Space Miner」の writeup。点数を数えるのがゲームの側だけなので、申告をまねて送れば済む。

> Deep-space mining shift

- 接続先: 問題文には書かれていない。バイナリの中に `http://reverse-spaceminer.challenges.bsides.shellmates.club:11500` が埋まっている
- 配布物: `dist.zip`（`spaceminer` = x86-64 ELF、PIE、strip 済み、228KB と、`LICENSE`）
- タグ: reverse, game, glfw, http, client-side-trust
- フラグ: `shellmates{m1n3_1000_1s_just_4_sugg3st10n}`

ゲームは一度も動かしていない。逆アセンブル（機械語を命令の並びに戻すこと）を読んで、ゲームがサーバーに送る内容を手で送った。

## 最初に見たもの

`LICENSE` は MIT で、著作権者は James William Fletcher。配布物にわざわざライセンスが入っているので、公開されている元のゲームがあって、それに手を加えたものだと見た（元のコードとの見比べはしていない）。

`objdump -p` で見ると、使うライブラリは `libglfw.so.3`・`libm.so.6`・`libc.so.6`。`strings` には操作の説明と目標が出る。

```
Space Miner | Mission complete | %s
Space Miner | %s | Fuel %u | Speed %.2f | Mined %u
Q = Mine nearby asteroids
MINE 1000 TO WIN
MISSION COMPLETE
```

1000 個掘ると何かが `%s` で出る。ところが、読み込む関数の一覧に、ゲームには要らないはずのものが混ざっている。

```
getaddrinfo  socket  connect  send  recv  poll  getenv  strstr
```

通信をしている。`.rodata`（文字列などの置き場）の末尾を `xxd -s 0x34540 -l 0x240` で見ると、全部そろっていた。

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

## 見立て

フラグはファイルの中に無い。ゲームが「1000 個掘った」とサーバーに知らせ、サーバーがフラグを返す作り。点数を数えているのはゲームの側だけなので、**掘らずに、同じ形の知らせを自分で送ればよい**。あとは、送る内容に署名や暗号化が掛かっていないかを確かめる。

## 解き方

### 1. 通信の関数を見つける

`objdump -d --no-show-raw-insn spaceminer > dis.asm` のあと、PLT（外の関数を呼ぶための入口）の呼び出しを探す。

```
$ grep -n call dis.asm | grep 'addrinfo\|socket\|connect\|getenv\|strstr'
f51f: callq <strstr@plt>
f633: callq <getenv@plt>
f75b: callq <getaddrinfo@plt>
f7a0: callq <socket@plt>
f7e3: callq <connect@plt>
```

通信の処理は `0xf340`〜`0xfda6` にまとまっていた。元のゲームのコードの後ろに足した形。

### 2. 関数ごとの役目

| 番地 | 役目 |
|---|---|
| `0xf600` | HTTP の要求を 1 回送って、状態の番号（200 など）と本体を返す。最初に `getenv("SPACEMINER_SERVER")` を見て、無ければ埋め込みの URL を使う |
| `0xf4e0` | 返ってきた JSON から `"名前": "値"` の値を取り出す（`"%s"` を `strstr` で探し、`:` と `"` をたどって `memcpy`） |
| `0xfc70` | `GET /token` を送り、200 なら `token` の値を取る |
| `0xfcf0` | `score=%u` を作って `POST /score` を送り、200 なら `flag` の値を取る |
| `0xf410` | 毎フレーム呼ばれる見張り役。条件がそろったら `0xfcf0` を呼ぶ |

`0xfc70` の中身（引数の文字列の番地は、`xxd` の出力と突き合わせた）:

```
fc7a: leaq 0x24915(%rip), %rsi   # 0x34596  "/token"
fc85: leaq 0x24911(%rip), %rdi   # 0x3459d  "GET"
fc99: callq 0xf600
fc9e: cmpl $0xc8, %eax           ← 200 か
fcab: leaq 0x248e5(%rip), %rsi   # 0x34597  "token"（"/token" の 1 文字後ろを使い回し）
fcb5: callq 0xf4e0
```

`0xfcf0` の中身:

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

`score=%u` は `snprintf` で作ったまま送られる。トークンも、受け取った文字列をそのまま `Authorization: Bearer %s` に入れるだけ。**署名も暗号化も無い。**

### 3. 送る条件

見張り役 `0xf410`:

```
f431: cmpl $0x3e7, %r12d         ← 点数が 999 以下なら何もしない（1000 以上で送る）
f441: subq 0x2e4ad18(%rip), %rax ← 今の時刻 − 前に試した時刻
f448: cmpq $0x9, %rax            ← 9 秒以下なら何もしない（10 秒おきに試す）
f49e: callq 0xfcf0               ← 点数を送る
f4a7: cmpl $-0x2, %eax           ← 断られたら、トークンを捨てて取り直す
f4d0: movl $0x1, (%rbx)          ← 成功。返ってきた文字列は (%rbx)+4 に入っている
```

呼び出し元（`0x3904`）は、点数として `0x38308` の 16 ビットの数を渡している（1000 と比べているので、掘った数と見た）。返ってきた文字列の置き場（`0x2e588e4`）を使う所を見ても、復号のような処理は見当たらず、題名の `Mission complete | %s` などにそのまま出すだけと読んだ（画面で確かめてはいない）。

### 4. 手で送る

ゲームと同じ見出し（`User-Agent: SpaceMiner`、`Accept: application/json`）を付けて、`curl` で 2 回送る。ゲームは始まるときにトークンを取り、掘り終わってから送るので、取ってすぐ送ると怪しまれるかもしれない。念のため 15 秒待った。

```
$ curl -A SpaceMiner -H 'Accept: application/json' \
    http://reverse-spaceminer.challenges.bsides.shellmates.club:11500/token
{"token": "<120 桁ほどの 16 進の文字>"}

（15 秒待つ）

$ curl -A SpaceMiner -H 'Accept: application/json' \
    -H 'Authorization: Bearer <token>' -d 'score=1000' \
    http://reverse-spaceminer.challenges.bsides.shellmates.club:11500/score
{"flag": "shellmates{m1n3_1000_1s_just_4_sugg3st10n}"}
```

`-d` を付けると、`curl` は `POST` にして `Content-Type: application/x-www-form-urlencoded` を付ける。ゲームが送る形と同じになる。

## 実行結果

1 回目で 200 が返り、フラグが取れた。

```
{"flag": "shellmates{m1n3_1000_1s_just_4_sugg3st10n}"}
```

サーバーの名乗りは `SpaceMinerMission/1.0 Python/3.12.16`。フラグの文面は「1000 個掘れ、はただの提案」。

## つまずいた点

- 問題文に接続先が無いので、最初は「フラグはファイルの中に隠してある」と思い込んで文字列やデータを探した。`socket` や `getaddrinfo` が読み込まれているのを見て、向きを変えた。
- 待ち時間が要るかどうかは、ファイルからは分からない（サーバー側の話）。ゲームの側の 10 秒という間隔を目安に、少し長めの 15 秒にした。待たずに送った場合や、1000 より小さい点数でどうなるかは試していない。
- 228KB のうち、ほとんどは 3D の形や絵のデータ（`.rodata` が 0x24780 バイト）。読むべきコードは末尾の 0xa70 バイトほどだけだった。

## 学び

- 最初に、読み込む関数の一覧を見る。ゲームなのに `socket` がある、のような「場違いな関数」が入口になる。
- 元になった公開のコードがあるときは、足された部分だけを読めばよい。今回は通信の関数がコードの末尾に固まっていた。
- 点数を手元で数えてサーバーに申告させる作りは、申告をまねるだけで破れる。守るなら、サーバーの側で遊びの中身を確かめる必要がある。
- 環境変数で接続先を変えられる（`SPACEMINER_SERVER`）ので、手元に偽のサーバーを立てて、ゲームが送る内容を眺める手もあった。
