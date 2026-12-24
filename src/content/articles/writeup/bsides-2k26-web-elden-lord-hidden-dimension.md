---
title: "スマグリングの見立て・途中まで｜BSides Algiers 2k26 Hidden Dimension writeup"
slug: bsides-2k26-web-elden-lord-hidden-dimension
date: 2026-12-19
kind: writeup
field: security
summary: "自作のプロキシが閉ざしているパスに届かせる問題の、解き切れていない途中までの記録。確かめられたことと、問題文から立てた HTTP リクエストスマグリングの見立て、次の手順をまとめた。"
comment: "スマグリングの見立てまでは立てたけど、届かなかった。次に似た構成を見たら、ここから続きをやりたい。"
draft: true
status: "⏳ 2027/01/31 公開予定"
queue: 48
---

BSides Algiers 2k26 CTF の web の問題「Elden Lord: The Hidden Dimension」の writeup。この問題は解き切れていない。途中までの記録で、プロキシとバックエンドで要求の区切りの数え方が食い違う点（HTTP リクエストスマグリング）を狙う、という見立てまでをまとめる。

> The proxy bars every door marked for the hidden world. But the gate and the keep do not
> count a request the same way, and in that seam a second request slips through, and the
> veil is parted.

- 接続先: `https://web-elden-lord.challenges.bsides.shellmates.club`（Elden Lord の連作 5 問で共通）
- 配布物: `dist.zip`（`proxy/main.go`・`proxy/go.mod`・`backend/server.js`・`Dockerfile`・`docker-compose.yml`・`start.sh`・`README.md`）
- タグ: web
- フラグ: 取れていない

## 状況

時間内に手を付けきれず、未解答で終わった。配布物は取得しただけで、ソースの読み込みもサーバーでの確認もできていない。以下は、確かめたことと、問題文からの見立てを分けて書く。

## 確かめたこと

- 配布物の構成（上の一覧）。Go で書かれた自作のプロキシ（`proxy/main.go`）と、Node.js のバックエンド（`backend/server.js`）の 2 段構え。
- 同じサーバーのほかの問題を解く中で分かったこと:
  - サイトは Express。GET の応答に `Server: EldenPortalProxy` が付く（自作のプロキシを通っている）。
  - 入り方は連作で共通: `POST /register`（form: username, email, password）→ `POST /login` → `POST /api/prologue/complete`（JSON `{}`）。後半の入口は `/lands-between` で、`POST /lands-between/api/crossing/seen`（JSON `{}`）で入れる。
  - JSON の POST は `Content-Type: application/json` を付けないと `{"error":"Unauthorized"}` が返る（認証切れと紛らわしい）。
  - サイト内のプロフィールに「Great Runes」の欄があり、Mohg（The Second Dimension）がこの問題に当たるらしい。

## 見立て（未検証）

- 問題文の「門（gate）と砦（keep）で要求の数え方が違う」「その継ぎ目から 2 つ目の要求がすり抜ける」は、**HTTP リクエストスマグリング**の説明そのもの。プロキシとバックエンドで、要求の本体の長さの決め方（`Content-Length` と `Transfer-Encoding` のどちらを信じるか、など）が食い違うと、プロキシには 1 つに見える要求の中に、バックエンドには 2 つ目として読まれる要求を埋め込める。
- 「プロキシは隠された世界への扉をすべて閉ざす」ので、プロキシがパスで止めている内部向けの口に、埋め込んだ 2 つ目の要求で届かせるのが狙いと思われる。
- 連作のほかの問題を解いたチームメイトのメモによると、`/lands-between` 側（Second Dimension）の検索は文字列をつないで SQL を作っているとのこと（未検証）。スマグリングで届いた先にさらに SQL の穴がある、という 2 段の可能性がある。

## 次にやること

1. `proxy/main.go` を読み、プロキシが何を見て要求を止めているか（パスの判定）と、本体の長さをどう決めているかを確かめる。
2. `backend/server.js`（と Node.js の HTTP の解釈）で、同じ要求がどう読まれるかを比べ、食い違う組み合わせを特定する。
3. 手元で `docker-compose.yml` から同じ構成を立て、自分の接続の中だけで 2 つ目の要求が通ることを確かめる。
4. 本番は HTTPS の入口を通るので、HTTP/1.1 のまま届くか（入口で作り替えられないか）を確かめる。

## 学び

- 連作の問題は入口の手順やサイトの構成が共通なので、1 問目で分かったこと（入り方、ヘッダーの癖）を早めにまとめておくと、後の問題の立ち上がりが速い。
- 配点の高い問題に手を付ける順番が遅かった。配布物のソースを読むだけなら並行で進められたので、取得した時点で読み始めるべきだった。
