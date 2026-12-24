---
title: "UPX を外して手順を読む｜BSides Algiers 2k26 LastMission writeup"
slug: bsides-2k26-last-mission
date: 2026-12-19
kind: writeup
field: security
summary: "Qt の画面アプリが入った AppImage から、写真に隠されたフラグを取り出す問題。Linux の実機も upx も無い Mac の上で、AppImage を動かさずに開き、UPX を自前で展開して解いた記録。"
comment: "Linux の実機がない Mac で、AppImage を動かさずに開くことになった。道具がなくても中身は読める、っていうのが今回いちばんの学び。"
draft: true
status: "⏳ 2027/01/13 公開予定"
queue: 26
---

BSides Algiers 2k26 CTF の reverse の問題「LastMission」の writeup。想定の道具が手元に無かったので、形式を読んで自分で展開する、という回り道をした。

> One last job, Rockey. The crew made the ferry. Find the flag in the dockside photo.
>
> On an x86-64 Linux desktop, make the AppImage executable and launch it. For the bench copy, run it with `--appimage-extract`. Inside, the technician packed `usr/bin/LastMission` with stock UPX and kept the function names.

- 配布物: `LastMission-x86_64.AppImage`（約 34MB、Qt の画面アプリ）
- タグ: reverse, warmup, ghidra, upx
- フラグ: `shellmates{th3_l4st_fr4m3_n3v3r_l13s}`

想定の道は「Linux で動かす → `--appimage-extract` → `upx -d` → Ghidra」。手元は Apple Silicon の Mac で、AppImage は動かず、`upx` も入っていなかったので、**動かさずに中身を取り出し、UPX を自前で展開**した。

## 1. AppImage を動かさずに開く

AppImage は「先頭に起動用の ELF、その後ろに squashfs（読み取り専用のファイルシステム）」をつなげた 1 つのファイル。squashfs の先頭には `hsqs` という印がある。

```python
d = open("LastMission-x86_64.AppImage", "rb").read()
# b"hsqs" を探す → 194183 と 944632 の 2 か所
```

2 か所見つかった。前のほうは起動用の ELF の中にある文字列で、後ろ（944632）が本物。

```
$ unsquashfs -o 944632 -d root LastMission-x86_64.AppImage
$ ls root/usr/bin
dock.png  evidence.enc  LastMission  qt.conf
```

`README.txt` によると、カメラの切り替え（1/2/3）・巻き戻し（R）・赤外線（L）の操作を 6 回並べた「復元の手順」を見つけると、写真が復元される。`evidence.enc` がその暗号化された写真。

## 2. UPX を自前で展開する

```
$ file root/usr/bin/LastMission
ELF 64-bit LSB pie executable, x86-64, statically linked, no section header
$ strings root/usr/bin/LastMission | grep UPX
$Id: UPX 4.24 Copyright (C) 1996-2024 the UPX Team. All Rights Reserved. $
```

### 形式を読む

`UPX!` の 4 バイト前から次の順に並ぶ。

- `l_info`（12 バイト）と `p_info`（12 バイト。展開後の大きさ 66624 が入っている）
- ブロックの繰り返し: `b_info`（12 バイト）＋ 圧縮されたデータ

`b_info` の中身は「展開後の長さ(4)・圧縮後の長さ(4)・方式(1)・フィルター(1)・cto(1)・予備(1)」。

```
0x100  unc 0x318   cpr 0xd3    method 2  ftid 0     ← 元の ELF ヘッダー
0x1df  unc 0x3d48  cpr 0x1174  method 2  ftid 0     ← 1 つ目の PT_LOAD の残り
0x135f unc 0x4ee5  cpr 0x20ec  method 2  ftid 73    ← コード（フィルター 0x49）
0x3457 unc 0x1501  cpr 0xb3b   method 2  ftid 0     ← 読み取り専用のデータ
0x3f9e unc 0x9e8   cpr 0x258   method 2  ftid 0     ← 書き込めるデータ
```

方式 2 は NRV2B（32 ビット little endian 版）。UPX の標準の圧縮。

### NRV2B の展開

ビットを 1 つずつ読みながら、「そのままの 1 バイト」か「前に出た並びの写し（距離と長さ）」かを繰り返す、LZ77 の仲間。

```python
def nrv2b(src, ulen):
    # bit(): 32 ビットずつ little endian で読み、上位ビットから 1 つ返す
    out = bytearray(); last = 1
    while True:
        while bit():                         # 1 → そのままの 1 バイト
            out.append(src[i]); i += 1
        m_off = 1
        while True:                          # 距離（可変長）
            m_off = m_off * 2 + bit()
            if bit(): break
        if m_off == 2:
            m_off = last                     # 前と同じ距離
        else:
            m_off = (m_off - 3) * 256 + src[i]; i += 1
            if m_off == 0xffffffff: break    # 終わりの印
            m_off += 1; last = m_off
        m_len = bit(); m_len = m_len * 2 + bit()
        if m_len == 0:                       # 長さ（可変長）
            m_len = 1
            while True:
                m_len = m_len * 2 + bit()
                if bit(): break
            m_len += 2
        if m_off > 0xd00: m_len += 1
        for _ in range(m_len + 1):
            out.append(out[-m_off])
    return out
```

### フィルター 0x49 を戻す

UPX は圧縮率を上げるため、コードの中の `call`（`E8`）・`jmp`（`E9`）・条件付きジャンプ（`0F 8x`）の「相対の飛び先」を「絶対の番地（big endian）」に置き換えている。同じ関数への呼び出しが同じバイト列になり、よく縮むため。置き換えた場所には印として `cto`（今回は 3）が 1 バイト目に入る。

