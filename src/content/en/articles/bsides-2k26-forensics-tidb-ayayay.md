---
title: "Tracing a breach in pcap | BSides Algiers 2k26 tidb ayayay writeup"
summary: "A shared TiDB gets an all-privileges account that nobody created, traced through a pcap and logs. I identified the customer who used a bug where privilege checks stop working after a failed COM_CHANGE_USER, and the site whose settings were changed."
comment: "Permission checks that stop working after a failed login could easily happen in a real incident, and that's scary. Matching the logs against the pcap was fun."
---

A writeup of "tidb ayayay", a forensics challenge from BSides Algiers 2k26 CTF. Using a pcap and logs, I trace a compromise that abused a TiDB bug where privilege checks stop working after a failed user switch.

> Thornwick Sites hosts WordPress/WooCommerce stores. Every store's database lives on SiteDB, one shared
> TiDB cluster, and each site's account is granted only its own schema. Tonight the hourly grant-drift
> check found a database principal that nobody provisioned, and it holds global privileges. The SOC
> preserved a 45-minute packet capture of the SQL node, its server log, the hosting edge logs and the
> platform's own records. Find out who did it, how, and what they changed. Start with CASE-HANDOFF.md:
> it describes the evidence and the four findings to report.

- Files: `tidb-ayayay.zip` (80 MB, about 300 MB unpacked. `CASE-HANDOFF.md`, `EVIDENCE-REGISTER.csv`, `SHA256SUMS`, and under `evidence/` a 291 MB pcapng and various logs)
- Tags: database, network
- Flag: `shellmates{C-739904_2099704_st-ac73d0_69691}`
  - Part 1: the ID of the customer responsible
  - Part 2: the TiDB connection ID (decimal) where that customer's database credentials **first** ran a statement beyond their privileges
  - Part 3: the ID of the site whose settings were changed through the rogue principal
  - Part 4: the TiDB issue number of the product bug that caused it (as listed in the public release notes)

## First look

Key points of `CASE-HANDOFF.md`:

- One container per site. Each site's DB account `su_<n>` has privileges only on its own schema `sdb_<n>`. Customers are admins of their own WordPress, so they can install plugins and run any PHP.
- Only `svc_siteprov` creates principals (DB accounts).
- SiteDB is `10.84.22.11:3306`. Site containers are `10.84.17.0/24`, platform services are `10.84.22.0/24`, and the corporate network is `10.84.4.0/22`.

Evidence:

| File | Contents |
|---|---|
| `sitedb-mirror/sitedb-sql-1-span-20261216T1748Z.pcapng` | 45 minutes of SQL node traffic (17:48:43–18:33:43). TLS traffic cannot be decrypted |
| `sitedb-sql-1/tidb.log` | TiDB server log |
| `web-edge/sites-node-0{5..8}-nginx-access.log` | nginx access logs from the 4 hosting nodes |
| `siteprov/audit.jsonl` | Audit records of the legitimate service that creates principals |
| `credcheck/credcheck.jsonl` | Log of the credential checker (switches users one after another on one connection) |
| `backup/dumpling.log` | Log of an ad hoc backup |
| `grant-drift/grant-drift-20261216T1834Z.json` | The report that triggered the incident |
| `inventory/sites.csv`, `service-accounts.csv` | Site inventory and list of service accounts |

The `grant-drift` report: principal `wc_cache_sync@%`, with global privileges, password last changed at `2026-12-16 18:06:02`.

## First thoughts

- The time the principal was created (18:06:02) is known, so I can work backwards from that time in `tidb.log`.
- If a site account created it, it should not have had the privileges. There must be a product bug that bypasses the privilege check.
- Site traffic is plaintext, so the statements and responses can be read directly from the MySQL protocol in the pcap. The connection ID is in the thread id of the server's first greeting.

## Solution

1. **Find the connection that created the principal.** Search `tidb.log` for `wc_cache_sync`.

   - Line 280 (18:06:02.602, `conn=2100668`, `addr:10.84.17.43`): `command="Change User"` fails. `Access denied for user 'nx_f51200a450364e18'`.
   - Line 281: `CRUCIAL OPERATION … create user {wc_cache_sync@% password = ***}` **`[user=]`**
   - Line 282: `GRANT ALL PRIVILEGES ON *.* TO 'wc_cache_sync'@'%' WITH GRANT OPTION` **`[user=]`**

   With an empty user name, both the principal creation and the all-privileges grant go through. Right before them is a failed switch to a user that does not exist.

