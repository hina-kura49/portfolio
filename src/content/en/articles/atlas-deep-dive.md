---
title: "Atlas Deep Dive: Would I Invest in My Own Product?"
summary: "If I'm going to take listed companies apart, it's only fair to look at my own product the same way. So here is Atlas, my case management tool for hardware security assessments. Revenue: zero. GitHub stars: one."
---

I wrote about what's strong and weak at [Palantir](/en/articles/palantir/), so now my own product gets the same treatment. I can't be hard only on other people's companies.

> **The short version**
>
> - Revenue is zero. There is no evidence yet that people use it.
> - The timing isn't bad, I think. A new EU law means device makers have to keep vulnerability records for the long run.
> - But it can't produce a report and it can't import your existing data. Until it does both, it's hard to use for real work.

I made this thing, so I'm bound to go easy on it. The one rule I'll keep is to say so when a number doesn't exist.

## What it is

Atlas is a case management tool for teams that do hardware security assessments.

| Item | Detail |
| --- | --- |
| Type | Web app for case management that you can host yourself |
| Released | December 2026 (GitHub, MIT License) |
| Made by | One person |
| Languages | Japanese and English |
| Revenue | None |

Records from a hardware assessment branch quickly. One engagement has several devices, each device has findings, and each finding needs to be reproduced, reported and retested. Atlas keeps engagements, devices, findings and tasks linked from the start.

What it can do is covered in the [introduction](/en/articles/atlas/). Here I look at it as a business.

## Who has the problem?

I have in mind teams of a few to a dozen or so people who do assessments, at a security firm or inside a manufacturer.

Findings in a spreadsheet, evidence in folders, work in an issue tracker. Split up like that, somebody ends up asking "which board was this again?" and "did we retest after the fix?" and matching it all up by hand.

Unlike web testing, the target is a physical thing. Unless you tie a finding to the board revision, the unit and the firmware you pulled from it, you can't get back to the same state at a retest months later. I think that is hard for an ordinary issue tracker to cover.

## How would it make money?

Right now it doesn't. The code is out under the MIT License, so I can't sell the code itself. These are the options I can think of.

| Form | Who pays | Difficulty |
| --- | --- | --- |
| A paid hosted version | Teams that do not want to run a server | Customers must trust me with undisclosed vulnerabilities |
| Setup and customization | Manufacturers and security firms that want it in-house | Scales with my hours, so it stays small |
| Paid features for large organizations | Companies that need audit and access control | The line between free and paid can cause a backlash |

If I try one, it will be help with setup. Not many companies would want to leave undisclosed vulnerabilities on the server of someone they don't know. That's my guess, though. I haven't checked it with users.

## The numbers

This is all I have to show, as of January 2, 2027.

| Metric | Value |
| --- | ---: |
| GitHub stars | 1 |
| Forks | 0 |
| People who viewed the repository (last 14 days) | 3 |
| Paying customers | 0 |

As you can see, nothing here says people want it.

The clone count is a bit higher, but it includes bots, so I left it out. It's tempting to show only the flattering numbers. I'm resisting.

## Even so, the timing isn't bad

The EU Cyber Resilience Act has started to apply. It asks makers of software and connected devices to look after vulnerabilities even after the product is sold.

| Date | What starts |
| --- | --- |
| September 11, 2026 | Duty to report actively exploited vulnerabilities and severe incidents |
| December 11, 2027 | The main obligations, including design, vulnerability handling and documentation |

The reporting duty covers products that have already been sold. So a maker has to be able to say, at any time, what is wrong in which version of which product and whether it was fixed. Records that used to be thrown away when an engagement ended now have to live as long as the product does.

That doesn't mean Atlas will sell. A tool for tracking software components, or a service that watches for vulnerabilities, may well get bought first.

## What's good about it

Devices are the main character. Each one is a record of its own, findings carry an attack surface and CVSS, and evidence files keep a fingerprint (SHA-256). That's a different starting point from a web testing tool with a device field bolted on.

You can also run it on your own server, which matters a lot for teams whose information can't go outside.

And there's no AI bill. Atlas doesn't call an AI. The one on your machine reads and writes Atlas, and you decide whether an outside AI gets to see the data.

## What's not

This section is longer.

It can't produce a report. An assessment ends when you hand over the report. However tidy the findings are, if you still copy them out by hand at the end, half the reason to switch is gone. Dradis and PlexTrac, which I compare below, both put report writing up front.

It can't import your data. Findings in a spreadsheet have to be typed in one at a time on the screen, or added by asking your own AI. Someone who came to give it a quick try will leave right there.

The market is probably small. Far fewer teams test hardware than websites. I haven't counted how many. That starts with listing security firms that do this and manufacturers with product security staff.

It's just me. "What happens if this person quits?" is a fair question. The code is public, so in the worst case you could fix it yourself, but whether that reassures anyone is another matter.

And it can be copied. The code is open, and with some effort an ordinary issue tracker could do something similar. Almost nothing in Atlas today is protected by technology.

## What else is out there

| | Good at | Where it runs | Price |
| --- | --- | --- | --- |
| Spreadsheets and notes | Quick to start, familiar to everyone | Anywhere | Almost free |
| Dradis | Writing assessment reports | Your own server | From $100 per tester per month (3 or more seats, billed yearly) |
| AttackForge | Managing whole testing programs | Cloud; self-hosting for enterprises | Published price list |
| PlexTrac | Reporting and prioritizing fixes | Ask the vendor | By quote |
| Atlas | Hardware engagement records built around devices | Your own server | Free (MIT) |

PlexTrac was bought by a company called Brinqa. I take that as a move beyond assessment reports, toward handling every vulnerability in a company.

But the strongest rival is the spreadsheet in the top row. It's already open, everyone knows how to use it, and it costs next to nothing. If Atlas isn't worth the trouble of leaving it, comparing the other rows is pointless.

## Would I invest?

No. Not in Atlas as it is today.

There's no evidence that people want it, and the way in (import) and the way out (reports) are both missing.

I keep building it because I think the unit of these records is going to change from the engagement to the product. If makers have to keep vulnerability records for each product, a tool with the device at its center fits as it is. I can't find out whether that bet is right just by building. So I'll check, in order.

| Step | What to find out | Keep going if |
| --- | --- | --- |
| 1 | Ask 10 people who do assessments how they keep records today | 5 or more lose time matching records up |
| 2 | Build spreadsheet import and report output | One engagement can be finished entirely in Atlas |
| 3 | Have 3 teams use it on real engagements | They use it again for a second one |
| 4 | Offer paid setup | One company pays |

If I can't get to five out of those first ten, I won't add features. I'll go back and pick a different problem.

## Sources

Checked on January 2, 2027.

- [hina-kura49/atlas (GitHub)](https://github.com/hina-kura49/atlas): features, license and stars. The number of viewers comes from a page only the owner can see
- [Safer and more secure digital products (European Commission)](https://commission.europa.eu/news-and-media/news/safer-and-more-secure-digital-products-2026-09-11_en): dates of the Cyber Resilience Act
- [The EU Cyber Resilience Act (Kirkland & Ellis)](https://www.kirkland.com/publications/kirkland-alert/2026/09/the-eu-cyber-resilience-act): reporting duties for products already on the market
- Pricing pages of [Dradis](https://dradis.com/pricing.html), [AttackForge](https://attackforge.com/pricing) and [PlexTrac](https://plextrac.com/pricing/)
