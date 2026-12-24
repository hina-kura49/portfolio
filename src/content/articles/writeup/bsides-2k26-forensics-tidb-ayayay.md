---
title: "ログと pcap で侵入を追う｜BSides Algiers 2k26 tidb ayayay writeup"
slug: bsides-2k26-forensics-tidb-ayayay
date: 2026-12-19
kind: writeup
field: security
summary: "共有の TiDB に、誰も作っていない全権限のアカウントができた事件を pcap とログから追う問題。認証に失敗した COM_CHANGE_USER のあと権限確認が効かなくなる欠陥を使った顧客と、書き換えられたサイトを特定した記録。"
comment: "認証に失敗したあとに権限確認が効かなくなるっていうの、本物の事件でもありそうで怖い。ログと pcap を突き合わせるのが楽しかった。"
draft: true
status: "⏳ 2027/01/11 公開予定"
queue: 24
---

BSides Algiers 2k26 CTF の forensics の問題「tidb ayayay」の writeup。失敗したユーザー切り替えのあとに権限確認が効かなくなる TiDB の欠陥を使った侵害を、pcap とログからたどる。

> Thornwick Sites hosts WordPress/WooCommerce stores. Every store's database lives on SiteDB, one shared
> TiDB cluster, and each site's account is granted only its own schema. Tonight the hourly grant-drift
> check found a database principal that nobody provisioned, and it holds global privileges. The SOC
> preserved a 45-minute packet capture of the SQL node, its server log, the hosting edge logs and the
> platform's own records. Find out who did it, how, and what they changed. Start with CASE-HANDOFF.md:
> it describes the evidence and the four findings to report.

- 配布物: `tidb-ayayay.zip`（80 MB、展開すると約 300 MB。`CASE-HANDOFF.md`・`EVIDENCE-REGISTER.csv`・`SHA256SUMS`・`evidence/` 以下に pcapng 291 MB と各種ログ）
- タグ: database, network
- フラグ: `shellmates{C-739904_2099704_st-ac73d0_69691}`
  - 1 つ目: 原因になった顧客の ID
  - 2 つ目: その顧客のデータベース資格情報が、権限を超える文を**最初に**実行した TiDB の接続 ID（10 進）
  - 3 つ目: 不正な主体を通して設定を書き換えられたサイトの ID
  - 4 つ目: 原因になった製品の欠陥の、TiDB の issue 番号（公開のリリースノートに載っているもの）

## 最初に見たもの

`CASE-HANDOFF.md` の要点:

- サイトごとにコンテナが 1 つ。各サイトの DB アカウント `su_<n>` は、自分のスキーマ `sdb_<n>` だけに権限がある。顧客は自分の WordPress の管理者なので、プラグインを入れて任意の PHP を動かせる。
- 主体（DB のアカウント）を作るのは `svc_siteprov` だけ。
- SiteDB は `10.84.22.11:3306`。サイトのコンテナは `10.84.17.0/24`、基盤のサービスは `10.84.22.0/24`、社内は `10.84.4.0/22`。

証拠:

| ファイル | 中身 |
|---|---|
| `sitedb-mirror/sitedb-sql-1-span-20261216T1748Z.pcapng` | SQL ノードの通信 45 分（17:48:43〜18:33:43）。TLS の分は復号できない |
| `sitedb-sql-1/tidb.log` | TiDB のサーバーログ |
| `web-edge/sites-node-0{5..8}-nginx-access.log` | ホスティング 4 台の nginx のアクセス記録 |
| `siteprov/audit.jsonl` | 主体を作る正規サービスの監査記録 |
| `credcheck/credcheck.jsonl` | 資格情報の確認役のログ（1 本の接続でユーザーを次々に切り替える） |
| `backup/dumpling.log` | 臨時バックアップのログ |
| `grant-drift/grant-drift-20261216T1834Z.json` | 事件のきっかけになった報告 |
| `inventory/sites.csv`・`service-accounts.csv` | サイトの台帳とサービス用アカウントの一覧 |

`grant-drift` の報告: 主体 `wc_cache_sync@%`、全体権限つき、パスワードの最終変更は `2026-12-16 18:06:02`。

## 見立て

