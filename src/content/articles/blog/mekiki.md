---
title: "Rust のバイナリの中身を見るデスクトップアプリ Mekiki"
slug: mekiki
date: 2026-12-20
kind: blog
field: security
summary: "Rust のプログラムを開くと、入っている crate とその版・関数・逆アセンブルと逆コンパイルの結果が見えるデスクトップアプリ Mekiki（目利き）の紹介です。解析はすべて手元で行います。"
comment: "Rust のバイナリって、開いても何の crate が入ってるのか分かりにくい。中身がぱっと見えるだけで、調べるときの最初の一歩が軽くなる。"
draft: true
status: "✍️ 書きかけ（書き終えると順番が来ます）"
queue: 11
---

Mekiki（目利き）は、Rust のバイナリ（ビルドしてできた実行ファイル）の中身を見るデスクトップアプリです。ファイルを開くと、入っている crate（Rust のライブラリ）・関数・コードが見えます。macOS・Linux・Windows で動き、無料で使えます。

[hina-kura49/mekiki（GitHub）](https://github.com/hina-kura49/mekiki)

![Mekiki で Rust のバイナリを開き、crate ごとの関数を見て、関数を逆コンパイルしているところ](https://raw.githubusercontent.com/hina-kura49/mekiki/main/docs/images/mekiki-demo.gif)

## 作ったきっかけ

<!-- ここは自分の言葉で書く: なぜ作ったか、どんな場面で困っていたか -->

## できること

- **入っている crate と、その版が分かる。** 関数を、自分のプログラム・crate ごと（版つき）・標準ライブラリ・持ち主不明に分けて並べます（Symbol Tree）。
- **どの関数のコードも読める。** 逆アセンブル（機械語を命令に戻したもの）と、逆コンパイル（読みやすいコードに戻したもの）を並べて表示します。逆コンパイルの結果は Rust 風か C 風で、panic の場所と文字列の中身を横に注記します。
- **ファイルそのものの情報が見える。** セクション、セグメント、インポート、ビルドした rustc の commit、配置のおかしなところを表示します。
- **表で探せる。** Functions・Crates・Warnings の表を、並べ替えたり絞り込んだりできます。`G` を押すと、アドレス・関数・セクション・crate へ移動できます。
- **名前の消えたバイナリにも名前を付ける。** 指紋（fingerprint）のデータベースを読み込むと、名前の消えた関数に名前が付きます。信頼できるファイルを、自分のデータベースに足すこともできます。
- **Windows のファイルも読める。** インポートした関数を、コードの中に `kernel32.dll!CreateFileW` のように名前で表示します。

読めるのは、Linux の ELF と Windows の PE（`.exe` / `.dll`）で、x86-64 と x86 のものです。

## 使い方

[リリースのページ](https://github.com/hina-kura49/mekiki/releases/latest)から、自分の OS 用のファイルを取ります。

- **macOS**: `Mekiki-macos-universal.dmg` を開き、Mekiki をアプリケーションへドラッグします。
- **Linux（AppImage）**: 実行できるようにしてから起動します。

```sh
chmod +x Mekiki-linux-x86_64.AppImage
./Mekiki-linux-x86_64.AppImage
```

- **Linux（.deb）**: `sudo apt install ./Mekiki-linux-amd64.deb` のあと、アプリの一覧から起動します。
- **Windows**: `Mekiki-windows-x64-setup.exe` を実行します。SmartScreen が「発行元が不明」と出したら、**詳細情報** → **実行** を選びます。

起動したら、**File → Open**（`Ctrl+O`）でファイルを選ぶか、ファイルを窓に落とします。**Help → Tutorial** を選ぶと、Mekiki 自身の実行ファイルを練習用に開いて、使い方を案内します。

## しくみ

- **中身は unforge という Rust のライブラリ群です。** 同じリポジトリに入っています。unforge は、壊れた ELF や PE、わざと崩したファイルでもパニックせずに読み、関数を見つけ、コンパイラが残したパスやシンボルから、それぞれの関数がどの crate のものかを割り出します。
- **逆アセンブルには iced-x86 を使っています。**
- **逆コンパイルには Ghidra の逆コンパイラを使っています。** Ghidra の C++ の逆コンパイラを小さな補助プログラムにして内蔵し、必要なときに Mekiki が起動します。そのため、Java も Ghidra 本体も要りません。逆コンパイラは別のプロセスで動くので、逆コンパイラが混乱するファイルでもアプリは落ちません。
- **窓は Tauri で作っています。**
- **すべて手元で動きます。** ファイルをどこにも送らず、外へ通信もしません。ファイルは読むだけで、実行はしません。
- **macOS 版は署名されています。** v1.0.1 から、アプリと `.dmg` を Developer ID で署名し、Apple の公証（Apple による安全確認）を受けています。ビルドはリポジトリの GitHub Actions で行っています。

## 注意と今後

- 開けるのは Linux の ELF と Windows の PE（x86-64 と x86）です。
- いちばん詳しく見えるのは Rust のバイナリ（crate・版・panic の注記）です。ほかのプログラムも開けます。
- Windows 版は、SmartScreen が「発行元が不明」と表示することがあります。

ライセンスは MIT か Apache-2.0 のどちらかを選べます。内蔵している逆コンパイラの部分は Ghidra から写したもので、Apache-2.0 です。Mekiki は Rust Project や Rust Foundation とは提携していません。
