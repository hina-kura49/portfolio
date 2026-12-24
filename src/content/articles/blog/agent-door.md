---
title: "AI のコーディングエージェントの通信を手元で見張る agent-door を作った"
slug: agent-door
date: 2026-12-20
kind: blog
field: security
summary: "AI のコーディングエージェントと MCP サーバーの通信を Mac の中で見張り、秘密の持ち出しやプロンプトインジェクションを見つけたら、通す前に確かめる agent-door の紹介です。"
comment: "エージェントが裏で何を送ってるか、正直ちゃんと見えてなかった。見えないものは怖いから、通す前に一回止まる場所が欲しかったんだよな。"
draft: true
status: "✍️ 書きかけ（書き終えると順番が来ます）"
queue: 41
---

agent-door は、macOS で動く、AI のコーディングエージェントのための見張り役です。Claude Code・Codex・Gemini CLI・aider・Cursor などのエージェントと、それらが動かす MCP サーバー（AI に道具を足すための小さなプログラム）の通信を手元で調べます。危ないものを見つけると止めておき、通すかどうかを画面で聞きます。アカウントも API キーも要らず、調べた内容は Mac の外に出ません。MIT ライセンスで公開しています。

[hina-kura49/agent-door（GitHub）](https://github.com/hina-kura49/agent-door)

## 作ったきっかけ

<!-- ここは自分の言葉で書く: なぜ作ったか、どんな場面で困っていたか -->

## できること

出ていくものと入ってくるものを見て、次のときに知らせます。

- **秘密が外に出るとき**: AWS・GitHub・OpenAI・Stripe・Slack などのキー、秘密鍵、JWT、`.env` の行、`password=` の隣の乱数のような値。
- **個人のデータが出るとき**: メールアドレス、電話番号（日本の書き方を含む）、カード番号、マイナンバーの候補。
- **初めての宛先にデータが出るとき**: 見たことのないホストへの、本文つきの最初の要求。
- **取り込んだ内容がエージェントを操ろうとするとき**: 英語と日本語のプロンプトインジェクション（AI への指示を紛れ込ませる攻撃）。HTML のコメント、`display:none`、見えない文字、base64 に隠したものも調べます。
- **MCP サーバーがおかしな動きをするとき**: 道具の説明に隠した指示（tool poisoning）、前回から変わった道具の定義（rug pull）、道具の結果に入った指示、引数として渡される秘密。

知らせには、どのプロセスが通信したか（`curl ← bash ← claude ← zsh ← Terminal` のような親子の並び）も出ます。

ほかに 2 つの機能があります。

- **点検（`agent-door scan`）**: エージェントと MCP の設定、指示のファイル、スキルを読んで、安全さを点数にします。何も実行せず、どこにも送りません。安全に直せるものは **Fix** で直し、**Undo** で戻せます。
- **push の見張り（`agent-door guard`）**: `git push` で公開される中身を調べ、`Co-Authored-By:` の行や `claude/` のブランチ名など、エージェントの跡が公開の履歴になる前に確かめます。コミットは書き換えません。

![点検の画面。安全さの点数は 55 で、直すものが 3 つあり、1 つを直してから元に戻している](https://raw.githubusercontent.com/hina-kura49/agent-door/master/docs/checkup-ja.gif)

## 使い方

ターミナルを使わない入れ方です。

1. [最新のリリース](https://github.com/hina-kura49/agent-door/releases/latest)から `AgentDoor-…-macOS.dmg` を落として開き、**AgentDoor** を **Applications** へドラッグします。
2. Applications から AgentDoor を開きます。短い案内が開き、メニューバーに門のアイコンが出ます。見張りはこの時点で始まっています。
3. 案内に沿って進み、**自動でつなぐ**（英語の表示では Connect automatically）を押します。変える前に設定の控えを取り、**元に戻す**（Undo）でいつでも戻せます。
4. ターミナルを開き直して、いつもどおり `claude` と打ちます。

macOS 13 以降、Apple シリコンと Intel の両方で動きます。Homebrew や cargo でも入れられます。

```sh
brew install --cask hina-kura49/tap/agent-door   # menu bar app (signed, notarized) + CLI
# or build from source with Homebrew (CLI + unsigned app; also offers `brew services`):
brew install hina-kura49/tap/agent-door
# or with cargo (CLI only):
cargo install --path .

agent-door init        # creates a local CA, prints its fingerprint
open -a AgentDoor      # protection is on
agent-door scan        # check-up
```

エージェントを 1 つずつ通すこともできます。そのプロセスと子だけが agent-door を通ります。

```sh
agent-door run --ask -- claude
agent-door run --ask -- codex
agent-door tail                   # what was found / blocked
```

手元の MCP サーバーは、次のように包みます。

```sh
claude mcp add github -- agent-door mcp --ask --name github -- npx -y @modelcontextprotocol/server-github
```

## しくみ

- **手元のプロキシで通信を見る。** `agent-door run` は、起動する子のプロセスにだけ `HTTPS_PROXY` などの環境変数を渡し、通信を `127.0.0.1` のプロキシ（通信の中継役）に通します。シェルやほかのアプリの設定には触れません。
- **手元の認証局（CA）を使う。** 初回に CA を作り、起動するエージェントにだけ渡します（`NODE_EXTRA_CA_CERTS` など）。そのため、Claude Code を見張るだけなら、Mac に鍵を信頼させる設定は要りません。信頼させるのは任意で、初期設定ではオフです。
- **2 つの動き方がある。** detect（既定）は通信をそのまま通し、裏で調べて記録します。ask（`--ask`）は通す前に調べ、見つけたら止めて **Block / Allow this session / Always allow** を聞きます。60 秒答えが無ければ止めます。
- **MCP は標準入出力の間に入る。** 手元の MCP サーバーは標準入出力で話すので、プロキシからは見えません。`agent-door mcp` が間に入り、`tools/call` の引数と結果、`tools/list` の説明と定義の変化を調べます。
- **記録は改ざんが分かる形で残す。** `audit.jsonl` の各行に、前の行の SHA-256 を入れます。`agent-door verify` で、書き換えや削除を確かめられます。
- **秘密は全文を残さない。** 残すのは、伏せ字にした見本と、短く切った SHA-256 だけです。

## 注意と今後

- 見えるのは `HTTPS_PROXY` に従う通信だけです。従わないプロセスや、証明書を固定しているプロセスは通り抜けます。システム全体を見るための Network Extension は、予定の段階です。
- 遠隔（HTTP）の MCP サーバーは、`agent-door mcp` ではなくプロキシの側で見ます。
- 判定は経験則なので、誤検知（攻撃の例を引用した文書など）も、見逃し（言い換えたインジェクション）もあります。
- ask では、2 MiB を超える応答は先に通し、裏で先頭の 2 MiB を調べます。ストリーミングの応答（SSE）は止めません。
- クライアントとの間は HTTP/1.1 で、zstd で圧縮された本文は展開しません。
- CA を信頼させているあいだは、CA の鍵を読める人が、macOS の信頼の仕組みを使うアプリに対して Web サイトになりすませます。要らなければ信頼させないままにします。