- 主体が作られた時刻（18:06:02）が分かっているので、`tidb.log` のその時刻から逆にたどれる。
- 作ったのがサイトのアカウントなら、本来は権限が無い。権限確認をすり抜ける製品の欠陥があるはず。
- サイトの通信は平文なので、pcap の MySQL プロトコルで文と応答をそのまま読める。接続 ID は、サーバーの最初のあいさつ（greeting）の thread id に入っている。

## 解き方

1. **主体が作られた接続を見つける。** `tidb.log` を `wc_cache_sync` で探す。

   - 280 行目（18:06:02.602、`conn=2100668`、`addr:10.84.17.43`）: `command="Change User"` が失敗。`Access denied for user 'nx_f51200a450364e18'`。
   - 281 行目: `CRUCIAL OPERATION … create user {wc_cache_sync@% password = ***}` **`[user=]`**
   - 282 行目: `GRANT ALL PRIVILEGES ON *.* TO 'wc_cache_sync'@'%' WITH GRANT OPTION` **`[user=]`**

   ユーザー名が空のまま、主体の作成と全権限の付与が通っている。直前にあるのは「実在しないユーザーへの切り替えの失敗」。

2. **仕組みを pcap で確かめる。** 切り替え（`COM_CHANGE_USER`、コマンド番号 17）とログインを全部書き出した（`mysql_meta.tsv`）。

   ```
   tshark -r <pcapng> -Y "mysql.command==17 || mysql.thread_id || mysql.user" -T fields \
     -e frame.number -e frame.time_utc -e tcp.stream -e ip.src -e ip.dst -e mysql.thread_id -e mysql.command -e mysql.user -e mysql.schema
   ```

   `10.84.17.43` からの切り替えは 4 回で、相手はどれも `nx_` で始まる実在しない名前。その 4 本の接続の中身（`streams_attack.tsv`）:

   | 時刻 | stream | 接続 ID | 切り替え失敗のあとに送った文 | 結果 |
   |---|---|---|---|---|
   | 17:55:41 | 689 | 2098938 | `SELECT CURRENT_USER()` | エラー 1105（`Missing session variable when eval builtin`） |
   | 18:00:22 | 1072 | 2099704 | `SET GLOBAL max_allowed_packet = 67108864` | **OK** |
   | 18:01:53 | 1205 | 2099970 | `CREATE USER IF NOT EXISTS 'su_2598'@'%'`、`GRANT USAGE ON *.* …` | OK |
   | 18:06:02 | 1554 | 2100668 | `CREATE USER 'wc_cache_sync'@'%' IDENTIFIED BY …`、`GRANT ALL PRIVILEGES ON *.* …` | OK |

   どの接続も、最初は `su_2598` でログインしている。切り替えの前は同じ文が拒否され、失敗した切り替えのあとは通る。認証に失敗した `COM_CHANGE_USER` がセッションのユーザーを空にし、以後の権限確認が効かなくなっている。

3. **最初に権限を超えた接続を決める。** stream 1072 の流れ:

   ```
   118810  10.84.22.11  thread_id 2099704
   118812  10.84.17.43  login su_2598
   118817  10.84.17.43  SET GLOBAL max_allowed_packet = 67108864
   118818  10.84.22.11  error 1227   ← 拒否（SUPER か SYSTEM_VARIABLES_ADMIN が要る）
   118819  10.84.17.43  COM_CHANGE_USER nx_9fc744be602abd68
   118820  10.84.22.11  error 1045   ← 切り替え失敗
   118821  10.84.17.43  SET GLOBAL max_allowed_packet = 67108864
   118822  10.84.22.11  OK           ← 通った
   ```

   `tidb.log` の 217 行目にも `["set global var"] [conn=2099704] [name=max_allowed_packet] [val=67108864]` がある。権限を超える文が初めて通ったのはこの接続。答えは `2099704`。

