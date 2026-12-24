---
title: "ただの .md ファイルで書く、手元で完結するノートアプリ Jot を作った"
slug: jot
date: 2026-12-20
kind: blog
field: development
summary: "選んだフォルダの .md ファイルをそのまま読み書きする Markdown のノートアプリ Jot の紹介です。ブロックエディタ、コマンドパレット、Vim モードがあります。"
comment: "ノートはアプリに閉じ込めずに、ただの .md で持っておきたい。いつでもほかの道具で開けるっていう安心感が大きい。"
draft: true
status: "✍️ 書きかけ（書き終えると順番が来ます）"
queue: 19
---

Jot は、手元で完結する Markdown のノートアプリです。ノートは、自分で選んだフォルダの中のただの `.md` ファイルで、データベースも独自の形式も使いません。macOS と Linux で動き、無料・オープンソース（MIT）です。

[hina-kura49/jot（GitHub）](https://github.com/hina-kura49/jot)

![左の Jot で Vim のキーを使ってノートを書き、右のターミナルでは AI のコーディングエージェントが同じ .md ファイルを読んで答えている](https://raw.githubusercontent.com/hina-kura49/jot/main/docs/images/demo.gif)

## 作ったきっかけ

<!-- ここは自分の言葉で書く: なぜ作ったか、どんな場面で困っていたか -->

## できること

- **ただの Markdown ファイル**: フォルダを指定すると、その中の `.md` を直接読み書きします。ほかのエディタや、ターミナルの AI エージェントも、同じノートをそのまま開けます。書き出しの手間はありません。
- **ブロックエディタ**: `# `・`- `・`[] `・`> ` と打つと、その行が見出し・箇条書き・チェックリスト・引用になります。`/` でブロックのメニューが出ます。コードブロックには色分け・言語の選択・コピーのボタンが付き、`mermaid` のブロックは図として描きます。
- **Vim モード（任意）**: `NORMAL` / `INSERT` と、`b` や `o` などの移動が使えます。日本語の IME がオンのあいだも動きます。
- **コマンドパレット**: `⌘K`（Linux では `Ctrl+K`）で、ページの題・全文・コマンドを 1 つの入力欄から探します。
- **すぐにメモ**: `⌃⌥Space` を押すと、どのアプリからでも小さな窓が開き、受け皿のノートの末尾に書き足します。
- **ページの木**: ページとフォルダを入れ子にし、ドラッグで並べ替えます。動かすと、ページ同士のリンクも書き換えます。
- **そのほか**: 明るいテーマと暗いテーマ、ページ内の検索（`⌘F`）、ページを 1 つの HTML ファイルに書き出す機能（`⌘⇧H`）があります。

![コマンドパレットに、合うページと全文検索の結果が並んでいる](https://raw.githubusercontent.com/hina-kura49/jot/main/docs/images/palette.png)

## 使い方

**macOS**

1. [.dmg をダウンロード](https://github.com/hina-kura49/jot/releases/latest/download/Jot-macos-universal.dmg)して開きます。
2. 開いたウィンドウで、**Jot** を **Applications** フォルダへドラッグします。
3. Applications から Jot を開きます。Developer ID で署名し、Apple の公証を受けています。はじめての 1 回だけ、インターネットから落としたアプリを開くかを macOS が聞きます。

**Linux**

[AppImage](https://github.com/hina-kura49/jot/releases/latest/download/Jot-linux-x86_64.AppImage) を落として `chmod +x` して動かすか、[.deb](https://github.com/hina-kura49/jot/releases/latest/download/Jot-linux-amd64.deb) を入れます。

```sh
sudo apt install ./Jot-linux-amd64.deb
```

はじめての起動で出る案内で、ノートを置くフォルダを決めます。**おすすめの場所に作る** を押すと `~/Documents/Jot` ができます。好きなフォルダを選んでもかまいません。空のフォルダには短い手引きのノートが入り、すでにノートがあるフォルダには手を加えません。

動画つきの手順は[はじめての人向けの手順](https://hina-kura49.github.io/jot/guide.ja.html)にあります。

ソースから組み立てるには、Node.js と Rust が要ります。

```sh
git clone https://github.com/hina-kura49/jot.git
cd jot
npm install
npm run build:app   # → src-tauri/target/release/bundle/macos/Jot.app
```

## しくみ

- **3 つの部分に分かれている。** 画面は `src/`（React・TypeScript・Milkdown）、ノートのフォルダを扱う部分は `core/`（Rust）、アプリの外枠は `src-tauri/`（Tauri 2）にあります。
- **触っていないところは変えない。** 手を入れていないブロックは、1 バイトも変えずに書き戻します。そのため、開いて保存しただけでは差分が出ません。
- **書いたそばから保存する。** 保存の操作は要りません。
- **案内は自分で確かめる。** はじめての起動の案内は、Jot が入っているかを確かめ、フォルダができると ✓ を出します。この案内と、1 回押すだけのフォルダ作りは、v1.1.0 で入りました。`⌘K` を押して「案内」と打つと、もう一度見られます。

## 注意と今後

- アプリの画面は、いまのところ日本語です。
- 機能・Vim モード・開発の手引きなどの詳しい文書も、いまは日本語だけです。
- 対応しているのは macOS と Linux です。
- 不具合の報告や修正の提案は、GitHub の issue と pull request で受け付けています。
