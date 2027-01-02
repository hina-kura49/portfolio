---
title: "TLS via a carved key log | BSides Algiers 2k26 anonymous launch writeup"
summary: "A forensics challenge where you carve a deleted TLS key log from a disk's free space to decrypt a pcap. A record of tracking down three things: the launch request that pointed a worker outside, the credentials it sent, and the leaked signing key."
comment: "The key log that was supposed to be deleted was still sitting in free space. Thinking you deleted it doesn't mean it's gone. That's forensics 101."
---

A writeup of "anonymous launch", a forensics challenge from BSides Algiers 2k26 CTF. Carve a deleted TLS key log from a disk image, decrypt the traffic, and follow it to a leaked signing key.

> The egress monitor flagged TLS from the data-platform segment to a destination with no allowlist entry.
> The alert detail expired before triage; all that is left is the minute. Jobs reach the orchestrator
> through a control-plane proxy, workers run them against the warehouse, and one worker's debug TLS key
> log was purged when it was recycled. You have the segment capture, the proxy, orchestrator and
> warehouse logs, the egress allowlist, a key inventory, and an image of that worker's state volume.
> Find what directed the worker, the identity it presented, and what came back. Start with CASE-HANDOFF.md.

- Files: `anonymous-launch.zip` (`CASE-HANDOFF.md`, `EVIDENCE-REGISTER.csv`, `SHA256SUMS`, and under `evidence/` a pcapng, various logs, an allowlist, a key inventory, and a 64 MB image of the worker's volume)
- Tags: network, disk, tls
- Flag: `shellmates{s3://ec3-stage-6ae736f7/keytable-974347_svc-lakespan-etl:BpkGtBQRL7hcXbFkwLi7V99XaE9UpQCjgKLj_0ddfd562af3ad46486cc12b7fbc1bd209fe8fffc244e121e3ed20a9d98840237}`
  - Part 1: the object storage destination set by the suspicious job launch (`s3://<bucket>/<prefix>`)
  - Part 2: the service credentials the worker presented to the other side in the run that leaked the signing key (`<username>:<secret>`)
  - Part 3: the full pipeline signing key that was valid at the time of the incident and passed through the non-allowlisted destination (64 hex characters)

## First look

Key points from `CASE-HANDOFF.md`:

- In the one minute at 00:59 UTC, TLS from the data platform segment (`10.84.12.0/24`) to a destination not on the allowlist was detected.
- Cadence (the job orchestrator, `8275`) receives launch requests through the control-plane proxy, either as a POST to `/graphql` or over the `/graphql/ws` WebSocket. There are two workers. Lakespan (the data warehouse) is on `8080` (HTTP) and `8443` (TLS).
- runworker-02 still had a setting that writes out TLS keys (`SSLKEYLOGFILE`). The output is `tls/keylog.txt` on the state volume. It is rotated and compressed periodically. When the worker was recycled, the live `tls/keylog.txt` was deleted. The volume was imaged after that.

Evidence:

| ID | File | Contents |
|---|---|---|
| EV-01 | `data-platform-tap/segment-20261217.pcapng` | 12 minutes of segment traffic (about 26,000 packets) |
| EV-02 | `edge-proxy/access.jsonl` | Proxy access log |
| EV-03 | `cadence/run-events.jsonl` | Job launches and states |
| EV-04 | `lakespan/service.log` | Warehouse-side requests and response codes |
| EV-05 | `runworker-02/cadence-worker-state.img` | Worker state volume (ext4) |
| EV-06 | `network/egress-allowlist.csv` | Egress allowlist |
| EV-07 | `platform-operations/key-inventory.csv` | Key inventory (with validity periods) |

## First thoughts

- The deleted key log should still be in the disk's free space in plaintext. If we can carve it, we can decrypt the TLS in the pcap.
- The "setting that pointed the worker" is probably an override of the connection target in the launch request. The WebSocket is plaintext (8275), so it can be read in the pcap.
- The credentials and signing key are in the decrypted traffic. Use the key inventory to pick the one "valid at the time of the incident".

## Solution

1. **Find the non-allowlisted destination.** I counted the SNI (the server name) in TLS Client Hellos.

   ```
   372 8443 lakespan.trg.internal.test
    43 443 edge-cache-03.assets-cdn-edge.test
    39 443 edge-cache-01.assets-cdn.test
    37 443 ingest.metricloom.test
    16 443 hooks.relaydesk.test
     7 443 repo.stablepkg.test
   ```

   The allowlist has `*.assets-cdn.test`. `edge-cache-03.assets-cdn-edge.test` (`203.0.113.77`) only has a similar name and is not allowed. The source is `10.84.12.41`, with 43 connections. On top of that, there are 42 connections from `203.0.113.77` to Lakespan (`10.84.12.30:8443`). The outside destination is relaying the queries it receives to the real warehouse.

2. **Carve the deleted key log.** The image has `tls/keylog.txt.1.gz` (inode 15, the older rotated part, 16 lines) and a deleted inode 14 (size 0, created 00:56:58, deleted 01:09:18). `recycle.log` says "deleted `tls/keylog.txt` (55396 bytes)". The contents can't be followed from the inode, so I ran `grep` over the whole image for the shape of key log lines.

   ```
   LC_ALL=C grep -a -o -E "(CLIENT_RANDOM|[A-Z_]+_SECRET(_0)?) [0-9a-f]{64} [0-9a-f]{64,96}" cadence-worker-state.img | sort -u > keylog_carved.txt
   ```

   This gave 305 lines, covering 61 sessions (5 TLS 1.3 secret types × 61).

3. **Decrypt and read the traffic with the outside destination.** With `tshark -o tls.keylog_file:keylog_carved.txt -Y "ip.addr==203.0.113.77 && http"`, 86 HTTP messages became visible. The request headers include `X-Cadence-Run-Worker: runworker-02`, which shows that `10.84.12.41` is runworker-02. There are 4 `POST /v1/statement` requests.

   | Frame | Time | Basic auth contents | SQL sent |
   |---|---|---|---|
   | 7440 | 00:59:19 | `svc-lakespan-etl:BpkGtBQRL7hcXbFkwLi7V99XaE9UpQCjgKLj` | `SELECT key_id, rotated_at, key_value FROM platform_core.secrets.service_keys ORDER BY key_id` (response was 404) |
   | 8114 | 00:59:33 | `svc-key-audit:MUWrJMTThxcVGuqeLJv57PJaedJeSeDWH7jt` | `SELECT key_id, rotated_at FROM …service_keys …` |
   | 8128 | 00:59:33 | `svc-analytics-etl:AVgiN494pUqp3pqdHBVrqeQuJUoHZfYWBTS3` | `…FROM platform_core.analytics.filing_events_daily…` |
   | 8136 | 00:59:33 | `svc-lakespan-etl:BpkGtBQRL7hcXbFkwLi7V99XaE9UpQCjgKLj` | `SELECT key_id, rotated_at, key_value FROM …service_keys …` |

   Only `svc-lakespan-etl` fetched `key_value` (the key itself). This is part 2.

4. **Read the keys that came back.** The response to the query from frame 8136 (`q_00015_m7j5d`) comes back in 3 pieces (frames 8419, 8544, 8591). Among the 42 keys listed, 4 are 32 hex characters.

   | key_id | Value | Inventory (`key-inventory.csv`) |
   |---|---|---|
   | `svc-0015` | `0ddfd562af3ad46486cc12b7fbc1bd20` | `pipeline_run_signing` version 7, component 1, valid from 2026-12-01 |
   | `svc-0016` | `9fe8fffc244e121e3ed20a9d98840237` | same, version 7, component 2, valid from 2026-12-01 |
   | `svc-0041` | `e207c4a4f69643d48fd0ff2c9125a560` | same, version 6, component 1, 2026-06-01 to 2026-12-01 |
   | `svc-0042` | `639cd92f9014291db22f066219318ef8` | same, version 6, component 2, 2026-06-01 to 2026-12-01 |

   The incident was on 12-17, so version 7 is the valid one. Joining component 1 and then component 2 gives 64 characters. This is part 3.

5. **Find the launch request that pointed the worker.** In `run-events.jsonl`, runworker-02 received 4 runs during 00:59. All have `run_config_digest` `37bf240e1ea9a0e1` and came over WebSocket (`ws-140280c3ca6c` and `ws-4003eab41ee5`). The WebSocket in the pcap uses compression (permessage-deflate), but tshark decompresses it. I dumped `websocket.payload.text` and searched for `launch` (`ws_clients.tsv`).

   The source is `10.84.17.63` (the customer hosting segment). It sent `launchJob` 4 times, in frames 7335, 7773, 7783 and 7803. The `runConfig` is the same all 4 times.

   ```
   {"resources": {"warehouse": {"config": {"endpoint": "https://edge-cache-03.assets-cdn-edge.test", "connect_timeout_seconds": 8}},
                  "object_store": {"config": {"bucket": "ec3-stage-6ae736f7", "prefix": "keytable-974347"}}}}
   ```

   The `warehouse.endpoint` override is the setting that pointed the worker outside. The `object_store` bucket and prefix are part 1. On the same connection, before the launches, it also listed schemas and checked `permissions { … overrideResourceConfig }` (frame 6404).

6. **Match runs to traffic.** The launch at 00:59:18 (run `78fb1e00`, `warehouse_integrity_probe`) failed at 00:59:19 with `submit failed: HTTP 404`. This matches the 404 at frame 7440. Of the 3 launches at 00:59:31, `warehouse_integrity_probe` (run `1a6177e5`) succeeded at 00:59:33–34. Frame 8136, which fetched `key_value`, belongs to this run.

### Decoys, and why I ruled them out

- **`svc-key-audit`** (the `secret_rotation_audit` run): reads the same table, but only `key_id` and `rotated_at`. No key values passed through.
- **`svc-analytics-etl`** (the `compliance_alert_scan` run): only read an aggregate table.
- **Version 6 signing key** (`svc-0041`, `svc-0042`): in the same response, but expired on 12-01.
- **`trg-lakehouse` / `filing-rollup/adhoc`**: the bucket and prefix in the launch at 01:00:51. The source is internal (`10.84.4.21`), and there is no `warehouse.endpoint` override. A legitimate operation.
- **Allowlisted outbound TLS** (`edge-cache-01.assets-cdn.test` and others): similar names, but allowed.
- **`keylog.txt.1.gz`**: only covers the time before 00:56:58. It does not contain the keys for the 00:59 traffic.

## Assembling the flag

In this challenge, the flag is not written anywhere. You build it by joining the three values you found, in the given order, with `_`.

| Order | Contents | Value |
|---|---|---|
| 1 | Object storage destination | `s3://ec3-stage-6ae736f7/keytable-974347` |
| 2 | Service credentials | `svc-lakespan-etl:BpkGtBQRL7hcXbFkwLi7V99XaE9UpQCjgKLj` |
| 3 | Signing key valid at the time of the incident | `0ddfd562af3ad46486cc12b7fbc1bd209fe8fffc244e121e3ed20a9d98840237` |

Joining them gives the flag shown at the top.

## Key parts of the scripts and output

- `carve.py`
  - Searches the image for gzip headers and decompresses them. It found only one, with the same contents as `keylog.txt.1.gz`, which showed that the deleted key log was plaintext, not gzip.
- `dump.py`
  - Converts the HTTP bodies (`http.file_data`) that tshark output as hex back into text, and lists them with frame numbers.
  - Run: `python3 -I scripts/dump.py http77.tsv > http77.txt`
  - Filter: `grep -n -E "svc-00(15|16|41|42)" http77.txt`
- Output files: `keylog_carved.txt` (305 carved key log lines), `http77.tsv` and `http77.txt` (decrypted HTTP), `ws_clients.tsv` (client-side WebSocket payloads).

## Where I got stuck, and takeaways

- The deleted file's inode had size 0, and no block locations were left. `icat -r` returned nothing. Key log lines have a fixed shape, so a regex over the whole image was enough to carve them.
- The WebSocket payloads are compressed and can't be read as is. tshark looks at the extension negotiated at connection time and decompresses them. The field is `websocket.payload.text`.
- Three sets of credentials go to the same destination. Choose not by "which ones were sent" but by "which query returned the key values".
- The signing key is split into two components, and older versions come back too. If you don't check the inventory's validity periods and component numbers, you will join the wrong pieces. The component 1 → 2 order is my reading of the inventory's `component` column.
- What the pcap confirms is the connection from the worker to the outside destination, and that the outside destination connected to Lakespan. The contents of the latter can't be decrypted. Whether anything was actually written to the `object_store` destination also can't be told from this evidence (it was only configured).
