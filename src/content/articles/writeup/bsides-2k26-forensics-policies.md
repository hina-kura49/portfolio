---
title: "cpassword を公開の鍵で戻す｜BSides Algiers 2k26 Policies writeup"
slug: bsides-2k26-forensics-policies
date: 2026-12-19
kind: writeup
field: security
summary: "Windows のグループポリシーの基本設定（GPP）に残った cpassword を、公開されている AES-256 の鍵で復号し、出てきたパスワードで zip を開ける forensics の問題の記録。"
comment: "cpassword の鍵が公開されてるの、知ってると一瞬で終わる。昔の設定が残ってるだけで危ないっていう典型だと思う。"
draft: true
status: "⏳ 2027/01/15 公開予定"
queue: 29
---

BSides Algiers 2k26 CTF の forensics の問題「Policies」の writeup。グループポリシーの設定に残った cpassword は、鍵が公開されているので誰でも元のパスワードに戻せる。

> Policies ... , hmm

- 接続先: なし（配布物だけで解ける）
- 配布物: `Policies.zip`（3718 バイト）
- タグ: windows
- フラグ: `shellmates{QU1CK_D0P4M1N3_B3F0R3_R34L1TY_H1T}`

## 最初に見たもの

`Policies.zip` を開くと 4 つのファイルが出る。

```
Policies/README.txt
Policies/handover.zip
Policies/SYSVOL/shellmates.local/Policies/{B8F73A60-47EF-4DB4-B9F8-D37F3C542E81}/GPT.INI
Policies/SYSVOL/shellmates.local/Policies/{B8F73A60-47EF-4DB4-B9F8-D37F3C542E81}/Machine/Preferences/Groups/Groups.xml
```

`README.txt` の中身:

```
An old workstation deployment bundle turned up during the archive migration.
The handover note says the archive password matched the archive service account
when this policy snapshot was taken. Recover the handover.
```

`handover.zip` には `flag.txt`（126 バイト）が 1 つだけ入っていて、パスワードがかかっている。

`Groups.xml` には、アカウント `archive_svc` の設定があり、`cpassword` という属性が付いている。

```xml
<User ... name="archive_svc" ...>
  <Properties action="U" ... description="Legacy archive handover account"
    cpassword="p0W3Om4YaoyoZ6NlfNGsVZAxeYn2fu+XpZ9Y1TwA5PP4+WeWULt7Qg6GZqt7HLLRM/4TBjgPoM1y86jqB4pG5RlVDJveCw1+laMNXE3xaEk"
    ... userName="archive_svc"/>
</User>
```

## 見立て

- `SYSVOL` は、Windows のドメインで全端末に配る設定（グループポリシー）の置き場。
- `Groups.xml` は「グループポリシーの基本設定」（GPP）で、端末のローカルアカウントを作る・変える設定。
- `cpassword` は、そのアカウントのパスワードを AES-256 で暗号化して Base64 にしたもの。ただし**暗号の鍵は全世界共通で、Microsoft が文書で公開している**。だから `cpassword` が読めれば、誰でも元のパスワードに戻せる（MS14-025 として知られる問題）。
- README は「zip のパスワードは、この時点の archive サービスアカウントのパスワードと同じ」と言っている。つまり `cpassword` を戻せば `handover.zip` が開く。

## 解き方

1. `Groups.xml` から `cpassword` の値を取り出す。
2. Base64 は 4 文字区切りなので、長さが 4 の倍数になるよう末尾に `=` を足す（値は 107 文字なので `=` を 1 つ）。
3. 公開されている鍵で AES-256-CBC の復号をする。
   - 鍵（16 進）: `4e9906e8fcb66cc9faf49310620ffee8f496e806cc057990209b09a433b66c1b`
   - IV（初期値）: 0 が 16 バイト
4. 出てきたバイト列は UTF-16LE（1 文字 2 バイト）なので、UTF-8 に直す。
5. 得られた文字列を `handover.zip` のパスワードにして開く。

## スクリプトの要点と実行結果

```sh
C='p0W3Om4Y...xaEk='
echo "$C" | openssl enc -d -aes-256-cbc -A -a \
  -K 4e9906e8fcb66cc9faf49310620ffee8f496e806cc057990209b09a433b66c1b \
  -iv 00000000000000000000000000000000 | iconv -f utf-16le -t utf-8
```

実行結果:

```
6VocjlW5DAldrgK8h6JyuD-jw_tlsOvK
```

これをパスワードにして展開する。

```
$ 7z x -p'6VocjlW5DAldrgK8h6JyuD-jw_tlsOvK' handover.zip
$ cat flag.txt
Congrats, this was just a quick warmup, now you will start the real challenges

shellmates{QU1CK_D0P4M1N3_B3F0R3_R34L1TY_H1T}
```

## つまずいた点・学び

- Python の `cryptography` が入っていない環境だったので、`openssl` コマンドだけで復号した。`-K` と `-iv` を 16 進でじかに渡せば、鍵の導出なしで復号できる。
- `openssl` の `-A` は「Base64 を 1 行として読む」の意味。付けないと、長い 1 行の Base64 を読めずに空の結果になる。
- `cpassword` は「暗号化されているから安全」に見えるが、鍵が公開されているので平文と同じ。SYSVOL はドメインの利用者なら誰でも読めるので、実際の環境でもよく狙われる。
- `flag.txt` は ASCII だけで、見えない文字などの仕掛けは無かった。
