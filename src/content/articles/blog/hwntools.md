---
title: "ハードウェアのための pwntools、hwntools を作った"
slug: hwntools
date: 2026-12-20
kind: blog
field: security
summary: "UART・U-Boot・SPI フラッシュ・JTAG の操作と、取り出したファームウェアの調査を、Python の 1 ファイルから書けるライブラリ hwntools の紹介です。"
comment: "UART も SPI も JTAG も、毎回ツールが違うのが面倒だったんだよね。CTF の pwntools みたいに、1 ファイルで全部書けたら楽だろうなと思って。"
draft: true
status: "⏳ 2026/12/26 公開予定"
queue: 4
---

hwntools は、「ハードウェアのための pwntools」です。UART（機器の中にあるシリアルの口）のコンソール、U-Boot（起動のときに動くプログラム）、Linux のシェル、JTAG、SPI フラッシュを Python の 1 ファイルから操作し、取り出したファームウェアの調査までを行います。MIT ライセンスで公開しています。

[hina-kura49/hwntools（GitHub）](https://github.com/hina-kura49/hwntools)

## 作ったきっかけ

ハードウェアを調べるときは、段階ごとに道具が変わります。UART はターミナルソフト、SPI フラッシュは flashrom、JTAG は OpenOCD、取り出したあとは binwalk や unblob です。使い方も出力の形も、それぞれ違います。

間をつなぐのは手作業です。電源を入れ直して U-Boot を止め、`md.b` の表示をログに取り、バイナリに戻し、展開して中を探します。別の機器でも、また同じことをします。

CTF には [pwntools](https://github.com/Gallopsled/pwntools) があります。相手がプロセスでもネットワークの向こうでも、`recvuntil` と `sendline` で同じように書けて、解いた手順がそのままスクリプトとして残ります。これをハードウェアでもやりたくて、hwntools を作りました。

## できること

README は、機器を調べる最初の 1 日を、4 つの段階に分けて示しています。

- **つなぐ**: コンソールと、その通信の速さ（ボーレート）を見つけます。`autobaud()`・`serial()`
- **入る**: 自動の起動を止め、1 回だけ root のシェルで起動させます。`ub.interrupt()`・`ub.inject_bootargs()`
- **フラッシュを取り出す**: U-Boot 経由、SPI のクリップ、JTAG のどれかで読み出します。`ub.dump()`・`Flashrom().read()`・`OpenOCD`
- **調べる**: 展開して、認証情報や、弱い起動の設定を探します。`hwn fw analyze`

![hwn fw analyze がファームウェアを展開し、見つけた点を並べている様子](https://raw.githubusercontent.com/hina-kura49/hwntools/main/docs/assets/demo.gif)

そのほかの特徴です。

- **pwntools と同じ感覚**: `recvuntil`・`sendline`・`interactive`・`log.progress`・`p32`・`flat`・`cyclic`・`xor`・`hexdump` など、意味が通るところは同じ名前にしています。pwntools そのものには依存しません。
- **シミュレーター内蔵**: 基板が手元に無くても、同じ呼び出しを内蔵のシミュレーターに対して動かせます。
- **`hwn learn`**: 仮想のルーターを相手にした、ターミナルの中の教材です。UART を読む、ボーレートを見つける、U-Boot を止める、フラッシュを取り出す、ファームウェアを調べる、シェルを取る、JTAG、最後の CTF まで、9 つの短い課題があります。機器もネットワークも要りません。
- **Rust 製の道具を同梱**: fwsift・bootlint・baudhound・mcpwarden が、組み立て済みで入ります（0.4.0 以降）。

## 使い方

```console
pip install hwntools              # or: uv pip install hwntools
pip install "hwntools[serial]"    # + pyserial, for real serial ports
pipx install "hwntools[serial]"   # just the hwn command, in its own environment
```

Python 3.10 以降で、Linux・macOS・Windows で動きます。`flashrom`・`openocd`・`unblob`・`binwalk` は、入っていれば使います。

U-Boot を止めて、シリアルのコンソール越しに SPI フラッシュを取り出す例です。

```python
from hwntools import *

ub = UBoot(serial("/dev/ttyUSB0", 115200)); ub.interrupt()    # now power-cycle the target
ub.run("sf probe; sf read 0x82000000 0x0 0x1000000")          # flash -> RAM
ub.dump(0x82000000, 0x1000000, out="flash.bin")               # RAM -> file, resumable
```

機器が無いうちは、教材から始められます。

```console
pip install hwntools && hwn learn
```

![hwn learn の課題の一覧と、課題 1、合格の表示](https://raw.githubusercontent.com/hina-kura49/hwntools/main/docs/assets/learn.gif)

詳しい手引きは[ドキュメント](https://hina-kura49.github.io/hwntools)にあります。

## しくみ

- **中心の部分は、ほかの Python パッケージに頼らない。** 実際のシリアルポートを使うときだけ、`hwntools[serial]` で pyserial を足します。
- **コマンドの前の待ちを減らした（0.4.0）。** 毎回 20 ミリ秒待つのをやめました。どれだけ速くなったかは[測った記事](/articles/hwntools-adaptive-wait/)に書いています。
- **取り出しは途中から続けられる。** `ub.dump()` は、途中で止まっても同じ呼び出しで再開できます。
- **抜けたアダプターを待つ（0.4.0）。** `serial(..., reconnect=True, reconnect_timeout=60)` とすると、USB シリアルのアダプターが外れても戻るのを待ちます。USB の VID / PID / シリアル番号で同じものを探し直し、同じ設定で開き直します。`UBoot.dump()` は、最後に取り終えたかたまりから続けます。
- **シミュレーターで先に書ける（0.4.0）。** `FakeUBoot` が `sf probe` と `sf read` に答えるので、「SPI フラッシュを RAM に写し、RAM を取り出す」流れを、基板が届く前に書いて試せます。
- **書き込みには歯止めがある。** フラッシュや U-Boot の環境への書き込みは、`force=True` を渡さないかぎり `SafetyError` になります。

## 注意と今後

- ボーレートの自動判定・OpenOCD・SPI フラッシュ・Rust 製の道具との連携は、まだ試験的な機能です。模擬の機器でしか試していないので、実機での報告を [Issue](https://github.com/hina-kura49/hwntools/issues) で歓迎します。
- 自分の持ち物か、調べる許可を得た機器にだけ使ってください。
- 配線の前に、相手の機器の信号の電圧（1.8 V・3.3 V・5 V）を確かめてください。
- 使う前に、ドキュメントの [Safety and legal](https://hina-kura49.github.io/hwntools/safety/) を読んでください。
- hwntools 自体の脆弱性を見つけたときは、`SECURITY.md` の手順で非公開で知らせてください。
