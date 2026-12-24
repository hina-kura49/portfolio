---
title: "消えた鍵ログで TLS を復号｜BSides Algiers 2k26 anonymous launch writeup"
slug: bsides-2k26-forensics-anonymous-launch
date: 2026-12-19
kind: writeup
field: security
summary: "消された TLS の鍵ログをディスクの空き領域から拾って pcap を復号する forensics の問題。ワーカーを外へ向けた起動要求、そこで出した資格情報、漏れた署名鍵の 3 つを突き止めるまでの記録。"
comment: "消したはずの鍵ログが空き領域に残ってた。消したつもりでも消えてないっていうのは、forensics の基本なんだよな。"
draft: true
status: "⏳ 2026/12/29 公開予定"
queue: 4
---

BSides Algiers 2k26 CTF の forensics の問題「anonymous launch」の writeup。消された TLS の鍵ログをディスクのイメージから拾い、通信を復号して、漏れた署名鍵までたどる。

> The egress monitor flagged TLS from the data-platform segment to a destination with no allowlist entry.
> The alert detail expired before triage; all that is left is the minute. Jobs reach the orchestrator
> through a control-plane proxy, workers run them against the warehouse, and one worker's debug TLS key
> log was purged when it was recycled. You have the segment capture, the proxy, orchestrator and
> warehouse logs, the egress allowlist, a key inventory, and an image of that worker's state volume.
> Find what directed the worker, the identity it presented, and what came back. Start with CASE-HANDOFF.md.

- 配布物: `anonymous-launch.zip`（`CASE-HANDOFF.md`・`EVIDENCE-REGISTER.csv`・`SHA256SUMS`・`evidence/` 以下に pcapng、各種ログ、許可リスト、鍵の台帳、ワーカーのボリュームのイメージ 64 MB）
- タグ: network, disk, tls
- フラグ: `shellmates{s3://ec3-stage-6ae736f7/keytable-974347_svc-lakespan-etl:BpkGtBQRL7hcXbFkwLi7V99XaE9UpQCjgKLj_0ddfd562af3ad46486cc12b7fbc1bd209fe8fffc244e121e3ed20a9d98840237}`
  - 1 つ目: 怪しいジョブ起動が指定したオブジェクトストレージの宛先（`s3://<bucket>/<prefix>`）
  - 2 つ目: 署名鍵を漏らした実行で、ワーカーが相手に出したサービス用の資格情報（`<username>:<secret>`）
  - 3 つ目: 許可外の宛先を通った、事件の時点で有効なパイプライン署名鍵の全体（16 進 64 文字）

## 最初に見たもの

`CASE-HANDOFF.md` の要点:

- 00:59 UTC の 1 分間に、データ基盤の区画（`10.84.12.0/24`）から許可リストにない宛先への TLS が検知された。
- Cadence（ジョブの管理役、`8275`）は、制御用プロキシ経由で `/graphql` への POST か、`/graphql/ws` の WebSocket で起動要求を受ける。ワーカーは 2 台。Lakespan（データ倉庫）は `8080`（HTTP）と `8443`（TLS）。
- runworker-02 には、TLS の鍵を書き出す設定（`SSLKEYLOGFILE`）が残っていた。書き出し先は状態ボリュームの `tls/keylog.txt`。定期的に回して圧縮される。ワーカーの入れ替え時に、生きている `tls/keylog.txt` は消された。そのあとでボリュームを写し取った。

証拠:

| ID | ファイル | 中身 |
|---|---|---|
| EV-01 | `data-platform-tap/segment-20261217.pcapng` | 区画の通信 12 分（約 2.6 万パケット） |
| EV-02 | `edge-proxy/access.jsonl` | プロキシのアクセス記録 |
| EV-03 | `cadence/run-events.jsonl` | ジョブの起動と状態 |
| EV-04 | `lakespan/service.log` | 倉庫側の要求と応答コード |
| EV-05 | `runworker-02/cadence-worker-state.img` | ワーカーの状態ボリューム（ext4） |
| EV-06 | `network/egress-allowlist.csv` | 外向き通信の許可リスト |
| EV-07 | `platform-operations/key-inventory.csv` | 鍵の台帳（有効期間つき） |

## 見立て

- 消された鍵ログは、ディスクの空き領域に平文で残っているはず。拾えれば pcap の TLS を復号できる。
- 「ワーカーを向けた設定」は、起動要求の中の接続先の上書きだろう。WebSocket は平文（8275）なので pcap で読める。
- 資格情報と署名鍵は、復号した通信の中にある。鍵の台帳で「事件の時点で有効」なものを選ぶ。

## 解き方

