---
title: "ext4 free-space recovery | BSides Algiers 2k26 untrusted plugin writeup"
summary: "Using only an ext4 image of a node's /var, I link a maintenance job with no approved ticket to its target site and execution UUID. I recover deleted output from free space and show that a customer's PHP ran as root on the node."
comment: "The conclusion, that a customer's PHP was running as root, is quietly chilling. Digging through ext4 free space was a test of patience."
---

A writeup for "untrusted plugin", a forensics challenge from BSides Algiers 2k26 CTF. I link IDs that differ between pieces of evidence to find out where a customer plugin's PHP actually ran.

A customer site rollout on sites-node-07 left a maintenance job that matches no approved change ticket.
The dashboard kept its completion state, but not the site it ran for. The provider runs customer PHP
sites in containers, customers manage their own plugins, and some maintenance jobs load a site's
enabled plugins. All that was preserved is a raw ext4 image of the node's /var. Find the request and
the site, and establish where that PHP code actually ran. Start with IR-BRIEF.md.

- Files: `untrusted-plugin.zip` (`IR-BRIEF.md`, `checksums.txt`, `node07-var.img` = a raw ext4 image with no partition table, about 200 MB)
- Tags: disk, docker, linux
- Flag: `shellmates{set-template-autoupdate_7cd8c517-f0f7-443a-8a2e-c8a392e55dfd_7712c972-ccd2-43b4-a30a-81f95b1c3845_0b4b3b31-b846-47bd-b013-56cc23857efa}`
    - Part 1: the maintenance job's action name (as written in the worker log)
    - Part 2: the UUID of the request with no approved ticket
    - Part 3: the UUID of the site that job targeted
    - Part 4: the UUID of that execution

## First look

`IR-BRIEF.md` asks for three things.

1. Which request it was (the action name and the request UUID).
2. Which site it was for (the site UUID).
3. Whether the plugin's PHP ran inside the site's container or on the node (the provider side), plus the execution UUID that shows it.

The brief says "the same operation is recorded under different IDs in different evidence" and "resolve the time discrepancies before using them". So this is a challenge about following IDs and linking them.

Contents of the image (listed with `fls -r -p node07-var.img`; paths are relative to `/var`):

| Location | Contents |
| --- | --- |
| `log/sitewarden/sitewarden-maint.log.2.gz` (inode 1218) | Maintenance worker log. action, request_id, mount_id |
| `log/sitewarden/portal-actions.log.1.gz` (inode 1212) | Record of actions from the admin portal. request_id, principal |
| `log/sitewarden/change-tickets.jsonl` (inode 1211) | Approved change tickets |
| `log/sitewarden/ns-baseline.jsonl` (inode 1174) | Baseline of each process's namespaces (a namespace limits what a process can see) |
| `log/journal/…/system.journal` (inode 845) | The systemd journal (a binary log format) |
| `lib/docker/containers/<id>/config.v2.json` | Config for 18 containers. A label holds the site UUID |
| `lib/docker/image/overlay2/layerdb/mounts/<id>/mount-id` | Mapping from container ID to overlay2 mount ID |
| `lib/sitewarden/volumes/v-…/` | One volume per site (`site.json`, `plugins/`, `.cache/`) |
| `lib/sitewarden/runtime/site_bootstrap.php` (inode 33) | PHP that initializes a site and loads its enabled plugins |

## Approach

- The request with no ticket shows up as the difference between the worker log and the ticket ledger.
- The worker log records a `mount_id`, not a site. I can follow `mount_id` → container ID → site UUID in the label.
- "Where it ran" can be answered if the plugin wrote out its own namespaces. If that output file was deleted, I can recover it from free space.
- The execution UUID is in the journal. I link it by process ID (PID).

## Solution

1. **Extract the files.** `tsk_recover -e node07-var.img rec` extracted every allocated file (464 files). For the journal alone I used `icat node07-var.img 845 > system.journal`.
2. **Find the request with no ticket.** The worker log has 43 `maintenance_queued` entries. The ticket ledger has 42. Sorting the `request_id` values and diffing them with `comm -3` leaves exactly one.

```plain
$ comm -3 maint_ids chg_ids
7cd8c517-f0f7-443a-8a2e-c8a392e55dfd
```

   That line in the worker log has `23:48:51Z`, `action=set-template-autoupdate`, and `mount_id=560b0fb721d0…`. The last line of `portal-actions.log.1.gz` has the same request (`template.auto_update.set`, principal `acct-50cafb6659`). The two records agree, so this fixes the action and the request.

3. **Identify the site.** Running `grep 560b0fb7` over `layerdb/mounts/*/mount-id` hits container `b007585926ca…` (name `/trg-tenant-primary`). The label `io.thornwick.site_uuid` in its `config.v2.json` is `7712c972-ccd2-43b4-a30a-81f95b1c3845`.

   Supporting evidence: only this container's volume `v-4b026624e84cd0e0ed151178` has `plugins/asset-cache/bootstrap.php` (inode 1172). `active_plugins` in `site.json` is `["asset-cache"]`. `site-admin-audit.jsonl` (inode 1173) records the plugin being enabled at `23:48:42Z`. None of the other 17 volumes has a plugin.

