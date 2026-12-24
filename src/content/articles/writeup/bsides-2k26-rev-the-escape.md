---
title: "道中で足される鍵を集める｜BSides Algiers 2k26 TheEscape writeup"
slug: bsides-2k26-rev-the-escape
date: 2026-12-19
kind: writeup
field: security
summary: "ソース付きの pygame のカーゲームの問題。AES-GCM の鍵が運転の内容によらず 4 つの地点の値だけで決まることを読み取り、遊ばずに鍵を再現して復号するまでの記録。"
comment: "運転の中身に関係なく鍵が決まるなら、遊ばなくていい。ゲームの問題でゲームをしないで解くの、ちょっと好き。"
draft: true
status: "⏳ 2027/01/28 公開予定"
queue: 46
---

BSides Algiers 2k26 CTF の warmup の問題「TheEscape」の writeup。ゲームを遊ばずに、ソースから復号の鍵を作り直す。

> Hey, Rockey, I hope you know how to drive. The cops are on our tail.
> Get us to the dock before they catch us.
> Download the source and follow README.md to play.

- 接続先: なし（配布物だけで解く）
- 配布物: `TheEscape.zip`（`game.py`・`dock.map`・`README.md`・フォントと音のファイル）
- タグ: rev, warmup, python, pygame, aes-gcm, 鍵の再現
- フラグ: `shellmates{n0_r04dbl0ck_st0ps_th3_cr3w}`

## 最初に見たもの

パトカーから逃げて港（Dock 4）まで走る、pygame のカーゲーム。README の最後にこう書いてある。

> Reach the dock exit to read the crew's radio message. The source is yours if the road gives you trouble.

「走るのが難しければソースを読め」ということなので、ゲームは動かさずに `game.py` を読んだ。`flag` で探すと、ゴールしたときの処理が見つかる。

```python
if self.distance >= EXIT_AT:
    cipher = AES.new(bytes(self.radio_key), AES.MODE_GCM, nonce=NONCE)
    self.flag = cipher.decrypt_and_verify(MESSAGE, MAC).decode()
```

フラグは AES-GCM（改ざんの検出が付いた暗号）で暗号化されていて、暗号文・ノンス・検証用の値はソースに書いてある。

```python
NONCE = bytes.fromhex("09d18e85ac819bb7d61b59ea")
MESSAGE = bytes.fromhex("22597ff779f847e7e3124e86de59f41242a5569b09ccebb970ead9a6885b2dc4a2a171cbb3edbb")
MAC = bytes.fromhex("ff41814158f595d082bb91be17d81616")
```

足りないのは鍵 `radio_key` だけ。

`dock.map` は 12 文字 × 5 行の地図で、3 行目に壁（`#`）がある。

```
............
............
####.#######
............
............
```

## 見立て

鍵がどう作られるかを追った。道の途中に 4 つの地点（マイルポスト）があり、通るたびに 4 バイトずつ鍵に足される。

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

`channel` の初期値は、`grep -n channel game.py` で見つけた。

```
95:        self.channel = 0x6d
```

鍵の計算に入るのは、`CAMERAS` の値と `channel` の初期値だけ。**ハンドルの切り方・速さ・ぶつかった回数・地図の壁は、鍵に関係しない。** 4 地点を順に通れば必ず同じ 16 バイトになる。つまり、運転しなくても鍵は手元で作れる。

## 解き方

### 1. 鍵を再現する

`receive` の計算をそのまま書き写して、4 地点を順に通す。

```python
def run(ch):
    key = bytearray()
    for mile, pkt in CAMERAS:
        for b in bytes.fromhex(pkt):
            v = b ^ ch; key.append(v); ch = (v + mile) & 255
    return bytes(key)
```

### 2. 復号する

暗号ライブラリ（pycryptodome）は、仮の環境（venv）に入れて使った。配布物のフォルダとは別の場所に自分のスクリプトを置いて動かしている。

```python
ch0 = 0x6d
k = run(ch0)
print(hex(ch0), k.hex(), AES.new(k, AES.MODE_GCM, nonce=NONCE).decrypt_and_verify(MESSAGE, MAC).decode())
```

`decrypt_and_verify` は、鍵が違うと例外を出す。通ったなら鍵は正しい。

## 実行結果

```
$ python -I solve.py
0x6d 9effc430a7103cfcb5bb20a2b3cd98fa shellmates{n0_r04dbl0ck_st0ps_th3_cr3w}
```

左から、`channel` の初期値・再現した鍵（16 バイト）・復号した文。

## つまずいた点

- 手元の Python に暗号ライブラリが入っていなかった（`No module named 'Crypto'`）。venv を作って `pycryptodome` を入れた。
- `dock.map` の壁に何か仕掛けがあるのかと思ったが、鍵の計算には出てこない。ゲームの中の障害物で、解くのには関係なかった。README にある「R で地図を読み直す」も、地図を書き換えて壁を消して走る、という遊び方のための案内。

## 学び

- ソース付きのゲームは、遊ぶ前に「フラグを出す行」から逆向きに読む。必要な値（ここでは鍵）が何から決まるかを見れば、遊ぶ必要があるかどうかが分かる。
- 鍵が操作の内容に依存しないなら、その計算だけを抜き出して再現すれば済む。
- 認証付きの暗号（GCM）は、復号が通ったこと自体が「鍵が合っている」ことの確認になる。
