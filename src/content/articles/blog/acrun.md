---
title: "AtCoder の例題を取ってきて手元で試すコマンド acrun"
slug: acrun
date: 2026-12-20
kind: blog
field: development
summary: "AtCoder の例題をまとめて取得し、1 つのコマンドで全部を手元で試して、提出の準備までするコマンド acrun の紹介です。Rust 製で、Neovim からも使えます。"
comment: "例題を一個ずつコピペして試すの、地味に時間食うんだよね。全部まとめて一発で回せるだけで、コンテスト中の気持ちの余裕がだいぶ違う。"
draft: true
status: "✍️ 書きかけ（書き終えると順番が来ます）"
queue: 10
---

acrun は、[AtCoder](https://atcoder.jp)（競技プログラミングのコンテストのサイト）用の小さなコマンドです。コンテストの例題をまとめて取ってきて、1 つのコマンドで全部の例題を手元で試し、どの例題がなぜ落ちたかを見せます。全部通ったら、コードをコピーして提出ページを開きます。

[hina-kura49/acrun（GitHub）](https://github.com/hina-kura49/acrun)

![acrun new で例題を取得し、acrun test で結果を見て、acrun submit で提出ページを開くデモ](https://raw.githubusercontent.com/hina-kura49/acrun/main/docs/demo.gif)

## 作ったきっかけ

<!-- ここは自分の言葉で書く: なぜ作ったか、どんな場面で困っていたか -->

## できること

- **`acrun new abc387`**: 問題ごとのフォルダに、解答のファイル・全部の例題・問題文（`problem.md`）を用意します。番号でも、コンテストの URL でも指定できます。
- **`acrun test`**: 全部の例題を走らせて、`AC`（正解）・`WA`（不正解）・`RE`（実行時エラー）・`TLE`（時間切れ）を表示します。落ちた例題は、入力・期待する出力・自分の出力を見せます。
- **`acrun submit`**: コードをクリップボードにコピーして、提出ページを開きます。貼り付けて提出するのは自分です。
- **`acrun problems`**: 端末の中で AtCoder の全部の問題を難易度つきで一覧にします。コンテストの種類や難易度の色、未解決かどうかで絞り込み、ランダムに 1 問選び、Enter でその問題のフォルダを用意できます。
- **Neovim から使う**: `<leader>at` で保存して例題を走らせ、`<leader>as` でコードをコピーして提出ページを開きます。Neovim 0.10 以降が必要です。
- **言語を足せる**: 最初から `python`・`pypy`・`cpp`・`rust` が入っています。設定ファイルに `file`・`build`・`run` を書けば、ほかの言語も足せます。

`tests/` に `my-1.in` と `my-1.out` を置けば、自分で作ったケースも一緒に試せます。

## 使い方

Homebrew（macOS・Linux）で入れます。

```sh
brew install hina-kura49/tap/acrun
```

シェルのスクリプト（macOS・Linux）でも入ります。

```sh
curl --proto '=https' --tlsv1.2 -LsSf https://github.com/hina-kura49/acrun/releases/latest/download/acrun-installer.sh | sh
```

Windows は PowerShell で入れます。

```powershell
powershell -ExecutionPolicy Bypass -c "irm https://github.com/hina-kura49/acrun/releases/latest/download/acrun-installer.ps1 | iex"
```

入れたあとの最初の一歩は、次の 3 つです。

```sh
acrun new abc387
acrun test
acrun submit
```

`acrun test` と `acrun submit` は、`acrun new` が作った問題のフォルダの中で実行します。

Neovim では、[lazy.nvim](https://github.com/folke/lazy.nvim) なら次のように書きます。

```lua
{
  "hina-kura49/acrun",
  config = function()
    require("acrun").setup()
  end,
}
```

## しくみ

acrun は、AtCoder に触れる部分をできるだけ小さくしています。

- **例題の取得**: 問題のページを 1 回読むだけです。AtCoder には公開の API（プログラムから使う窓口）がないので、ページの HTML を読んでいます。
- **テスト**: すべて手元で動きます。比べ方は AtCoder の採点と同じで、空白で区切った単位ごとに比べ、行末の空白や最後の改行の有無は気にしません。例題は同時に試します（CPU の数まで）。`TLE` は問題の制限時間の 2 倍で判定し、制限時間を超えて正解したものには印を付けます。
- **提出**: 何も送信しません。コピーして提出ページを開くだけなので、パスワードも要りません。
- **例題を探す 3 つの手がかり**: 「入力例 1」のような見出しで探し、見つからなければ別の 2 つの手がかりで探します。見出し以外で見つけたときは、確かめるよう警告を出します。
- **画面の変化を毎日確かめる**: GitHub Actions が毎日 AtCoder のページを確かめ、例題が取れなくなると `atcoder-change` の issue が自動で立ちます。
- **問題の一覧は AtCoder Problems から**: `acrun problems` の一覧・難易度・自分の提出は、有志の無料サービス [AtCoder Problems](https://kenkoooo.com/atcoder/) の API から取ります。取ったものは手元に保存し、取り直すのは 1 日に 1 回まで、取得のあいだは 1 秒以上あけます。

Rust で書かれていて、一覧の画面には ratatui と crossterm（端末に画面を描くライブラリ）を使っています。macOS の実行ファイルは Developer ID で署名し、Apple の公証（Apple による安全確認）を受けています。

## 注意と今後

- 開催中のコンテストの問題は、ログインしないと見られません。AtCoder のログイン画面には画像認証があるので、acrun はパスワードでログインできません。ブラウザでログインして `REVEL_SESSION` のクッキーの値をコピーし、`acrun login` で貼り付けます。値は `~/.config/acrun/session` に、本人だけが読める権限（`600`）で保存されます。パスワードと同じように扱ってください。終わったコンテストでは要りません。
- AtCoder の画面が変わると、例題を取れなくなることがあります。そのときは「AtCoder の画面が変わったかもしれない」と表示し、記入済みの issue を開くリンクを出します。直った版は `brew upgrade acrun` で入ります。
- AtCoder に取りに行くのは `new` と `fetch`、それに `acrun problems` で Enter を押したときだけです。AtCoder に負担をかける使い方はしないでください。
- レーティングの付くコンテストで道具を使う前に、AtCoder のルール（とくに生成 AI と自動化について）を確かめてください。
- acrun は、AtCoder Problems とは関係のない個人の道具です。

ライセンスは Apache-2.0 か MIT のどちらかを選べます。
