---
title: "Smuggling guess (partial) | BSides Algiers 2k26 Hidden Dimension writeup"
summary: "A partial record of an unsolved challenge about reaching paths that a custom proxy blocks. It covers what I confirmed, my HTTP request smuggling hypothesis from the challenge text, and the next steps."
comment: "I got as far as suspecting request smuggling, but couldn't get there. If I see a similar setup again, I want to pick it up from here."
---

A writeup of "Elden Lord: The Hidden Dimension", a web challenge from BSides Algiers 2k26 CTF. I did not solve this challenge. This is a partial record. It goes as far as the hypothesis: target the gap where the proxy and the backend count request boundaries differently (HTTP request smuggling).

> The proxy bars every door marked for the hidden world. But the gate and the keep do not
> count a request the same way, and in that seam a second request slips through, and the
> veil is parted.

- Connection: `https://web-elden-lord.challenges.bsides.shellmates.club` (shared by the 5 challenges in the Elden Lord series)
- Files: `dist.zip` (`proxy/main.go`, `proxy/go.mod`, `backend/server.js`, `Dockerfile`, `docker-compose.yml`, `start.sh`, `README.md`)
- Tags: web
- Flag: not obtained

## Status

I ran out of time and ended without solving it. I only downloaded the files. I did not read the source or test anything on the server. Below, I separate what I confirmed from my hypothesis based on the challenge text.

## What I confirmed

- The file layout (list above). It has two layers: a custom proxy written in Go (`proxy/main.go`) and a Node.js backend (`backend/server.js`).
- What I learned while solving other challenges on the same server:
  - The site is Express. GET responses carry `Server: EldenPortalProxy` (they go through the custom proxy).
  - The way in is shared across the series: `POST /register` (form: username, email, password) → `POST /login` → `POST /api/prologue/complete` (JSON `{}`). The entrance to the second half is `/lands-between`, entered with `POST /lands-between/api/crossing/seen` (JSON `{}`).
  - A JSON POST without `Content-Type: application/json` returns `{"error":"Unauthorized"}` (easy to confuse with an expired login).
  - The profile on the site has a "Great Runes" field, and Mohg (The Second Dimension) seems to correspond to this challenge.

## Hypothesis (not verified)

- The challenge text, "the gate and the keep do not count a request the same way" and "in that seam a second request slips through", describes **HTTP request smuggling** exactly. If the proxy and the backend decide the body length differently (for example, which of `Content-Length` and `Transfer-Encoding` they trust), you can embed a request that the backend reads as a second one inside what the proxy sees as one request.
- "The proxy bars every door marked for the hidden world", so the goal is probably to reach an internal endpoint, which the proxy blocks by path, with the embedded second request.
- According to notes from a teammate who solved other challenges in the series, the search on the `/lands-between` side (Second Dimension) builds SQL by concatenating strings (not verified). It may be a two-step challenge, with another SQL hole behind what smuggling reaches.

## Next steps

1. Read `proxy/main.go` and check what the proxy looks at to block requests (the path check) and how it decides the body length.
2. Compare how `backend/server.js` (and Node.js's HTTP parsing) reads the same request, and find the combination where they disagree.
3. Build the same setup locally from `docker-compose.yml`, and confirm that a second request gets through, only within my own connection.
4. The live server goes through an HTTPS entrance, so check whether HTTP/1.1 reaches it as is (and is not rewritten at the entrance).

## Takeaways

- Challenges in a series share the entry steps and site layout. Writing down what you learn in the first one (how to get in, header quirks) early makes the later ones faster to start.
- I started the high-point challenge too late. Just reading the source in the files could have been done in parallel. I should have started reading as soon as I downloaded it.