2. **Confirm the mechanism in the pcap.** I dumped every user switch (`COM_CHANGE_USER`, command number 17) and login (`mysql_meta.tsv`).

   ```
   tshark -r <pcapng> -Y "mysql.command==17 || mysql.thread_id || mysql.user" -T fields \
     -e frame.number -e frame.time_utc -e tcp.stream -e ip.src -e ip.dst -e mysql.thread_id -e mysql.command -e mysql.user -e mysql.schema
   ```

   There are 4 switches from `10.84.17.43`, all to non-existent names starting with `nx_`. Contents of those 4 connections (`streams_attack.tsv`):

   | Time | stream | Connection ID | Statement sent after the failed switch | Result |
   |---|---|---|---|---|
   | 17:55:41 | 689 | 2098938 | `SELECT CURRENT_USER()` | Error 1105 (`Missing session variable when eval builtin`) |
   | 18:00:22 | 1072 | 2099704 | `SET GLOBAL max_allowed_packet = 67108864` | **OK** |
   | 18:01:53 | 1205 | 2099970 | `CREATE USER IF NOT EXISTS 'su_2598'@'%'`, `GRANT USAGE ON *.* …` | OK |
   | 18:06:02 | 1554 | 2100668 | `CREATE USER 'wc_cache_sync'@'%' IDENTIFIED BY …`, `GRANT ALL PRIVILEGES ON *.* …` | OK |

   Every connection first logs in as `su_2598`. Before the switch, the same statement is denied. After the failed switch, it goes through. A `COM_CHANGE_USER` that fails authentication leaves the session user empty, and privilege checks stop working from then on.

3. **Pin down the first connection that exceeded privileges.** The flow of stream 1072:

   ```
   118810  10.84.22.11  thread_id 2099704
   118812  10.84.17.43  login su_2598
   118817  10.84.17.43  SET GLOBAL max_allowed_packet = 67108864
   118818  10.84.22.11  error 1227   ← denied (needs SUPER or SYSTEM_VARIABLES_ADMIN)
   118819  10.84.17.43  COM_CHANGE_USER nx_9fc744be602abd68
   118820  10.84.22.11  error 1045   ← switch failed
   118821  10.84.17.43  SET GLOBAL max_allowed_packet = 67108864
   118822  10.84.22.11  OK           ← went through
   ```

   Line 217 of `tidb.log` also has `["set global var"] [conn=2099704] [name=max_allowed_packet] [val=67108864]`. This is the connection where a statement beyond the account's privileges first went through. The answer is `2099704`.

4. **Pin down the customer.** In `inventory/sites.csv`, `su_2598` is `st-5c3a4a` (corvanestudio.test, sites-node-06), customer `C-739904` (Corvane Studio).

   Evidence 1: Only `10.84.17.43` and `10.84.17.90` logged in with the created `wc_cache_sync`. `10.84.17.90` is a container that normally uses `su_2469`, and `su_2469` is `st-f131e9` (corvanestudioportfolio.test). That is the same customer's second site.

   Evidence 2: `sites-node-06-nginx-access.log` shows `198.51.100.73` on corvanestudio.test doing `POST /wp-login.php` at 17:54:23, `POST /wp-admin/update.php?action=upload-plugin` at 17:54:45, activating the plugin `perf-cache-tools` at 17:54:48, and opening `admin.php?page=pct-tools` at 17:55:35. This is right before the first attempt (17:55:41).

5. **Pin down the modified site.** There are 4 `wc_cache_sync` connections (streams 1555, 1966, 2507, 3145).

   - 1555 (18:06:02, `10.84.17.43`): only `SELECT CURRENT_USER()`.
   - 1966 (18:10:42, `10.84.17.90`, connection 2101492): counts all schemas via `information_schema.TABLES`, and totals orders and revenue for the 12 schemas that have `wp_wc_orders`. Read only.
   - **2507 (18:17:09, `10.84.17.90`, connection 2102574)**: after reading payment settings, admins, and webhooks in `sdb_2456`, frame 293417 runs `INSERT INTO sdb_2456.wp_wc_webhooks` (name `Order sync`, topic `order.created`, destination `https://hooks.paynotify-relay.test/v2/n/4427abc384cf65985a9d`). Frame 293419 runs `DELETE FROM sdb_2456.wp_options WHERE option_name = '_transient_woocommerce_webhook_ids_status_active'` (deleting the cached data so the new webhook takes effect). Each affects 1 row.
   - 3145 (18:24:42, `10.84.17.90`, connection 2103850): reads up to 500 orders and billing details (email, address, phone) each from `sdb_2652` and `sdb_3124`. Read only.

   Only `sdb_2456` was written to. In the inventory, it is `st-ac73d0` (marrowbyoutfitters.test, customer C-417374).