1. **許可外の宛先を見つける。** TLS の Client Hello の SNI（接続先の名前）を数えた。

   ```
   372 8443 lakespan.trg.internal.test
    43 443 edge-cache-03.assets-cdn-edge.test
    39 443 edge-cache-01.assets-cdn.test
    37 443 ingest.metricloom.test
    16 443 hooks.relaydesk.test
     7 443 repo.stablepkg.test
   ```

   許可リストにあるのは `*.assets-cdn.test`。`edge-cache-03.assets-cdn-edge.test`（`203.0.113.77`）は名前が似ているだけで、許可されていない。送り元は `10.84.12.41` で 43 接続。加えて、`203.0.113.77` から Lakespan（`10.84.12.30:8443`）へ 42 接続ある。外の宛先が、受けた問い合わせを本物の倉庫に中継している形。

2. **消された鍵ログを拾う。** イメージには `tls/keylog.txt.1.gz`（inode 15、回したあとの古い分、16 行）と、消された inode 14（サイズ 0、作成 00:56:58、削除 01:09:18）がある。`recycle.log` には「`tls/keylog.txt` を消した（55396 バイト）」とある。inode からは中身をたどれないので、イメージ全体から鍵ログの行の形を `grep` した。

   ```
   LC_ALL=C grep -a -o -E "(CLIENT_RANDOM|[A-Z_]+_SECRET(_0)?) [0-9a-f]{64} [0-9a-f]{64,96}" cadence-worker-state.img | sort -u > keylog_carved.txt
   ```

   305 行、61 セッション分（TLS 1.3 の 5 種類 × 61）が取れた。

3. **復号して、外の宛先との通信を読む。** `tshark -o tls.keylog_file:keylog_carved.txt -Y "ip.addr==203.0.113.77 && http"` で 86 件の HTTP が見えた。要求のヘッダーに `X-Cadence-Run-Worker: runworker-02` があり、`10.84.12.41` が runworker-02 だと分かる。`POST /v1/statement` は 4 件。

   | フレーム | 時刻 | Basic 認証の中身 | 送った SQL |
   |---|---|---|---|
   | 7440 | 00:59:19 | `svc-lakespan-etl:BpkGtBQRL7hcXbFkwLi7V99XaE9UpQCjgKLj` | `SELECT key_id, rotated_at, key_value FROM platform_core.secrets.service_keys ORDER BY key_id`（応答は 404） |
   | 8114 | 00:59:33 | `svc-key-audit:MUWrJMTThxcVGuqeLJv57PJaedJeSeDWH7jt` | `SELECT key_id, rotated_at FROM …service_keys …` |
   | 8128 | 00:59:33 | `svc-analytics-etl:AVgiN494pUqp3pqdHBVrqeQuJUoHZfYWBTS3` | `…FROM platform_core.analytics.filing_events_daily…` |
   | 8136 | 00:59:33 | `svc-lakespan-etl:BpkGtBQRL7hcXbFkwLi7V99XaE9UpQCjgKLj` | `SELECT key_id, rotated_at, key_value FROM …service_keys …` |

   `key_value`（鍵そのもの）を取ったのは `svc-lakespan-etl` だけ。これが 2 つ目の欄。

4. **返ってきた鍵を読む。** フレーム 8136 の問い合わせ（`q_00015_m7j5d`）の応答は 3 回に分かれて返る（フレーム 8419、8544、8591）。42 件の鍵が並ぶ中で、16 進 32 文字のものが 4 つある。

   | key_id | 値 | 台帳（`key-inventory.csv`） |
   |---|---|---|
   | `svc-0015` | `0ddfd562af3ad46486cc12b7fbc1bd20` | `pipeline_run_signing` 版 7・部品 1・2026-12-01 から有効 |
   | `svc-0016` | `9fe8fffc244e121e3ed20a9d98840237` | 同 版 7・部品 2・2026-12-01 から有効 |
   | `svc-0041` | `e207c4a4f69643d48fd0ff2c9125a560` | 同 版 6・部品 1・2026-06-01〜2026-12-01 |
   | `svc-0042` | `639cd92f9014291db22f066219318ef8` | 同 版 6・部品 2・2026-06-01〜2026-12-01 |

   事件は 12-17 なので、有効なのは版 7。部品 1、部品 2 の順につなぐと 64 文字になる。これが 3 つ目の欄。

