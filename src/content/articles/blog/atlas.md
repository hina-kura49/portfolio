---
title: "ハードウェア診断の案件・所見・作業をひとつにまとめる Atlas を作った"
slug: atlas
date: 2026-12-20
kind: blog
field: security
summary: "ハードウェアセキュリティ診断のチーム向けの案件管理ツール Atlas の紹介です。案件・対象機器・所見・作業をつなげて管理でき、MCP サーバーを内蔵しています。"
draft: true
status: "✍️ 書きかけ（書き終えると順番が来ます）"
queue: 16
---

Atlas は、ハードウェアセキュリティ診断のチームのための案件管理ツールです。案件・対象機器・所見（見つけた問題）・作業をつなげて管理し、自動化と、手元の AI から読み書きするための MCP サーバー（AI の道具とつなぐための共通の決まり）を備えています。コードは MIT ライセンスで公開しています。

[hina-kura49/atlas（GitHub）](https://github.com/hina-kura49/atlas)

## 作ったきっかけ

<!-- ここは自分の言葉で書く: なぜ作ったか、どんな場面で困っていたか -->

## できること

- **案件を地図にする**: 案件・対象機器・所見・作業をつなげて管理します。左のメニューから、進行中の案件の進み具合が分かります。
- **所見を追う**: 深刻度（Critical〜Info）・攻撃面・CVSS・CWE・CVE・再現手順・対策を記録します。証拠のファイルは SHA-256（中身から計算する指紋）つきで残します。
- **表とボード**: 絞り込み・並べ替え・まとめ方・出す項目を、種類ごとに覚えます。
- **ホーム**: 対応中の所見と作業、期限切れ、期間を選べるグラフ（前の期間との比較）、案件ごとの対応中の数を出します。
- **自動化**: 「きっかけ → 条件 → すること」の形で作ります。「Critical の所見に至急の作業を作る」「修正済みになったら再試験」などのひな形があります。
- **手元の AI とつなぐ**: 内蔵の MCP サーバーに、各メンバーが自分の AI の CLI から、自分の権限でつなげます。
- **チームで使う**: 複数のワークスペース、招待、役割（所有者・管理者・メンバー・閲覧のみ）があります。
- **形を変える**: 項目も、独自の種類（オブジェクト）も画面から足せます。

## 使い方

いまはリリース版の配布は無く、手元で動かす手順が README にあります。必要なものは Node 26 以上・pnpm・Docker です。

```sh
docker run -d --name atlas-db -e POSTGRES_USER=bench -e POSTGRES_PASSWORD=bench -e POSTGRES_DB=bench \
  -p 127.0.0.1:55433:5432 -v atlas-db-data:/var/lib/postgresql/data postgres:16
cp .env.example .env
pnpm install
pnpm db:seed     # 試しのデータ。過去 3 か月の流れも入る
pnpm dev         # サーバー :4100 と画面 :4173
```

`http://localhost:4173` を開き、README にある試しのアカウント（手元の開発用だけ）でログインします。

AI からつなぐときは、設定の「MCP」で鍵を作ります。各 CLI へのつなぎ方がコマンドで出ます。

```sh
<CLI> mcp add --transport http atlas http://localhost:4173/api/mcp --header "Authorization: Bearer rbm_..."
```

つないだあとは、「PRJ-1 の High の所見を見て、作業に分けて自分に割り当てて」のように頼めます。使える道具は `get_workspace`・`list_records`・`get_record`・`create_record`・`update_record`・`delete_record`・`add_comment` の 7 つです。

## しくみ

サーバーは Fastify と PostgreSQL、画面は React 19 と Vite で作っています。設計の要点は `docs/architecture.md` にまとめてあります。

- **記録はメタデータから組み立てる。** 案件・対象機器・所見・作業も、`object_definitions` と `field_definitions` の行として定義し、値は `records.data`（JSONB）に入れます。項目や独自の種類を足しても、表の作り直しは要りません。
- **変化はすべて出来事（`events`）として残す。** タイムライン・自動化・Webhook・監査は、同じ出来事を読みます。
- **入口を分けない。** 画面も自動化も MCP も、同じ `createRecord` / `updateRecord` を通ります。検証・権限・出来事の記録が一か所にまとまります。
- **自動化は深さ 3 で止める。** 自動化が起こした変化も出来事になり、また自動化を呼べるので、連鎖に上限を置いています。
- **MCP の鍵は人とワークスペースに結びつく。** その人がメンバーである間だけ、その役割の範囲で動きます。DB にはハッシュだけを置き、サーバー自身は AI を呼びません。

安全のための決めごともあります。

- セッションは HttpOnly の Cookie で、Cookie での変更の要求には `x-bench-csrf: 1` が必須です。
- パスワードは scrypt で保存し、ログインは 15 分に 10 回までです。
- 外への Webhook は、接続の直前に宛先の IP を確かめ（DNS rebinding という、名前の引き直しを悪用する攻撃も止めます）、本文に HMAC-SHA256 で署名します。
- 証拠のファイルは必ずダウンロードさせます。アイコンの画像は PNG・JPEG・WebP だけで、SVG は受け付けません。

## 注意と今後

`docs/architecture.md` には「公開前に決めること」として、次の点が挙がっています。

- メールの送信（招待・パスワードの再設定）、課金、監査ログの保存期間、バックアップ
- 添付ファイルの置き場所（いまは手元のディスク）
- サインアップで、登録済みのメールかどうかが応答から分かること
