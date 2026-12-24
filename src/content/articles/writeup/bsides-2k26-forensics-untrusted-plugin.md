---
title: "ext4 の空き領域から復元｜BSides Algiers 2k26 untrusted plugin writeup"
slug: bsides-2k26-forensics-untrusted-plugin
date: 2026-12-19
kind: writeup
field: security
summary: ノードの /var の ext4 イメージだけから、承認チケットの無い保守ジョブ・対象のサイト・実行の UUID をつなぐ問題。消された出力を空き領域から拾い、顧客の PHP がノード側で root として動いたことを示した記録。
comment: "顧客の PHP が root で動いてたっていう結論、地味にぞっとする。ext4 の空き領域を漁るのは、根気勝負だったな。"
draft: false
status: "🟢 公開中（2026/12/19）"
---

BSides Algiers 2k26 CTF の forensics の問題「untrusted plugin」の writeup。証拠ごとに違う ID をつないで、顧客のプラグインの PHP がどこで動いたかを突き止める。

A customer site rollout on sites-node-07 left a maintenance job that matches no approved change ticket.
The dashboard kept its completion state, but not the site it ran for. The provider runs customer PHP
sites in containers, customers manage their own plugins, and some maintenance jobs load a site's
enabled plugins. All that was preserved is a raw ext4 image of the node's /var. Find the request and
the site, and establish where that PHP code actually ran. Start with IR-BRIEF.md.

- 配布物: `untrusted-plugin.zip`（`IR-BRIEF.md`・`checksums.txt`・`node07-var.img` = 仕切りのない ext4 の生イメージ、約 200 MB）
- タグ: disk, docker, linux
- フラグ: `shellmates{set-template-autoupdate_7cd8c517-f0f7-443a-8a2e-c8a392e55dfd_7712c972-ccd2-43b4-a30a-81f95b1c3845_0b4b3b31-b846-47bd-b013-56cc23857efa}`
    - 1 つ目: 保守ジョブの action 名（ワーカーのログの書き方のまま）
    - 2 つ目: 承認チケットのない request の UUID
    - 3 つ目: そのジョブが対象にしたサイトの UUID
    - 4 つ目: そのときの実行（execution）の UUID

## 最初に見たもの

`IR-BRIEF.md` が求める項目は 3 つ。

1. どの request か（action 名と request の UUID）。
2. どのサイトのためのものか（site の UUID）。
3. プラグインの PHP が、サイトのコンテナの中で動いたのか、ノード（提供者側）で動いたのか。それを示す実行の UUID。

説明書には「同じ処理が、証拠ごとに別の ID で記録されている」「時刻の食い違いを解いてから使え」とある。つまり、ID をたどってつなぐ問題。

イメージの中身（`fls -r -p node07-var.img` で一覧。パスは `/var` からの相対）:

| 場所 | 中身 |
| --- | --- |
| `log/sitewarden/sitewarden-maint.log.2.gz`（inode 1218） | 保守ワーカーのログ。action・request_id・mount_id |
| `log/sitewarden/portal-actions.log.1.gz`（inode 1212） | 管理画面からの操作の記録。request_id・principal |
| `log/sitewarden/change-tickets.jsonl`（inode 1211） | 承認済みの変更チケット |
| `log/sitewarden/ns-baseline.jsonl`（inode 1174） | 各プロセスの名前空間（namespace = プロセスが見える範囲の区切り）の控え |
| `log/journal/…/system.journal`（inode 845） | systemd の journal（バイナリ形式のログ） |
| `lib/docker/containers/<id>/config.v2.json` | コンテナ 18 個の設定。ラベルにサイトの UUID |
| `lib/docker/image/overlay2/layerdb/mounts/<id>/mount-id` | コンテナ ID と overlay2 の mount ID の対応 |
| `lib/sitewarden/volumes/v-…/` | サイトごとのボリューム（`site.json`・`plugins/`・`.cache/`） |
| `lib/sitewarden/runtime/site_bootstrap.php`（inode 33） | サイトを初期化し、有効なプラグインを読み込む PHP |

## 見立て