5. **ワーカーを向けた起動要求を見つける。** `run-events.jsonl` で、00:59 台に runworker-02 が受けたのは 4 つの実行。どれも `run_config_digest` が `37bf240e1ea9a0e1`、WebSocket 経由（`ws-140280c3ca6c` と `ws-4003eab41ee5`）。pcap の WebSocket は圧縮（permessage-deflate）つきだが、tshark が展開する。`websocket.payload.text` を書き出して `launch` を探した（`ws_clients.tsv`）。

   送り元は `10.84.17.63`（顧客ホスティングの区画）。フレーム 7335、7773、7783、7803 の 4 回、`launchJob` を送っている。`runConfig` は 4 回とも同じ。

   ```
   {"resources": {"warehouse": {"config": {"endpoint": "https://edge-cache-03.assets-cdn-edge.test", "connect_timeout_seconds": 8}},
                  "object_store": {"config": {"bucket": "ec3-stage-6ae736f7", "prefix": "keytable-974347"}}}}
   ```

   `warehouse.endpoint` の上書きがワーカーを外へ向けた設定。`object_store` の bucket と prefix が 1 つ目の欄。同じ接続で、起動の前に schema の一覧取得と `permissions { … overrideResourceConfig }` の確認もしている（フレーム 6404）。

6. **実行と通信を対応させる。** 00:59:18 の起動（run `78fb1e00`、`warehouse_integrity_probe`）は 00:59:19 に `submit failed: HTTP 404` で失敗。フレーム 7440 の 404 と合う。00:59:31 の 3 つの起動のうち、`warehouse_integrity_probe`（run `1a6177e5`）が 00:59:33〜34 に成功。`key_value` を取ったフレーム 8136 はこれに当たる。

### おとりと、外した理由

- **`svc-key-audit`**（`secret_rotation_audit` の実行）: 同じ表を読むが、`key_id` と `rotated_at` だけ。鍵の値は通っていない。
- **`svc-analytics-etl`**（`compliance_alert_scan` の実行）: 集計の表を読んだだけ。
- **版 6 の署名鍵**（`svc-0041`・`svc-0042`）: 同じ応答に入っているが、12-01 で失効している。
- **`trg-lakehouse` / `filing-rollup/adhoc`**: 01:00:51 の起動にある bucket と prefix。送り元は社内（`10.84.4.21`）で、`warehouse.endpoint` の上書きは無い。正規の操作。
- **許可リストにある外向き TLS**（`edge-cache-01.assets-cdn.test` など）: 名前が似ているが、許可済み。
- **`keylog.txt.1.gz`**: 00:56:58 より前の分だけ。00:59 の通信の鍵は入っていない。

## フラグを組み立てる

この問題では、フラグはどこかに書かれているわけではない。調べて決めた 3 つの値を、決められた順に `_` でつないで作る。

| 順番 | 中身 | 値 |
|---|---|---|
| 1 | オブジェクトストレージの宛先 | `s3://ec3-stage-6ae736f7/keytable-974347` |
| 2 | サービス用の資格情報 | `svc-lakespan-etl:BpkGtBQRL7hcXbFkwLi7V99XaE9UpQCjgKLj` |
| 3 | 事件の時点で有効な署名鍵 | `0ddfd562af3ad46486cc12b7fbc1bd209fe8fffc244e121e3ed20a9d98840237` |

つなぐと、冒頭に書いたフラグになる。

## スクリプトの要点と実行結果

- `carve.py`
  - イメージから gzip の先頭を探して展開する。見つかったのは `keylog.txt.1.gz` と同じ中身 1 個だけで、消された鍵ログは gzip ではなく平文だと分かった。
- `dump.py`
  - tshark が 16 進で出した HTTP の本文（`http.file_data`）を文字に戻して、フレーム番号つきで並べる。
  - 実行: `python3 -I scripts/dump.py http77.tsv > http77.txt`
  - 絞り込み: `grep -n -E "svc-00(15|16|41|42)" http77.txt`
- 書き出したもの: `keylog_carved.txt`（拾った鍵ログ 305 行）、`http77.tsv`・`http77.txt`（復号した HTTP）、`ws_clients.tsv`（クライアント側の WebSocket の本文）。

## つまずいた点・学び

- 消されたファイルの inode はサイズ 0 で、ブロックの場所も残っていなかった。`icat -r` では何も出ない。鍵ログは 1 行の形が決まっているので、イメージ全体への正規表現で十分に拾えた。
- WebSocket の本文は圧縮されていて、そのままでは読めない。tshark は接続時の拡張の取り決めを見て展開してくれる。項目は `websocket.payload.text`。
- 同じ宛先に 3 つの資格情報が流れている。「どれが出たか」ではなく「どの問い合わせが鍵の値を返したか」で選ぶ。
- 署名鍵は 2 つの部品に分かれ、古い版も一緒に返ってくる。台帳の有効期間と部品の番号を見ないと、つなぐ相手を間違える。部品 1 → 2 の順という点は台帳の `component` 列からの読み取り。
- pcap で確かめられたのは、ワーカーから外の宛先までと、外の宛先から Lakespan へ接続があったことまで。後者の中身は復号できない。`object_store` の宛先に実際に書き込まれたかも、この証拠からは分からない（設定されていただけ）。
