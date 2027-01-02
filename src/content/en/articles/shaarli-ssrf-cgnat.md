---
title: "100.64.0.0/10 slipped past Shaarli's SSRF check (GHSA-6q4r-g3f2-crwq)"
summary: "The SSRF check in Shaarli, a self-hosted bookmark manager, did not treat 100.64.0.0/10 as internal. Tailscale uses that range, and the PHP flags behind the check do not cover it. Fixed in 0.18.0."
comment: "It's rated Low. But if you run Tailscale on your home server, the gap was exactly where you'd want the protection."
---

Shaarli is a bookmark manager that you run on your own server. When it fetches a page title, a check stops it from connecting to internal addresses. One range got past that check: `100.64.0.0/10`.

- Affected: 0.17.0 and earlier
- Fixed in: 0.18.0 (2026-12-29)
- Severity: Low 2.2 (`CVSS:3.1/AV:N/AC:H/PR:H/UI:N/S:U/C:L/I:N/A:N`)
- Weakness: CWE-918 (server-side request forgery, SSRF)
- Advisory: [GHSA-6q4r-g3f2-crwq](https://github.com/shaarli/Shaarli/security/advisories/GHSA-6q4r-g3f2-crwq)
- CVE ID: not assigned yet (as of 2027-01-02)

In an SSRF attack, the attacker makes a server connect to places that are not reachable from outside.

## 100.64.0.0/10 is shared space that the internet cannot reach

`100.64.0.0/10` (`100.64.0.0` to `100.127.255.255`) is the "shared address space" defined in RFC 6598. It was set aside so that internet providers could put many customers behind one public address.

Unlike `10.0.0.0/8` and `192.168.0.0/16`, it is not one of the private ranges in RFC 1918. A check that only blocks private addresses easily misses it.

This range is common on home servers. Tailscale, a VPN that links your devices, gives each device an address in it. If the server running Shaarli is on Tailscale, your other devices are behind `100.64.0.0/10`.

## Cause: PHP's "reserved" flag does not include it

Up to 0.17.0, the check looked like this.

```php
function is_private_ip($ip)
{
    if (!filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4)) {
        return true; // Not a valid IPv4 — fail closed
    }

    return filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) === false;
}
```

`FILTER_FLAG_NO_PRIV_RANGE` excludes private addresses and `FILTER_FLAG_NO_RES_RANGE` excludes reserved ones. The names suggest that every internal address is covered. In fact, `100.64.0.0/10` is in neither group.

The other checks on the destination also use this function's answer. Once it says an address is public, nothing later stops the request.

## Reproduction: comparing the function's answers

I loaded the real Shaarli file in a `php:8-cli` container with no network and called the function.

| Address | `is_private_ip()` | Result |
|---|---|---|
| `127.0.0.1` | `true` | Blocked |
| `10.0.0.1` | `true` | Blocked |
| `169.254.0.1` | `true` | Blocked |
| `100.64.0.1` | `false` | **Allowed** |
| `100.127.255.255` | `false` | **Allowed** |
| `8.8.8.8` | `false` | Allowed (correct, it is public) |

I only tested the function's answers. I did not run all of Shaarli and make it connect to a device over Tailscale. From the code, both the title fetch when adding a bookmark and the handling of redirects depend on this function.

## Why the severity is Low

Only a logged-in admin can trigger these requests. Admins already control their own server, so an attacker has few direct ways to use this.

One possible case is an external page that the admin bookmarks and that redirects to `100.64.x.x`. Even then, the attacker may not be able to see the response.

## The fix: from a block list to an allow list

Version 0.18.0 turned the check around.

```php
return filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4 | FILTER_FLAG_GLOBAL_RANGE) === false;
```

`FILTER_FLAG_GLOBAL_RANGE`, added in PHP 8.2, allows only addresses that work across the whole internet. With a block list, any range you forget is allowed. With an allow list, an unknown range is blocked.

The tests now check that `100.64.0.1` and `100.127.255.255` are blocked. They also check that the addresses just outside the range, `100.63.255.255` and `100.128.0.1`, are still allowed.

## Timeline

Dates are in Japan time.

| Date | Event |
|---|---|
| 2026-11-09 | Reported through GitHub's private channel |
| 2026-12-19 | Maintainers accepted the report and wrote the fix |
| 2026-12-23 | Advisory published |
| 2026-12-29 | 0.18.0 released with the fix |

## Lessons

- When reading an address check, try `100.64.0.0/10`. The name of a built-in flag does not tell you how it treats this range.
- On PHP 8.2 or later, `FILTER_FLAG_GLOBAL_RANGE` leaves fewer gaps when you check where a server may connect.
- After a fix goes in, test the edges of what it covers. This check had itself been added in response to an earlier SSRF report.
