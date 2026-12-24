---
title: "車の CAM のランプ欄から漏れを読む｜BSides Algiers 2k26 GTA VIIX writeup"
slug: bsides-2k26-forensics-grand-theft-auto-viix
date: 2026-12-19
kind: writeup
field: security
summary: "V2X の車載クライアントのメモリの写しから、送信した CAM の記録を探して UPER として読む問題。ランプの状態の欄の下位 4 ビットに乗せて漏らされていたフラグを取り出すまでの記録。"
comment: "車のランプの状態の欄に、こっそりデータを乗せて漏らすの発想が面白い。UPER を手で読むのはなかなかしんどかった。"
draft: true
status: "⏳ 2027/01/16 公開予定"
queue: 32
---

BSides Algiers 2k26 CTF の forensics の問題「Grand Theft Auto VIIX」の writeup。実行ファイルの無いメモリの写しから、車が送った知らせ（CAM）を掘り出し、ランプの欄に隠されたデータを読む。

> Our V2X misbehaviour detection system flagged unusual lamp behaviour from one of the vehicles on the network. We suspect that vehicle is compromised and is leaking data off the fleet. We dumped the memory of its V2X client process, together with the process log. Find what is being leaked.
> The dump is from a 64-bit Linux x86-64 process. The executable is not included and neither are its symbols. The vehicle was not alone on the network and other stations were transmitting.

- 接続先: なし（配布物だけで解ける）
- 配布物: `v2x-client.core`（4304712 バイト、プロセスのメモリの写し）・`v2x-client.log`（1226 行）
- タグ: なし
- フラグ: `shellmates{gr4nd_th3ft_4ut0_thr0ugh_th3_3xt3r10r_l1ghts_R3SP3CT+}`

## 最初に見たもの

V2X は、車どうしが無線で位置や速度を知らせ合う仕組み。車は CAM（Cooperative Awareness Message）という知らせを 0.1 秒ごとに出す。

ログの、受信の行以外の部分:

```
[main ] v2x-client 4.2.1 (vanetza 12eb84d) starting
[asn1 ] codec uper, modules EN302637-2v141-CAM, TS102894-2v131-CDD
[sec  ] authorisation ticket pool loaded: 7 tickets
[vndr ] aux-telemetry 0.4.1 attached (profile 1, channel aux0)
[vndr ] aux-telemetry: parameter source /opt/mta/etc/aux.d/profile.bin opened, source removed
[cam  ] CA basic service started: station ID 2040966425, station type 5, T_GenCam 100 ms
...
[sec  ] authorisation ticket rotated (pool index 1), station ID reassigned by pseudonym manager
（同じ行が pool index 6 まで、約 200 行おきに 6 回）
```

読み取れること:

- CAM の形式は EN 302 637-2 v1.4.1、符号化は UPER（ビット単位で詰める方式）。
- 自分の station ID（車の名札）は最初 `2040966425`。途中で 6 回変わる（追跡されないよう名札を替える仕組み。pseudonym = 仮名）。
- `aux-telemetry` という後付けの部品が付いている。怪しい。
- 残りの 1212 行は `received packet from 02:1a:9c:40:11:2x`。ほかの 5 台からの受信。

メモリの写しのヒープ（プログラムが動的に使う領域）から文字列を拾うと、起動時の設定の説明が見つかる。

```
Retained transmit slots.                  → tx-ring
Transmit slots keeping a decoded copy.    → decoded-retain
Awareness table slots.                    → rx-cache
Auxiliary parameter source.               → aux-profile
```

`tx-ring` は「送った CAM を残しておく輪」。これが残っていれば、この車が何を送ったかが分かる。

## 見立て

- 問題文は「ランプのふるまいが変」と言っている。CAM には `exteriorLights`（外のランプの状態、8 ビット）という欄がある。ここに少しずつデータを乗せて外に漏らしている、と見た。
- 漏らしているのはこの車自身。見るべきは「受信した CAM」ではなく「**自分が送った CAM**」。
- 名札が途中で替わるので、station ID で追うと途切れる。送信の輪を順番どおりに読めばつながる。

## 解き方

1. **メモリの写しの地図を読む。** ELF のプログラムヘッダを読むと、領域が 61 個ある。実行ファイルのデータ領域のすぐ後ろ、番地 `0x55f3b5716000`、大きさ `0x52000` の読み書きできる領域がヒープ。ファイルの中では `0x58dd0` から始まる。これを `heap.bin` に切り出した。
2. **送信の記録を見つける。** ヒープの文字列を眺めると、`POxa` という 4 文字が 0x38 バイトおきに 111 回並んでいた。その周りを 16 進で見ると、同じ形の記録が並んでいる。

   ```
   +0x00  8 バイト  時刻（ナノ秒らしい値。100,000,000 くらいずつ増える）
   +0x08  4 バイト  通し番号（0x6f, 0x70, 0x71 … と 1 ずつ増える）
   +0x0c  4 バイト  station ID（"POxa" = 0x61784f50 = 1635274576）
   +0x10  2 バイト  生成時刻の差分（100 ずつ増える）
   +0x12  1 バイト  長さ
   +0x18  8 バイト  データの始まりの番地
   +0x20  8 バイト  データの終わりの番地
   +0x28  8 バイト  確保した領域の終わりの番地
   +0x30  8 バイト  0
   ```

   「終わり − 始まり」が「長さ」と一致する。番地はどれもヒープの中を指す。この条件でヒープ全体を探すと、634 件が見つかった（通し番号 40〜673）。
