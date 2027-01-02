---
title: "I built Atlas, one place for hardware assessment projects, findings and tasks"
summary: "Atlas is a case management tool for hardware security teams. It links engagements, devices, findings and tasks, and has an MCP server built in."
comment: "When devices, findings and tasks all live in different places, you lose track of an assessment fast. Just having them linked makes writing the report so much easier."
---

Atlas is a case management tool for hardware security teams. It links engagements, devices, findings (the problems you discover) and tasks. It also has automations and a built-in MCP server, so the AI on your machine can read and write the records. MCP is a common protocol for connecting AI tools to other services. The code is published under the MIT License.

[hina-kura49/atlas on GitHub](https://github.com/hina-kura49/atlas)

## Why I built it

One hardware assessment can include several devices. Each device produces findings, and each finding creates work: reproduce it, report it, retest it.

If you keep these in separate spreadsheets, notes and task tools, you can no longer see how they connect. Every time you ask "which board was this found on?" or "has this been retested?", you have to open several places.

Those connections are exactly what a report needs. So I built a tool where engagements, devices, findings and tasks are linked records from the start.

## What it does

![The Atlas home screen, with counts of open findings and tasks, a chart of findings over time, and open items per engagement (sample data)](/images/articles/atlas-home.webp)

- **Map an engagement**: Link engagements, devices, findings and tasks. The menu on the left shows how far each active engagement has come.
- **Track findings**: Record severity (Critical to Info), attack surface, CVSS, CWE, CVE, steps to reproduce and remediation. Evidence files are kept with their SHA-256, a fingerprint calculated from the contents.
- **Tables and boards**: Atlas remembers the filters, sorting, grouping and visible fields for each kind of record.
- **Home**: See open findings and tasks, overdue items, charts for a period you choose (compared with the previous one), and open items per engagement.
- **Automations**: Build them as "trigger → conditions → actions". Templates include "create an urgent task for a Critical finding" and "retest when a finding is fixed".
- **Connect your own AI**: Each member connects their AI command-line tool to the built-in MCP server, with their own permissions.
- **Work as a team**: Use several workspaces, invitations and roles (owner, admin, member, viewer).
- **Change its shape**: Add fields, and even your own kinds of records (objects), from the screen.

![The findings board, with cards in the columns untriaged, reproduced, reported and fixed, showing severity and the IDs of the engagement and device (sample data)](/images/articles/atlas-board.webp)

## How to use it

There is no packaged release yet. The README explains how to run it on your own machine. You need Node 26 or later, pnpm and Docker.

```sh
docker run -d --name atlas-db -e POSTGRES_USER=bench -e POSTGRES_PASSWORD=bench -e POSTGRES_DB=bench \
  -p 127.0.0.1:55433:5432 -v atlas-db-data:/var/lib/postgresql/data postgres:16
cp .env.example .env
pnpm install
pnpm db:seed     # sample data, including the past three months of activity
pnpm dev         # server on :4100, web app on :4173
```

Open `http://localhost:4173` and sign in with the sample account in the README (for local development only).

To connect an AI, create a key under "MCP" in the settings. The screen shows the command for each command-line tool.

```sh
<CLI> mcp add --transport http atlas http://localhost:4173/api/mcp --header "Authorization: Bearer rbm_..."
```

Once connected, you can ask for things like "Look at the High findings in PRJ-1, break them into tasks and assign them to me." There are seven tools: `get_workspace`, `list_records`, `get_record`, `create_record`, `update_record`, `delete_record` and `add_comment`.

## How it works

The server uses Fastify and PostgreSQL. The web app uses React 19 and Vite. The main design decisions are in `docs/architecture.md`.

- **Records are built from metadata.** Engagements, devices, findings and tasks are themselves defined as rows in `object_definitions` and `field_definitions`. The values go into `records.data` (JSONB). Adding a field or a new kind of record does not require changing the tables.
- **Every change is kept as an event (`events`).** The timeline, automations, webhooks and audit all read the same events.
- **There is one way in.** The screen, automations and MCP all go through the same `createRecord` and `updateRecord`. Validation, permissions and event logging stay in one place.
- **Automations stop at a depth of 3.** A change made by an automation is also an event and can start another automation, so the chain has a limit.
- **An MCP key belongs to a person and a workspace.** It works only while that person is a member, and only within their role. The database keeps just a hash, and the server itself never calls an AI. I wrote about how I got to this design in [another article](/en/articles/atlas-mcp-only/).

There are also rules for security.

- Sessions use HttpOnly cookies. Requests that change data with a cookie must include `x-bench-csrf: 1`.
- Passwords are stored with scrypt, and sign-in is limited to 10 attempts per 15 minutes.
- For outgoing webhooks, Atlas checks the destination IP right before connecting. This also stops DNS rebinding, an attack that abuses a second name lookup. The body is signed with HMAC-SHA256.
- Evidence files are always sent as downloads. Icons can only be PNG, JPEG or WebP; SVG is not accepted.

## Limits and what comes next

`docs/architecture.md` lists these points under "to decide before launch":

- Sending email (invitations, password resets), billing, how long to keep audit logs, and backups
- Where to store attachments (currently the local disk)
- The sign-up response reveals whether an email address is already registered