- チケットのない request は、ワーカーのログとチケット台帳の差で出る。
- ワーカーのログはサイトではなく `mount_id` を書いている。`mount_id` → コンテナ ID → ラベルのサイト UUID、とたどれる。
- 「どこで動いたか」は、プラグインが自分で名前空間を書き出していれば分かる。出力ファイルが消されているなら、空き領域から拾う。
- 実行の UUID は journal にある。プロセス番号（PID）でつなぐ。

## 解き方

1. **ファイルを取り出す。** `tsk_recover -e node07-var.img rec` で割り当て済みのファイルを全部取り出した（464 個）。journal だけは `icat node07-var.img 845 > system.journal` で取った。
2. **チケットのない request を探す。** ワーカーのログの `maintenance_queued` は 43 件。チケット台帳は 42 件。`request_id` を並べて `comm -3` で差を取ると 1 件だけ残る。

```plain
$ comm -3 maint_ids chg_ids
7cd8c517-f0f7-443a-8a2e-c8a392e55dfd
```

   ワーカーのログのその行は `23:48:51Z`・`action=set-template-autoupdate`・`mount_id=560b0fb721d0…`。`portal-actions.log.1.gz` の最後の行にも同じ request がある（`template.auto_update.set`、principal `acct-50cafb6659`）。2 つの記録が一致するので、action と request はこれで決まり。

3. **サイトを決める。** `layerdb/mounts/*/mount-id` を `grep 560b0fb7` すると、コンテナ `b007585926ca…`（名前 `/trg-tenant-primary`）に当たる。その `config.v2.json` のラベル `io.thornwick.site_uuid` が `7712c972-ccd2-43b4-a30a-81f95b1c3845`。

   裏付け: このコンテナのボリューム `v-4b026624e84cd0e0ed151178` だけに `plugins/asset-cache/bootstrap.php`（inode 1172）がある。`site.json` の `active_plugins` は `["asset-cache"]`。`site-admin-audit.jsonl`（inode 1173）に `23:48:42Z` のプラグイン有効化が残っている。ほかの 17 個のボリュームにプラグインはない。

4. **プラグインが何をするか読む。** `bootstrap.php` は、環境変数 `SITEWARDEN_JOB` が `set-template-autoupdate` のときだけ動く。動くと、PID・実効 UID・`/proc/self/ns/` の mnt / pid / user・`/var/run/docker.sock` の有無を JSON にして、`.cache/diag-4b4c328275.json.gz` に gzip で書く。このファイルは一覧に無い（消されている）。
5. **消された出力を空き領域から拾う。** イメージ全体から gzip の先頭（`1f 8b 08`）を探し、展開できたものだけ表示した（`scripts/carve.py`）。7 個見つかり、1 つが目的のもの。

```plain
OFF 138977280 clen 137 len 168 eof True
{"ts":"2026-12-13T23:48:51Z","pid":4706,"euid":0,"egid":0,"mntns":"mnt:[4026533326]","pidns":"pid:[4026533330]","userns":"user:[4026531837]","host_docker_socket":true}
```

   バイト位置 138977280 はブロック 33930（4096 バイト単位）。`blkstat` で `Not Allocated`、`ifind -d 33930` は `Inode not found`。つまり消されたファイルの残り。

6. **名前空間を比べる。** `ns-baseline.jsonl` では、`mnt:[4026533326]`・`pid:[4026533330]` は `role: node-maintenance`（ノード側の保守プロセス）。コンテナ b007 は `mnt:[4026533398]`・`pid:[4026533401]`。プラグインの記録はノード側と一致し、UID は 0（root）、Docker のソケットも見えている。**顧客の PHP は、コンテナの中ではなくノード側で root として動いた。**
7. **実行の UUID を決める。** journal を読み（`scripts/jrnl.py`）、`_PID` が 4706 の行を引く。

```plain
82	2026-12-13T23:48:51.314171+00:00	4706	sitewarden-main	site_bootstrap execution_id=0b4b3b31-b846-47bd-b013-56cc23857efa
```

   裏付け: journal の `site_bootstrap` は 43 件、ワーカーのログの queued も 43 件で、並び順が合う。問題の request は末尾から 9 番目、PID 4706 の行も末尾から 9 番目。

