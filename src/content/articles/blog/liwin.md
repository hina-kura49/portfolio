---
title: "GNOME のまま、窓を自動で並べてキーボードで操る liwin"
slug: liwin
date: 2026-12-20
kind: blog
field: development
summary: "Wayland の GNOME Shell の上で、窓を自動でタイル状に並べ、キーボードでフォーカスや移動をする道具 liwin の紹介です。i3 や AeroSpace の操作感を、GNOME を入れ替えずに使えます。"
comment: "タイル型の操作感は欲しいけど、GNOME を捨てるほどでもない。その間を埋めたかったんだよね。"
draft: true
status: "✍️ 書きかけ（書き終えると順番が来ます）"
queue: 5
---

liwin は、標準の GNOME Shell（Linux のデスクトップ環境）に、i3 や AeroSpace のようなタイル配置を足す道具です。窓は開いたときに自動で画面を分け合って並び、フォーカスの移動・窓の移動・並べ方の変更をキーボードで行います。デスクトップやセッションを入れ替える必要はありません。

[hina-kura49/liwin（GitHub）](https://github.com/hina-kura49/liwin)

![GNOME のデスクトップで、新しい窓が自動で隣に並び、キーボードでフォーカスと移動をする様子の図解](https://raw.githubusercontent.com/hina-kura49/liwin/main/docs/images/demo.gif)

上の画像は操作の流れを描いた図解で、画面の録画ではありません。

## 作ったきっかけ

<!-- ここは自分の言葉で書く: なぜ作ったか、どんな場面で困っていたか -->

## できること

- **自動のタイル配置。** 窓が開いたり閉じたりするたびに、GNOME のワークスペース（仮想デスクトップ）とモニターごとに並べ直します。ダイアログと大きさの決まった窓は、並べずに浮かせます。
- **キーボードで操作。** フォーカス・移動・並べ方・ワークスペースの命令を、AeroSpace 風の設定でキーに割り当てます。設定ファイルが無くても動きます。
- **GNOME と共存。** 標準の GNOME Shell の上で動きます。GNOME がすでに使っているキーは飛ばし、奪いません。
- **スクリプトから操れる。** D-Bus（Linux でプログラムどうしが話す仕組み）の窓口と `liwin` コマンドが、同じ命令の書き方を使います。
- **外に何も送らない。** 窓の題名やアプリの ID は、デーモンにも渡しません。

最初から入っているキーは次のとおりです。

| キー | 動き |
|------|------|
| `Alt+H` / `J` / `K` / `L` | 左 / 下 / 上 / 右の窓にフォーカス |
| `Alt+Shift+H` / `J` / `K` / `L` | フォーカスのある窓を左 / 下 / 上 / 右へ移動 |
| `Alt+/` | 分け方を横と縦で切り替え |
| `Alt+1` … `9` | ワークスペース 1 … 9 へ切り替え |
| `Alt+Shift+1` … `9` | フォーカスのある窓をワークスペース 1 … 9 へ移動 |

## 使い方

**Wayland の GNOME Shell 50**（x86_64 か aarch64）が必要です。次のコマンドで、自分のユーザーにだけ入ります（root は要りません）。

```sh
curl -fsSL https://github.com/hina-kura49/liwin/releases/latest/download/install.sh | bash
```

スクリプトは最新のリリースを取ってきて `SHA256SUMS` と照らし、`liwin` と `liwin-daemon` を `~/.local/bin` に置き、GNOME Shell の拡張機能を入れ、セッションと一緒にデーモンを起動する systemd のユーザーユニットを足します。入れたら、**一度ログアウトしてログインし直します**。Wayland の GNOME は、新しい拡張機能をログインのときに読み込むためです。拡張機能が有効になっていなければ、次を実行します。

```sh
gnome-extensions enable liwin@kura
```

キーを変えたいときは、`~/.config/liwin/liwin.toml` を作ります。設定ファイルを置くと、最初から入っているキーはすべて置き換わります。

```toml
config-version = 2

[mode.main.binding]
alt-h = 'focus left'
alt-j = 'focus down'
alt-k = 'focus up'
alt-l = 'focus right'
alt-shift-l = 'move right'
alt-slash = 'layout tiles horizontal vertical'
alt-1 = 'workspace 1'
alt-shift-1 = 'move-node-to-workspace 1'
```

デーモンが動いていれば、同じ命令を端末からも打てます。

```sh
liwin focus left
liwin move-node-to-workspace 2
liwin list-windows
```

## しくみ

Wayland では、ふつうのアプリはほかのアプリの窓を一覧にしたり、動かしたり、大きさを変えたりできません。全体で効くショートカットも取れません。それができるのは、コンポジター（画面を組み立てる役のプログラム。ここでは GNOME Shell）だけです。そこで liwin は、GNOME Shell の中に**薄い拡張機能**を置き、考える部分はすべて Rust のデーモン（裏で動き続けるプログラム）に持たせています。

- **拡張機能（TypeScript）**: 窓ができた・消えた・フォーカスが変わった、という出来事をデーモンに知らせ、デーモンから来た「この窓をここへ動かす」「この窓にフォーカスする」という単純な命令を実行します。並べ方の計算はしません。
- **デーモン（`liwin-daemon`）と `liwin-core`**: 窓の木構造と配置の計算を持ちます。
- **`liwin` コマンド**: D-Bus でデーモンに命令を渡します。
- **拡張機能からの呼び出しはすべて非同期です。** デーモンが遅くなったり止まったりしても、画面が固まらないようにするためです。
- **拡張機能が送るのは最小限です。** 窓の ID、ワークスペースとモニターの番号、位置と大きさだけで、題名やアプリの ID は送りません。
- **キーの衝突を先に調べます。** キーを取る前に GNOME 自身のキーの設定と見比べ、すでに使われているキーは飛ばして、デーモンの記録（`journalctl --user -u liwin`）に残します。

## 注意と今後

- 対応して試しているのは、いまのところ Wayland の GNOME Shell 50 だけです。X11 のセッションには対応していません。
- 入れたあとに何も起きないときは、まずログアウトしてログインし直します。そのうえで `gnome-extensions info liwin@kura` と `systemctl --user status liwin` を確かめます。
- キーが効かないときは、GNOME がそのキーをすでに使っていることが多く、デーモンの記録に出ます。`liwin.toml` で別のキーを選びます。
- gnome-settings-daemon のカスタムショートカットとの衝突は、まだ調べていません。

ライセンスは部分ごとに違います。GNOME Shell の拡張機能は GPL-2.0-or-later、Rust の部分（デーモンとコマンド）は MIT か Apache-2.0 のどちらかを選べます。