戻すときは逆をする。

```python
def unfilter49(b, cto8):
    ic = 0; lastcall = 0
    while ic < len(b) - 5:
        c = b[ic]
        hit = c in (0xe8, 0xe9) or (lastcall != ic and b[ic-1] == 0x0f and 0x80 <= c <= 0x8f)
        if hit and b[ic+1] == cto8:
            jc = struct.unpack_from('>I', b, ic+1)[0] - (cto8 << 24)   # 絶対の番地
            struct.pack_into('<I', b, ic+1, (jc - ic - 1) & 0xffffffff)  # 相対に戻す
            ic += 5; lastcall = ic
        else:
            ic += 1
```

806 か所が戻った。

### 組み立てる

展開したヘッダーのプログラムヘッダーを見て、各 PT_LOAD をファイルの中の位置に置く。これで `file` が「dynamically linked」と認識する ELF になる。

### 関数名の表を取り戻す

ここまでだとまだ `stripped`（関数名なし）。関数名の表やセクションの表は PT_LOAD の外（ファイルの末尾、`0xc018` 以降の 0x4428 バイト）にあり、5 つのブロックには入っていない。

圧縮されたファイルの後ろのほう（展開用の小さなコードの後ろ）を、「展開後の長さがちょうど 66624 − 0xc018 = 0x4428」の `b_info` を条件に探すと、`0x4d26` に見つかった。これを展開して末尾に置く。

```
$ file LastMission.unpacked
ELF 64-bit LSB pie executable, x86-64, dynamically linked, ..., not stripped
$ nm -C LastMission.unpacked | grep ' [tT] ' | grep -v Monitor
000000000000962a t check_recovery_order
00000000000097d6 t decrypt_frame
000000000000966f t play_log
0000000000009a9a t recover
000000000000a8f0 r recovery_tape
...
```

## 3. 手順を読む

`recover` は「操作が 6 個なら `check_recovery_order` を呼び、通れば `decrypt_frame`」。

```
962a <check_recovery_order>:
    leaq  0x5(%rdi), %rsi            ; 6 個目の位置
    movl  $0x4, %eax                 ; 4 番から始める
    leaq  recovery_tape, %rdx
  loop:
    movzbl 0x1(%rdx,%rcx,2), %ecx    ; tape[1 + 2*番号] = 期待する操作
    cmpb  %cl, (%rdi)                ; 入力と比べる
    jne   fail
    movzbl 0x2(%rdx,%rax,2), %eax    ; tape[2 + 2*番号] = 次の番号
    ...
    cmpl  $0xff, %eax                ; 6 個目のあとが 0xff なら成功
```

`recovery_tape`（`0xa8f0`）は、「操作の値, 次の番号」の組が鎖のようにつながった表。

```
a8f0: 04 | 11 ff | 13 06 | 30 07 | 20 00 | 12 05 | 20 01 | 30 03 | 12 ff
            0番     1番     2番     3番     4番     5番     6番     7番
```

4 番から順にたどる: 4 番 `12` → 5 番 `20` → 1 番 `13` → 6 番 `30` → 3 番 `20` → 0 番 `11` → `ff`（終わり）。

`play_log` から値の意味が分かる（`0x11`〜`0x13` = カメラ 1〜3、`0x20` = 巻き戻し、`0x30` = 赤外線）。

**手順は `12 20 13 30 20 11` = カメラ 2 → 巻き戻し → カメラ 3 → 赤外線 → 巻き戻し → カメラ 1**（キーは `2 R 3 L R 1`）。

## 4. 復号する

`decrypt_frame` が呼んでいる外部の関数を `objdump -R` で見ると、`SHA256`・`EVP_aes_128_gcm`・`EVP_DecryptInit_ex`・`EVP_CIPHER_CTX_ctrl` など。引数の並びから、

- 鍵: `SHA256(6 バイトの操作)` の先頭 16 バイト
- `evidence.enc` の形: 印 `D4F1`（4）+ 初期値（12）+ 認証タグ（16）+ 本体

と読める。

手元の Python には暗号のライブラリが無かったので、`openssl` コマンドだけで復号した。`openssl enc` は GCM を扱えないが、**GCM の本体の暗号化は「初期値の後ろにカウンター 2 を付けて始める CTR」と同じ**なので、CTR で復号できる（認証タグの確認は省く）。

```sh
E=root/usr/bin/evidence.enc
KEY=$(printf '\x12\x20\x13\x30\x20\x11' | openssl dgst -sha256 -binary | xxd -p -c 64 | cut -c1-32)
IV=$(xxd -p -s 4 -l 12 "$E")00000002
tail -c +33 "$E" | openssl enc -d -aes-128-ctr -K "$KEY" -iv "$IV" -out recovered.png
```

```
$ file recovered.png
PNG image data, 1280 x 744, 8-bit/color RGB, non-interlaced
```

PNG として開けたので、鍵は合っている。フェリー乗り場の写真の下に、フラグが書いてあった。`l` と `1` が紛らわしい書体なので、拡大して確かめた。

## 学び

- AppImage は `hsqs` の位置から `unsquashfs -o` で取り出せる。動かす必要はない。
- UPX は形式が単純で、NRV2B の展開は 40 行ほどで書ける。関数名の表は PT_LOAD とは別のブロックに入っているので、それも拾わないと `stripped` のままになる。
- 操作は 5 種類 × 6 回 = 15625 通りしかない。表を読めなくても、総当たりで復号して PNG の印が出るものを探す手もあった。
- GCM の本体は CTR。道具が `openssl enc` しかなくても復号はできる。