4. **顧客を決める。** `inventory/sites.csv` で `su_2598` は `st-5c3a4a`（corvanestudio.test、sites-node-06）、顧客 `C-739904`（Corvane Studio）。

   裏付け 1: 作られた `wc_cache_sync` でログインしたのは `10.84.17.43` と `10.84.17.90` だけ。`10.84.17.90` はふだん `su_2469` を使うコンテナで、`su_2469` は `st-f131e9`（corvanestudioportfolio.test）。同じ顧客の 2 つ目のサイト。

   裏付け 2: `sites-node-06-nginx-access.log` に、`198.51.100.73` が corvanestudio.test で 17:54:23 に `POST /wp-login.php`、17:54:45 に `POST /wp-admin/update.php?action=upload-plugin`、17:54:48 にプラグイン `perf-cache-tools` を有効化、17:55:35 に `admin.php?page=pct-tools` を開いた記録がある。最初の試行（17:55:41）の直前。

5. **書き換えられたサイトを決める。** `wc_cache_sync` の接続は 4 本（stream 1555、1966、2507、3145）。

   - 1555（18:06:02、`10.84.17.43`）: `SELECT CURRENT_USER()` だけ。
   - 1966（18:10:42、`10.84.17.90`、接続 2101492）: `information_schema.TABLES` で全スキーマを数え、`wp_wc_orders` を持つスキーマ 12 個の注文数と売上を集計。読むだけ。
   - **2507（18:17:09、`10.84.17.90`、接続 2102574）**: `sdb_2456` の決済設定・管理者・webhook を読んだあと、フレーム 293417 で `INSERT INTO sdb_2456.wp_wc_webhooks`（名前 `Order sync`、topic `order.created`、宛先 `https://hooks.paynotify-relay.test/v2/n/4427abc384cf65985a9d`）。フレーム 293419 で `DELETE FROM sdb_2456.wp_options WHERE option_name = '_transient_woocommerce_webhook_ids_status_active'`（一時データを消して、新しい webhook を効かせる）。どちらも 1 行に作用。
   - 3145（18:24:42、`10.84.17.90`、接続 2103850）: `sdb_2652` と `sdb_3124` の注文と請求先（メール・住所・電話）を各 500 件まで読み出し。読むだけ。

   書き込みがあったのは `sdb_2456` だけ。台帳では `st-ac73d0`（marrowbyoutfitters.test、顧客 C-417374）。

6. **欠陥の番号を決める。** pcap のあいさつにあるサーバーの版は `8.0.11-TiDB-v8.5.7`。TiDB 8.5.8 のリリースノート（https://docs.pingcap.com/tidb/v8.5/release-8.5.8/）の不具合修正に、次の 1 行がある。

   > Fix the issue that `COM_CHANGE_USER` authentication failure might leave the connection in an inconsistent session state #69691

   手順 2 の動きと一致する。番号は `69691`。設定の誤りではなく製品の欠陥で、8.5.8 への更新で防げた。

### おとりと、外した理由

- **`10.84.17.32` の `su_3026_stg`**（顧客 C-640181）: 実在しないユーザーへの切り替えに 5 回失敗している。同じ欠陥を踏んではいるが、そのあとに触るのは自分のスキーマ `sdb_3026` の `wp_options` だけ（ステージング連携の時刻の更新）。権限を超えていない。
- **`10.84.17.49` の `su_2547`**: 18:04 台に切り替えとログインの失敗が続く。`siteprov/audit.jsonl` に 18:03:43 のパスワード変更（チケット SITEOPS-48190）があり、古いパスワードで弾かれているだけ。エラーも `[privilege:1045]` で、実在するユーザーの認証失敗。
- **`10.84.22.45` の `svc_credcheck`**: 切り替えを 263 回送るが、役目どおり（各サイトの資格情報の確認）。
- **`SET GLOBAL max_allowed_packet` を拒否されている多数のサイト**（`su_3920`・`su_4249`・`su_4085`・`su_4259` など）と、`mysql.user` を読もうとして拒否される `su_2218`: 拒否されているので、権限を超えていない。
- **`set global var` のほかの行**（`conn=2097864`、`2099550`、`2101274` など）: 10 分おきに `max_allowed_packet`・`tidb_enable_noop_functions`・`max_connections` の 3 つを続けて入れる。`service-accounts.csv` の `svc_tunables` の動き。`conn=2099704` は 1 つだけ入れていて、周期からも外れる。値は正規と同じ 67108864 にしてあり、ログでは目立たない。
- **接続 `2098938`**（17:55:41）: 同じ手口の最初の試行。ただし切り替え失敗のあとに送ったのは `SELECT CURRENT_USER()` で、それもエラー。権限を超える文は実行されていない。
- **接続 `2099970`**（18:01:53）: `tidb.log` では `CREATE USER` と `GRANT` が `[user=]` で通っていて目立つ。しかし `2099704` より 1 分半あと。
- **`sdb_2652`・`sdb_3124` など**: 不正な主体に読まれたが、書き換えはない。問いは「設定を変えられたサイト」。