3. **CAM を読む。** 各記録が指すデータは `02 02` で始まる。CAM の版 2・種類 2（CAM）のあと、station ID 4 バイトが続く。その後ろを UPER の決まりどおりに 1 ビットずつ読む。
   - 基本の部分（車の種類・緯度・経度・高さなど）が 132 ビット。
   - 高頻度の部分（向き・速度・加速度など）。
   - 低頻度の部分: 役割 4 ビット、**`exteriorLights` 8 ビット**、通った道の点が 0〜40 個。
   
   読み終わりの位置と実際の長さの差が、634 件すべてで 0〜7 ビット（バイトに揃える埋め草）に収まったので、読み方は合っている。緯度・経度も起動時の設定（53.1066, 8.7279）のそばで、少しずつ動いている。
4. **ランプの欄を並べる。** `exteriorLights` の上位 4 ビットはいつも `1000`（ロービーム点灯）。**下位 4 ビットが 1 件ごとに変わる。** 通し番号の順に並べると `5 f 7 4 6 8 3 3 6 6 7 4 …`。2 つずつ組にすると `5f 74 68 33 66 74` = `_th3ft`。1 件で 4 ビットずつ漏らしている。
5. **枠を見つける。** 並びの中に `AA 55 01 41` が繰り返し出る。`AA 55` が目印、`01` は版らしい値、`41` = 65 が長さ。その後ろ 65 バイトが本文、最後の 2 バイトが CRC16。枠全体（目印から本文まで）の CRC16（CCITT、初期値 `0xffff`）を計算すると、入っている `9cbe` と一致した。同じ枠が繰り返し送られている。
6. **ほかの車を確かめる。** ヒープに残っていた受信側の CAM（自分の 7 つの名札以外、5 台分）も同じ読み方で読んだ。`exteriorLights` はすべて `0x80` で変化なし。漏らしているのはこの車だけ。

## スクリプトの要点と実行結果

スクリプト:

- `a.py` … ELF の領域の一覧と、どのファイルがどこに載っているかを出す
- `ring.py` … ヒープから送信の記録を探す
- `cam.py` … CAM を UPER として読み、一覧を `cams.txt` に出す
- `lights.py` … ランプの下位 4 ビットを並べ、枠と CRC を確かめる

`ring.py` の要点（記録の形に合うものだけ拾う）:

```python
ts,seq,sid,gdt,ln,b,e,c,z=struct.unpack_from('<QIIHB5xQQQQ',d,o)
if z==0 and B<=b<e<=c<B+len(d) and e-b==ln and 0<ln<200 and c-b<4096:
    recs.append(...)
```

`cam.py` の出力（`cams.txt`）の一部。左から、通し番号・時刻・station ID・生成時刻の差分・…・緯度・経度・向き・速度・役割・**ランプ（2 進）**・道の点の数・読んだビット数・全体のビット数:

```
41 179110140706160 2040966425 37655 (0, 1, 0, 0, 0, 0, 0) 64 531072845 87282997 188 1958 0 10000101 4 624 624
42 179110240751696 2040966425 37755 (0, 1, 0, 0, 0, 0, 0) 64 531073011 87283093 190 1960 0 10001111 4 624 624
43 179110340879484 2040966425 37855 (0, 1, 0, 0, 0, 0, 0) 64 531073177 87283190 194 1961 0 10000111 4 624 624
44 179110440862553 2040966425 37955 (0, 1, 0, 0, 0, 0, 0) 64 531073343 87283289 198 1959 0 10000100 4 624 624
45 179110540939162 2040966425 38055 (0, 1, 0, 0, 0, 0, 0) 64 531073508 87283390 202 1956 0 10000110 4 624 624
```

station ID ごとの件数（上から順に替わっていく。7 つの名札）:

```
  70 2040966425
 110 1635274576
 110 1208028493
 110 1044179758
 110 1017119308
 110 1070671262
  14 1347842283
```

`lights.py` の実行結果:

```
frame at nibble 103 len 65
b'shellmates{gr4nd_th3ft_4ut0_thr0ugh_th3_3xt3r10r_l1ghts_R3SP3CT+}'
crc 9cbe calc 9cbe
```

## つまずいた点・学び

- **UPER の読み方で 1 回外した。** 曲がり具合（curvature）の欄を 16 ビットで読んだら、データの終わりを越えてしまった。この問題の CAM は古い版の定義（TS 102 894-2 v1.3.1、ログの 2 行目に書いてある）で、範囲が −1023〜1023 の 11 ビット。直したら全件ぴったり読めた。ログにある版の番号は読み飛ばさないこと。
- 読み方が合っているかは、「読み終わりの位置が、実際の長さの直前で止まるか」で確かめられる。UPER は 1 ビットずれると後ろが全部崩れるので、この確かめが効く。
- 実行ファイルが無くても、ヒープに同じ形の記録が並んでいれば、番地・長さ・連番の関係から形を推し量れる。
- 通し番号 40 の記録だけ時刻が飛んでいた（輪の継ぎ目で、書き換えの途中）。最初の枠の目印はその後ろにあるので、影響は無かった。
- 送信の輪は 634 件ぶんしか残っていないが、同じ枠が繰り返し送られているので、1 周ぶん（65 バイト + 枠 6 バイト = 142 件）あれば足りる。
- メモリの写しの中に、フラグがそのまま文字列として残っていることは無かった。