### おとりと、外した理由

- **`.cache/backup-1db51127cd.json`（inode 1213）**: 同じボリュームにあり、時刻も `23:48:51Z`。しかし PID 33・UID 1001・名前空間はコンテナ b007 のもの。コンテナの中で動いた普通のバックアップで、プラグインの出力ではない。
- **`23:48:51` 台のほかの execution_id**: PID 4700〜4760 に 10 件以上ある。秒単位の時刻だけでは選べない。空き領域から拾った記録の PID 4706 で 1 つに決まる。
- **ワーカーのログの `tenant_cleanup`**（`23:48:52Z`、同じ mount、`backup_helper.sh` を削除）: 後片づけの記録で、request ではない。
- **同じ action のほかの request**: `set-template-autoupdate` は 9 件あるが、8 件はチケットがある。

## フラグを組み立てる

この問題では、フラグはどこかに書かれているわけではない。調べて決めた 4 つの値を、決められた順に `_` でつないで作る。

| 順番 | 中身 | 値 | 決めた手順 |
| --- | --- | --- | --- |
| 1 | action 名 | `set-template-autoupdate` | 手順 2（ワーカーのログ） |
| 2 | request の UUID | `7cd8c517-f0f7-443a-8a2e-c8a392e55dfd` | 手順 2（チケット台帳との差） |
| 3 | サイトの UUID | `7712c972-ccd2-43b4-a30a-81f95b1c3845` | 手順 3（コンテナのラベル） |
| 4 | 実行の UUID | `0b4b3b31-b846-47bd-b013-56cc23857efa` | 手順 7（journal の PID 4706） |

つなぐと、こうなる。

```plain
shellmates{set-template-autoupdate_7cd8c517-f0f7-443a-8a2e-c8a392e55dfd_7712c972-ccd2-43b4-a30a-81f95b1c3845_0b4b3b31-b846-47bd-b013-56cc23857efa}
```

## スクリプトの要点と実行結果

- `carve.py`
    - イメージを丸ごと読み、`1f 8b 08` の位置ごとに `zlib.decompressobj(31)` で展開を試す。失敗したら飛ばす。成功したら、位置・圧縮後の長さ・展開後の長さ・先頭の中身を出す。
    - 実行: `python3 -I scripts/carve.py ex/untrusted-plugin/node07-var.img 700 > carve.txt`
- `jrnl.py`
    - journal の最小限の読み取り。ヘッダーの incompatible フラグを見て compact 形式（項目の参照が 4 バイト）かどうかを決める。オブジェクトを先頭から順にたどり、種類 3（entry）ごとに、参照先の data オブジェクトの `KEY=value` を集めて 1 行の JSON にする。
    - 実行: `python3 -I scripts/jrnl.py system.journal > journal.jsonl`（45 件。`incompat=28 hsize=272 compact=True`）
    - 絞り込み: `jq -r 'select(._PID=="4706")|[.__seq,.__rt,._PID,._COMM,.MESSAGE]|@tsv' journal.jsonl`

## つまずいた点・学び

- macOS には `journalctl` が無い。`strings` で execution_id の一覧は出るが、PID との対応が取れない。形式は単純なので、entry と data だけ読む小さなスクリプトで足りた。compact 形式かどうかを見落とすと、参照の幅がずれて何も読めない。
- `fls` の一覧に消されたファイルは出てこなかった（ディレクトリの項目ごと消えている）。プラグインの中身を読んで「gzip で書く」と分かったので、gzip の先頭を探す方法に切り替えた。
- ワーカーのログ・管理画面のログ・journal・Docker の設定は、それぞれ別の ID を使う（request_id、mount_id、コンテナ ID、PID、execution_id）。1 つずつ対応表を作ってつなぐのが近道。
- 「コンテナで動いたか」は、名前空間の番号を控えと比べれば言い切れる。この `/var` のイメージだけでは、ノードの `/etc` やメモリ、プラグインがほかに何をしたかは分からない。