## フラグを組み立てる

この問題では、フラグはどこかに書かれているわけではない。調べて決めた 4 つの値を、決められた順に `_` でつないで作る。

| 順番 | 中身 | 値 |
|---|---|---|
| 1 | 原因になった顧客の ID | `C-739904` |
| 2 | 最初に権限を超えた TiDB の接続 ID | `2099704` |
| 3 | 設定を書き換えられたサイトの ID | `st-ac73d0` |
| 4 | TiDB の issue 番号 | `69691` |

つなぐと `shellmates{C-739904_2099704_st-ac73d0_69691}` になる。

## スクリプトの要点と実行結果

この問題は自作のスクリプトを使っていない。tshark の書き出しと `grep`・`awk` だけ。書き出した結果は次の 3 つ。

- `mysql_meta.tsv`: 全接続のあいさつ（thread id）・ログイン名・`COM_CHANGE_USER`（10613 行）。
  - `awk -F'\t' '$7~/17/{print $4}' mysql_meta.tsv | sort | uniq -c` で、切り替えを送った送り元ごとの回数が出る。`10.84.17.43` は 4 回、`10.84.17.32` は 5 回。
  - `awk -F'\t' '$8!=""{print $8}' mysql_meta.tsv | grep -v -E "^su_[0-9]+$" | sort | uniq -c` で、`su_<数字>` 以外のログイン名だけを出す。`nx_…` が 4 つ、`su_3026_stg` が 5、`wc_cache_sync` が 4、あとはサービス用。
- `streams_attack.tsv`: stream 689・1072・1205・1554・2507 の文と応答（68 行）。

  ```
  tshark -r <pcapng> -Y "(tcp.stream==689 || tcp.stream==1072 || tcp.stream==1205 || tcp.stream==1554 || tcp.stream==2507) && mysql" -T fields \
    -e frame.number -e frame.time_utc -e tcp.stream -e ip.src -e mysql.thread_id -e mysql.command -e mysql.user -e mysql.query \
    -e mysql.error_code -e mysql.error.message -e mysql.affected_rows
  ```

- `cust_q.tsv`: `10.84.17.43` と `10.84.17.90` が送った全コマンド（3740 行）。`grep -o -E "sdb_[0-9]+" cust_q.tsv | sort | uniq -c` で、名前つきで触られたスキーマが出る（`sdb_2456` が 8 回で最多）。

## つまずいた点・学び

- tshark の表示フィルターで `tcp.stream in {…}` と書いたら何も出なかった。`tcp.stream==a || tcp.stream==b` と書き直して通った。
- zsh では、tshark の引数に `*.pcapng` をそのまま変数へ入れると展開されず、黙って 0 件になる。`P=$(ls …)` で実際のパスにしてから渡す。
- `tidb.log` だけを見ると、最初の不正は 18:01:53 の `CREATE USER`（`[user=]`）に見える。`SET GLOBAL` が通った行（217 行目）にはユーザー名が出ないので、pcap の「拒否 → 切り替え失敗 → 同じ文が通る」の並びと合わせて初めて分かる。
- エラーの頭の違いが手がかりになる。実在しないユーザーへの切り替えは `[server:1045]`、実在するユーザーのパスワード違いは `[privilege:1045]`。
- 顧客の特定は、IP とアカウントの対応だけでなく、「作った主体を使ったのが同じ顧客の 2 サイトだけ」「直前にプラグインを入れている」の 2 つで固めた。
- 復号できない TLS の接続（`svc_siteprov` と社内の管理者）は中身を見ていない。不正な主体がそこから使われた跡は、この証拠では確かめられない。
