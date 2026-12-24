---
title: "Mac のアプリのアイコンを、好きな色と見た目にそろえる Hue を作った"
slug: hue
date: 2026-12-20
kind: blog
field: development
summary: "Mac のアプリのアイコンを、アプリごとに色と見た目を選んで塗り替える Hue の紹介です。Liquid Glass 風のスタイルと、デスクトップのウィジェットもあります。"
comment: "Dock のアイコン、色がバラバラなのがずっと気になってた。そろえるだけで画面が落ち着くの、自分でもちょっと意外だった。"
draft: true
status: "✍️ 書きかけ（書き終えると順番が来ます）"
queue: 43
---

Hue は、Mac のアプリのアイコンを塗り替えて、見た目をそろえるアプリです。アプリごとにスタイルと色を選べるほか、テーマを 1 回押すだけで全部に当てたり、macOS 26 / iOS 26 の Liquid Glass 風の見た目（Clear・Clear Dark・Tinted・Dark）にしたりできます。当てる前に前後の見本が出て、いつでも全部を元に戻せます。無料・オープンソース（MIT）です。

[hina-kura49/hue（GitHub）](https://github.com/hina-kura49/hue)

![Liquid Glass のスタイルにした Hue のウィンドウ。見本のアイコンに Clear のテーマを当てた前後が並んでいる](https://raw.githubusercontent.com/hina-kura49/hue/main/docs/window.png)

## 作ったきっかけ

<!-- ここは自分の言葉で書く: なぜ作ったか、どんな場面で困っていたか -->

## できること

- **9 つのスタイル**: Original・Tint・Mono・Duotone・Clear・Clear Dark・Tinted・Dark・Metal。色は自分で選べます。
- **本当に透ける**: Clear のアイコンは透明さを保つので、壁紙や Dock が後ろに見えます。
- **テーマ**: Mono・Pastel・Ghostty Dark・Clear などをまとめて当てます。写真の色からテーマを作ることもできます。
- **ガラスの素材**: Frosted・Fluted・Prism・Dew・Photo glass の 5 種類です。
- **自分の画像**: PNG・JPEG・HEIC・SVG・ICNS などをアプリに落とすと、アイコンや、ガラスに載せる図柄として使えます。
- **レシピ**: 図柄の切り抜き方を調整して小さな JSON として保存し、共有できます。
- **デスクトップのウィジェット**: 時計・カレンダー・天気・システム・写真・GitHub のスター数・ccbar の使用量・自作の JSON ウィジェットを、テーマに合わせたガラスで出します。
- **ランチャーと Home overlay**: アプリをまとめてデスクトップに置けます。`⌃⌥⌘Space` で、全部のランチャーを画面の上に重ねて出します。
- **更新への追従（任意）**: アプリの更新でアイコンが戻ったとき、メニューバーの手伝い役が当て直します。
- **コマンドライン**: `huectl list`、`huectl apply-theme --theme clear Slack Notion`、`huectl restore-all` などがあります。

画面の言語は、英語・日本語を含む 9 つです。

![8 つの見本のアプリを、すべてのスタイルで並べたもの](https://raw.githubusercontent.com/hina-kura49/hue/main/docs/styles.png)

## 使い方

1. [Releases](https://github.com/hina-kura49/hue/releases/latest) から `Hue-1.2.0-macOS.dmg` を落として開きます。
2. 開いたウィンドウで、**Hue** を **Applications** フォルダへドラッグします。
3. Applications から Hue を開きます。Developer ID で署名し、Apple の公証（配布前の自動検査）を受けているので、ほかのアプリと同じように開けます。
4. はじめての起動で出る 5 枚の案内に沿って、許可を出します。あとはテーマを選び、見本を確かめて、右下の **Apply**（`⌘↩`）を押します。

macOS 14 以降、Apple シリコンと Intel の両方で動きます。Dock に古いアイコンが残るときは、**More › Restart Dock** を選びます。絵付きの手順は[はじめての使い方](https://hina-kura49.github.io/hue/start.ja.html)にあります。

ソースから組み立てるときは、次のとおりです。

```sh
swift build
swift test
./scripts/make-app.sh
open build/Hue.app
```

## しくみ

- **アプリ本体は書き換えない。** Hue が設定するのは Finder のカスタムアイコンだけです。アプリのフォルダの中に見えない `Icon` ファイルを置き、フォルダに印を付けます。Finder の「情報を見る」に画像を貼るのと同じ方法で、アプリのコードや署名は変わりません。
- **変更はすべて記録する。** 元のアイコンと一緒に `~/Library/Application Support/Hue/applied.json` に残すので、**Restore all** で戻せます。
- **図柄を背景から切り離す。** ガラスのスタイルでは、アイコンの図柄を背景から分けます。背景が込み入っているときは、端末の中で動く Vision の切り抜きに切り替えます。
- **ガラスの向き不向きを点数にする。** 図柄がきれいに分かれるかをアプリごとに採点し、点が低いアプリには注意を出して、まとめて当てるときは飛ばします。
- **システムが持つアプリは、小さな道具で変える。** 同梱の `hue-helper` が管理者の権限で動きます。できるのは、`/Applications` と `~/Applications` にあるアプリのカスタムアイコンを入れるか外すかの 2 つだけです。
- **ウィジェットは自前で描く。** WidgetKit は使わず、macOS 26 では SwiftUI の Liquid Glass、それより前の版ではウィンドウの後ろをぼかす方法で描きます。

## 注意と今後

- デスクトップのウィジェット・アイコン・ランチャー・Home overlay は、Hue が開いているあいだだけ動きます。
- ガラスのスタイルは静止画です。板は本当に透けますが、システムの Liquid Glass のような、動く屈折やぼかしはありません。
- 図柄の切り離しは自動なので、完全ではありません。写真のように込み入った背景のアイコンは、小さくはめ込んだ形で出します。
- 任意の手伝い役を入れない場合、システムが持つアプリを変えるたびに管理者のパスワードが要ります。
- Apple が読み取り専用の場所に置いているアプリ（Safari・Mail など）は変えられません。
- Dock はアイコンを覚えているので、**Restart Dock** をしないと変わらないことがあります。
- 訳は最初の下書きの段階で、改善の手伝いを募っています。

アプリの名前とアイコンは、それぞれの持ち主のものです。Hue は、Apple やアプリの作り手と提携しているものではありません。
