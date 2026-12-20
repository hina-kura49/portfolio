---
title: Claude Code の 7 日枠を、メニューバーにいつも出しておくアプリを作った
slug: ccbar-menubar
date: 2026-12-20
kind: blog
field: development
summary: Claude Code の利用枠の残りを、macOS のメニューバーにいつも出しておく小さなアプリ ccbar を作りました。きっかけと、しくみの話です。
draft: true
---

<!-- 下書き（2026-12-12）。出す前に: 実際の体験の部分を自分の言葉に直す・スクリーンショットを差し替える・数字を今の版で確かめる -->

## 作ったきっかけ

Claude Code を毎日使っていると、7 日の利用枠が気になってきます。

<!-- ここは実体験に差し替える。例: 大きなリファクタリングの途中で枠が尽きて止まった日のこと -->
大きめの作業の途中で枠が尽きて止まり、続きは数日後、ということがありました。残りを確かめるには `/usage` を打つしかありません。作業の合間に何度も打つのは面倒で、打ち忘れたころに限って止まります。

そこで、**残りがいつも目に入る場所に出しておけばいい**と思い、macOS のメニューバーに出す小さなアプリを作りました。

[https://github.com/hina-kura49/ccbar](https://github.com/hina-kura49/ccbar)

## できること

![ccbar のデモ](https://raw.githubusercontent.com/hina-kura49/ccbar/main/docs/demo.gif)

- メニューバーに `7d 59%` のように、7 日枠の消費率を出します。
- 押すと、回復する時刻と、回復までの残り時間が出ます。
- 枠が回復したら、macOS の通知で知らせます。

## 使っている場面

- **木曜の夜、大きな作業を始めるか迷うとき。** `7d 86%`、回復は土曜の朝、と見えれば、その作業は土曜に回せます。
- **何日もかかる作業の配分。** 毎朝ひと目見れば、今のペースで足りるかがわかります。
- **回復した瞬間。** 通知が来るので、`/usage` を何度も打たずに済みます。

## しくみ: status line から値を受け取るだけ

Claude Code には、画面の下に好きな情報を出す **status line** の仕組みがあります。設定したコマンドに、Claude Code が JSON で状態を渡してくれます。Pro / Max の契約では、その中に利用枠の値も入っています。

ccbar はこの値を受け取って、メニューバーのアプリに渡しているだけです。そのため初期設定では、

- API を呼びません。
- ログイン情報（トークン）も読みません。

設定は `~/.claude/settings.json` に数行を足すだけです。

```json
{
  "statusLine": {
    "type": "command",
    "command": "/Applications/CCBar.app/Contents/MacOS/ccbar-cli tap"
  }
}
```

初回の起動で出る案内から「自動でつなぐ」を押せば、この設定も入れてくれます（元のファイルは控えてあり、戻せます）。

<!-- 技術の話を足すならここ: 受け取った値をアプリに渡す方法、すでに status line を使っている人との共存など。実装を見て確かめてから書く -->

## 注意

- ターミナルで Claude Code を使う人向けです。status line はターミナルの Claude Code でしか動かないため、クラウドのセッションだけの人には今は対応していません。
- 任意の「ライブの使用量」をオンにすると、クラウドのセッションの分も数えます。ただし公式に公開された仕組みではないので、予告なく使えなくなることがあります。

## 入れ方

[最新版の DMG](https://github.com/hina-kura49/ccbar/releases/latest/download/CCBar-macos-universal.dmg) を開き、CCBar を Applications にドラッグして起動します。macOS 13 以降、Apple シリコンと Intel の両方で動きます。手順は写真付きの[使い方のページ](https://hina-kura49.github.io/ccbar/guide.ja.html)にもあります。

無料・オープンソース（MIT）です。不具合や欲しい機能があれば、GitHub の issue で教えてください。
