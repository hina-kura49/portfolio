---
title: "Taking over any lemmy community with one message (GHSA-8rh4-mj92-p4r7)"
summary: "In lemmy 0.19.21, a remote server without an account could take over or delete any local community. lemmy checked the signature on the wrapper but not who sent the activity inside it. Fixed in 0.19.22."
comment: "It checks who sent the envelope but never the signature on the letter inside. The saddest part is that the fix was already on main and just hadn't made it to the stable branch."
---

lemmy is a Reddit-style forum made of servers that talk to each other. In 0.19.21, a remote server could run moderator actions on someone else's community by sending one signed message. The attacker did not need an account on the victim server.

- Affected: lemmy 0.19.21 (I did not test earlier versions)
- Fixed in: 0.19.22 (2026-12-08)
- Severity: High 8.2 (`CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:H/A:L`)
- Weaknesses: CWE-290 (authentication bypass by spoofing), CWE-863 (incorrect authorization)
- Advisory: [GHSA-8rh4-mj92-p4r7](https://github.com/LemmyNet/lemmy/security/advisories/GHSA-8rh4-mj92-p4r7)
- CVE ID: not assigned yet (as of 2027-01-02)

If you run 0.19.21, please upgrade to 0.19.22 or later.

## Background: an Announce is a wrapper

lemmy servers talk over a protocol called ActivityPub. Each operation, such as posting or deleting, is a JSON object called an activity. The sending server signs the HTTP request and posts it to the other server's `/inbox`.

When something happens in a community, the community wraps the original activity in an `Announce` and sends it to its followers. The receiver therefore sees two senders.

| | Who it names | Covered by the signature? |
|---|---|---|
| Outer `actor` | The community passing it on | Yes |
| Inner `actor` | The person who did the original action | No |

The inner `actor` is just text written by the outer sender. So the receiver has to check that the wrapper came from the same community that the inner activity is about.

## Cause: two gaps that line up

### The wrapper's sender is never compared with the inner community

In 0.19.21, `AnnounceActivity::receive` took the inner activity out and passed it straight to verification and execution.

```rust
let community = object.community(context).await?;
can_accept_activity_in_community(&Some(community), context).await?;

// verify here in order to avoid fetching the object twice over http
object.verify(context).await?;
object.receive(context).await
```

`community` is the community named by the inner activity. `self.actor` is the community that sent the wrapper. Nothing checks that they are the same. A community on `evil.test` could wrap an action against a community on `victim.test`, and it was accepted.

### A shortcut trusts anyone on the same domain

For moderator actions, `verify_mod_action` checks the actor's permission. It contains a shortcut.

```rust
// mod action comes from the same instance as the community, so it was presumably done
// by an instance admin.
// TODO: federate instance admin status and check it here
if mod_id.inner().domain() == community.actor_id.domain() {
  return Ok(());
}
```

If the actor and the community share a domain, lemmy presumes that an admin of that server did it. That only holds when the actor's name is genuine. Because of the first gap, the attacker can write any `actor`. Naming a real user on the victim server was enough to pass the permission check.

## Reproduction on the official image

I ran the official Docker image `dessalines/lemmy:0.19.21` on a Docker network with no outside access. The attacker needs their own domain, the name of a target community, and the name of one user on the victim server.

The message looks like this (shortened).

```json
{
  "type": "Announce",
  "actor": "https://evil.test/c/x",
  "object": {
    "type": "Update",
    "actor": "https://victim.test/u/admin",
    "object": {
      "type": "Group",
      "id": "https://victim.test/c/test",
      "inbox": "https://evil.test/c/x/inbox",
      "publicKey": { "publicKeyPem": "<attacker key>" }
    }
  }
}
```

It is signed with the real key of `evil.test`, so signature verification passes. The server answers HTTP 200. After that, `https://victim.test/c/test` shows the attacker's public key and inbox.

Other moderator actions also worked, each with one message.

| Inner activity | Result |
|---|---|
| `Update` (Group) | The community's public key and inbox are replaced |
| `Add` | The attacker's account becomes a moderator |
| `Delete` (post) | The post is removed as a moderator action |
| `Block` | The server's own admin can be banned from their community |
| `Delete` (community) | The community is gone and the API returns `couldnt_find_community` |

The moderation log records the impersonated user. Anyone reading only the log would think that user did it.

The lab uses one extra setting. Release builds of lemmy refuse peers on private IP addresses, so I allowed them with `DANGER_FEDERATION_ALLOW_LOCAL_IP=1`. An attacker with a public address does not need it.

## Other servers are affected too

I also tested a third server that follows the community whose key was replaced.

Right after the replacement, that server still remembered the old key and rejected the attacker's signature as invalid. lemmy refetches a community's details after 24 hours. After the refetch, the third server accepted a deletion signed with the attacker's key as a genuine action from the community.

I did not wait 24 hours. I moved the last refresh time in the third server's database back by 25 hours.

## What did not work

- Site-wide bans. lemmy rejects a remote ban that would affect a user on their home server.
- Rewriting posts, comments or user profiles. lemmy does not let remote servers overwrite local data.
- Permanent deletion. An admin can restore a deleted community, although it could be deleted again until the server was patched.

## The fix: check the sender and limit overwrites

0.19.22 checks that the wrapper's sender is the community inside it.

```rust
let community = object.community(context).await?;
verify_urls_match(community.actor_id.inner(), self.actor.inner())?;
```

A remote `Update` can also no longer change the public key, inbox and similar fields of a local community. If someone finds a way around the first check, replacing the key becomes harder.

The same-domain shortcut is still in 0.19.22. With the outer check in place, the steps above no longer reach it.

The `main` branch had this check since April 2026. The pull request ([#6473](https://github.com/LemmyNet/lemmy/pull/6473)) said it needed a backport to 0.19, but the line for `Announce` had not been carried over to the stable branch.

## Timeline

Dates are in Japan time.

| Date | Event |
|---|---|
| 2026-11-26 | Reported through GitHub's private channel |
| 2026-12-01 | Maintainers wrote the fix |
| 2026-12-08 | 0.19.22 released |
| 2026-12-16 | Advisory published |

## Lessons

- With wrapped messages, first write down what the signature covers. Once it was clear that only the outer sender was protected, every use of the inner `actor` became something to check.
- A guess such as "this is presumably an admin" has a precondition. If that precondition depends on a check somewhere else, losing one breaks both.
- Differences between the development and stable branches are worth reading. A check that exists only on the development branch points to a hole left in the stable one.