6. **Pin down the bug number.** The server version in the pcap greeting is `8.0.11-TiDB-v8.5.7`. The bug fixes in the TiDB 8.5.8 release notes (https://docs.pingcap.com/tidb/v8.5/release-8.5.8/) include this line.

   > Fix the issue that `COM_CHANGE_USER` authentication failure might leave the connection in an inconsistent session state #69691

   This matches the behavior in step 2. The number is `69691`. It was a product bug, not a misconfiguration, and updating to 8.5.8 would have prevented it.

### Decoys, and why I ruled them out

- **`su_3026_stg` from `10.84.17.32`** (customer C-640181): fails 5 switches to non-existent users. It does hit the same bug, but afterwards it only touches `wp_options` in its own schema `sdb_3026` (updating a staging sync timestamp). It does not exceed its privileges.
- **`su_2547` from `10.84.17.49`**: a run of failed switches and logins around 18:04. `siteprov/audit.jsonl` has a password change at 18:03:43 (ticket SITEOPS-48190), so it is just being rejected with the old password. The error is also `[privilege:1045]`, an authentication failure for a real user.
- **`svc_credcheck` from `10.84.22.45`**: sends 263 switches, but that is its job (checking each site's credentials).
- **The many sites denied on `SET GLOBAL max_allowed_packet`** (`su_3920`, `su_4249`, `su_4085`, `su_4259`, and others), and `su_2218`, denied when trying to read `mysql.user`: they were denied, so they did not exceed their privileges.
- **Other `set global var` lines** (`conn=2097864`, `2099550`, `2101274`, and others): every 10 minutes, three values are set in a row: `max_allowed_packet`, `tidb_enable_noop_functions`, and `max_connections`. This is `svc_tunables` from `service-accounts.csv`. `conn=2099704` sets only one, and is off that cycle. Its value was set to the same 67108864 as the legitimate one, so it does not stand out in the log.
- **Connection `2098938`** (17:55:41): the first attempt with the same trick. But after the failed switch it sent `SELECT CURRENT_USER()`, which also errored. No statement beyond its privileges ran.
- **Connection `2099970`** (18:01:53): in `tidb.log`, `CREATE USER` and `GRANT` go through with `[user=]`, which stands out. But it is a minute and a half after `2099704`.
- **`sdb_2652`, `sdb_3124`, and others**: read by the rogue principal, but not modified. The question asks for the site whose settings were changed.

## Assembling the flag

In this challenge the flag is not written anywhere. You build it by joining the four values you found with `_`, in the given order.

| Order | Contents | Value |
|---|---|---|
| 1 | ID of the customer responsible | `C-739904` |
| 2 | TiDB connection ID that first exceeded privileges | `2099704` |
| 3 | ID of the site whose settings were changed | `st-ac73d0` |
| 4 | TiDB issue number | `69691` |

Joined, this gives `shellmates{C-739904_2099704_st-ac73d0_69691}`.

## Script highlights and output

I did not write any scripts for this challenge. Only tshark dumps plus `grep` and `awk`. The dumped results are these three.

- `mysql_meta.tsv`: greetings (thread id), login names, and `COM_CHANGE_USER` for every connection (10613 lines).
  - `awk -F'\t' '$7~/17/{print $4}' mysql_meta.tsv | sort | uniq -c` gives the number of switches per source. `10.84.17.43` has 4 and `10.84.17.32` has 5.
  - `awk -F'\t' '$8!=""{print $8}' mysql_meta.tsv | grep -v -E "^su_[0-9]+$" | sort | uniq -c` lists only login names other than `su_<number>`. 4 `nx_…`, 5 `su_3026_stg`, 4 `wc_cache_sync`, and the rest are service accounts.
- `streams_attack.tsv`: statements and responses for streams 689, 1072, 1205, 1554, and 2507 (68 lines).

  ```
  tshark -r <pcapng> -Y "(tcp.stream==689 || tcp.stream==1072 || tcp.stream==1205 || tcp.stream==1554 || tcp.stream==2507) && mysql" -T fields \
    -e frame.number -e frame.time_utc -e tcp.stream -e ip.src -e mysql.thread_id -e mysql.command -e mysql.user -e mysql.query \
    -e mysql.error_code -e mysql.error.message -e mysql.affected_rows
  ```

- `cust_q.tsv`: every command sent by `10.84.17.43` and `10.84.17.90` (3740 lines). `grep -o -E "sdb_[0-9]+" cust_q.tsv | sort | uniq -c` lists the schemas touched by name (`sdb_2456` is the most, with 8).

## Pitfalls and lessons

- Writing `tcp.stream in {…}` in the tshark display filter returned nothing. Rewriting it as `tcp.stream==a || tcp.stream==b` worked.
- In zsh, if you put `*.pcapng` into a variable as-is for a tshark argument, it is not expanded and silently returns 0 results. Turn it into a real path with `P=$(ls …)` first.
- Looking only at `tidb.log`, the first abuse looks like the `CREATE USER` at 18:01:53 (`[user=]`). The line where `SET GLOBAL` went through (line 217) shows no user name, so it only becomes clear when matched with the "denied → failed switch → same statement goes through" sequence in the pcap.
- The error prefix is a clue. A switch to a non-existent user gives `[server:1045]`, and a wrong password for a real user gives `[privilege:1045]`.
- To pin down the customer, I did not rely only on the IP-to-account mapping. I confirmed it with two more facts: only the same customer's two sites used the created principal, and a plugin was installed right before.
- I did not look inside the TLS connections that cannot be decrypted (`svc_siteprov` and internal admins). Whether the rogue principal was used from there cannot be checked with this evidence.