4. **Read what the plugin does.** `bootstrap.php` runs only when the environment variable `SITEWARDEN_JOB` is `set-template-autoupdate`. When it runs, it builds JSON with the PID, effective UID, the mnt / pid / user entries from `/proc/self/ns/`, and whether `/var/run/docker.sock` exists. It writes this gzipped to `.cache/diag-4b4c328275.json.gz`. That file is not in the listing (it was deleted).
5. **Recover the deleted output from free space.** I searched the whole image for gzip headers (`1f 8b 08`) and printed only the ones that decompressed (`scripts/carve.py`). It found 7, and one of them is the target.

```plain
OFF 138977280 clen 137 len 168 eof True
{"ts":"2026-12-13T23:48:51Z","pid":4706,"euid":0,"egid":0,"mntns":"mnt:[4026533326]","pidns":"pid:[4026533330]","userns":"user:[4026531837]","host_docker_socket":true}
```

   Byte offset 138977280 is block 33930 (4096-byte blocks). `blkstat` says `Not Allocated`, and `ifind -d 33930` says `Inode not found`. So this is what remains of a deleted file.

6. **Compare namespaces.** In `ns-baseline.jsonl`, `mnt:[4026533326]` and `pid:[4026533330]` belong to `role: node-maintenance` (the node-side maintenance process). Container b007 has `mnt:[4026533398]` and `pid:[4026533401]`. The plugin's record matches the node side, the UID is 0 (root), and it can see the Docker socket. **The customer's PHP ran as root on the node, not inside the container.**
7. **Identify the execution UUID.** I read the journal (`scripts/jrnl.py`) and pulled the entry where `_PID` is 4706.

```plain
82	2026-12-13T23:48:51.314171+00:00	4706	sitewarden-main	site_bootstrap execution_id=0b4b3b31-b846-47bd-b013-56cc23857efa
```

   Supporting evidence: the journal has 43 `site_bootstrap` entries, and the worker log has 43 queued entries, in matching order. The target request is 9th from the end, and the PID 4706 entry is also 9th from the end.

### Decoys and why I ruled them out

- **`.cache/backup-1db51127cd.json` (inode 1213)**: It is in the same volume and its time is also `23:48:51Z`. But its PID is 33, its UID is 1001, and its namespaces are container b007's. It is a normal backup that ran inside the container, not the plugin's output.
- **Other execution_ids around `23:48:51`**: There are more than 10, for PIDs 4700–4760. A timestamp with one-second precision cannot pick one. The PID 4706 from the recovered record narrows it to one.
- **`tenant_cleanup` in the worker log** (`23:48:52Z`, same mount, deletes `backup_helper.sh`): This is a cleanup record, not a request.
- **Other requests with the same action**: There are 9 `set-template-autoupdate` entries, but 8 of them have tickets.

## Building the flag

In this challenge, the flag is not written anywhere. You build it by joining the four values you found with `_`, in the required order.

| Order | Meaning | Value | Found in |
| --- | --- | --- | --- |
| 1 | Action name | `set-template-autoupdate` | Step 2 (worker log) |
| 2 | Request UUID | `7cd8c517-f0f7-443a-8a2e-c8a392e55dfd` | Step 2 (difference from the ticket ledger) |
| 3 | Site UUID | `7712c972-ccd2-43b4-a30a-81f95b1c3845` | Step 3 (container label) |
| 4 | Execution UUID | `0b4b3b31-b846-47bd-b013-56cc23857efa` | Step 7 (PID 4706 in the journal) |

Joined together, it looks like this.

```plain
shellmates{set-template-autoupdate_7cd8c517-f0f7-443a-8a2e-c8a392e55dfd_7712c972-ccd2-43b4-a30a-81f95b1c3845_0b4b3b31-b846-47bd-b013-56cc23857efa}
```

## Script highlights and output

- `carve.py`
    - Reads the whole image. At each `1f 8b 08` offset it tries to decompress with `zlib.decompressobj(31)` and skips on failure. On success it prints the offset, compressed length, decompressed length, and the start of the content.
    - Run: `python3 -I scripts/carve.py ex/untrusted-plugin/node07-var.img 700 > carve.txt`
- `jrnl.py`
    - A minimal journal reader. It checks the incompatible flags in the header to decide whether the file uses the compact format (4-byte item references). It walks the objects from the start, and for each type-3 object (entry) it collects the `KEY=value` pairs from the referenced data objects into one line of JSON.
    - Run: `python3 -I scripts/jrnl.py system.journal > journal.jsonl` (45 entries; `incompat=28 hsize=272 compact=True`)
    - Filter: `jq -r 'select(._PID=="4706")|[.__seq,.__rt,._PID,._COMM,.MESSAGE]|@tsv' journal.jsonl`

## Pitfalls and lessons

- macOS has no `journalctl`. `strings` lists the execution_ids, but cannot link them to PIDs. The format is simple, so a small script that reads only entries and data objects was enough. If you miss whether it is the compact format, the reference width is wrong and nothing parses.
- The deleted file did not show up in the `fls` listing (its directory entry was gone too). Reading the plugin told me it "writes gzip", so I switched to searching for gzip headers.
- The worker log, the portal log, the journal, and the Docker config each use a different ID (request_id, mount_id, container ID, PID, execution_id). Building a mapping table one link at a time is the fastest path.
- You can say for certain whether something "ran in the container" by comparing namespace numbers against the baseline. This `/var` image alone does not show the node's `/etc`, its memory, or what else the plugin did.
