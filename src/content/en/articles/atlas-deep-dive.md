---
title: "Atlas Deep Dive: Looking at My Own Product as an Investor Would"
summary: "I break down Atlas, the case management tool I make for hardware security assessments, in the same format I use for listed companies. It has no revenue yet. I cover whose problem it solves, the competition, what is missing and what I need to find out next."
---

> **Key points**
>
> - Atlas lets hardware security teams manage engagements, devices, findings and tasks as linked records. It is open source under the MIT License.
> - It has no billing and earns no revenue. Three weeks after release, there is no evidence yet of wide use.
> - The tailwind is the EU Cyber Resilience Act, which requires device makers to keep handling vulnerabilities.
> - The biggest gaps are report output and importing existing data. These are the exit and the entrance of assessment work.

I wrote this about my own product, so there is a risk of going easy on it. To avoid that, I use the same headings as the [Palantir piece](/en/articles/palantir/) and say so when a number does not exist.

## What the product is

In a hardware assessment, one engagement covers several devices, each device produces findings, and each finding creates work to reproduce, report and retest. Atlas holds these four as linked records from the start.

| Item | Detail |
| --- | --- |
| Type | Web app for case management that you can host yourself |
| Released | December 2026 (GitHub, MIT License) |
| Made by | One person |
| Languages | Japanese and English |
| Revenue | None |

The full list of features is in the [introduction](/en/articles/atlas/).

## Whose problem it solves

The intended users are teams of a few to a dozen or so people who assess hardware and embedded devices, both at security firms and inside manufacturers.

Their trouble is that records live in different places. With findings in a spreadsheet, evidence in folders and work in an issue tracker, someone has to match up by hand which board revision a finding belongs to and whether the fix was retested.

Unlike web testing, the target is a physical object. Unless a finding is tied to the board revision, the individual unit and the firmware taken from it, the same state cannot be reproduced at a retest months later.

## How it could make money

Today it does not. The code is under the MIT License, so the code itself cannot be what I sell. There are three possible forms.

| Form | Who pays | Difficulty |
| --- | --- | --- |
| A paid hosted version | Teams that do not want to run a server | Customers must trust me with undisclosed vulnerabilities |
| Setup and customization | Manufacturers and security firms that want it in-house | Scales with my hours, so it stays small |
| Paid features for large organizations | Companies that need audit and access control | The line between free and paid can cause a backlash |

I would try setup services first. Not wanting to hand undisclosed vulnerabilities to an outsider should be a strong concern in this field. I have not yet confirmed that with users.

## The numbers

These are only the numbers that can be checked, as of January 2, 2027.

| Metric | Value |
| --- | ---: |
| GitHub stars | 1 |
| Forks | 0 |
| People who viewed the repository (last 14 days) | 3 |
| Paying customers | 0 |

The honest reading is that nothing here shows demand yet. Clone counts are available too, but they include automated collection, so I do not treat them as users.

## Why now

The EU Cyber Resilience Act is changing the work of device makers.

| Date | What starts |
| --- | --- |
| September 11, 2026 | Duty to report actively exploited vulnerabilities and severe incidents |
| December 11, 2027 | The main obligations, including design, vulnerability handling and documentation |

The reporting duty also covers products already on the market. Makers need to be able to say at any time which version of which product has which vulnerability and whether it was fixed. Records once thrown away at the end of an engagement become records kept for the life of the product.

Complying with this law will not automatically turn into demand for Atlas. Makers may first buy tools for software bills of materials or vulnerability monitoring.

## Strengths

**It is built in the language of hardware.** Devices are records of their own from the start, findings carry an attack surface and CVSS, and every evidence file is stored with its SHA-256 fingerprint.

**You can host it yourself.** Teams that cannot let undisclosed vulnerabilities leave the building can still use it.

**It carries no AI cost.** Atlas does not call an AI service. The AI on the user's machine reads and writes Atlas with that user's permissions. More use does not mean a higher AI bill, and the user decides whether data goes to an outside AI.

## Weaknesses and risks

**It cannot produce a report.** The deliverable of an assessment is the report. However well the findings are organized, if someone still has to copy them into a document at the end, there is less reason to switch. Dradis and PlexTrac, two of the tools compared below, both put report writing up front.

**It cannot import existing data.** There is no way to load findings from a spreadsheet in bulk. On day one, a team cannot test its value on its own engagement.

**The market is small.** Far fewer teams assess hardware than test websites. I have not calculated the size of the market. The place to start is counting security firms that do this work and manufacturers with product security staff.

**One person makes it.** Users will naturally wonder what happens if maintenance stops. Open code is a form of insurance, but not a full answer.

**It is easy to copy.** The code is public, and a general issue tracker could do much of what it does. Almost nothing in Atlas today can be defended by technology alone.

## How it differs from competitors

| | Good at | Where it runs | Price |
| --- | --- | --- | --- |
| Spreadsheets and notes | Quick to start, familiar to everyone | Anywhere | Almost free |
| Dradis | Writing assessment reports | Your own server | From $100 per tester per month (3 or more seats, billed yearly) |
| AttackForge | Managing whole testing programs | Cloud; self-hosting for enterprises | Published price list |
| PlexTrac | Reporting and prioritizing fixes | Ask the vendor | By quote |
| Atlas | Hardware engagement records built around devices | Your own server | Free (MIT) |

PlexTrac has been acquired by Brinqa. I read that as a move from a reporting product toward managing vulnerabilities across a whole company.

The real competitor is the spreadsheet in the first row. For a team with no specialist tool, it comes down to whether there is a reason to go to the trouble of switching.

## My view

As an investor, I would not put money into Atlas today. There is no evidence of demand, and both the entrance (import) and the exit (reports) of the work are missing.

I keep going because device makers now need to hold vulnerability records for a long time, and I think the unit of those records will shift from the engagement to the product. Atlas is built around devices, which suits that change.

This is the order in which I will test it.

| Step | What to find out | Keep going if |
| --- | --- | --- |
| 1 | Ask 10 people who do assessments how they keep records today | 5 or more lose time matching records up |
| 2 | Build spreadsheet import and report output | One engagement can be finished entirely in Atlas |
| 3 | Have 3 teams use it on real engagements | They use it again for a second one |
| 4 | Offer paid setup | One company pays |

If step 1 falls short of five, I will choose a different problem rather than add features.

## Sources

Checked on January 2, 2027.

- [hina-kura49/atlas (GitHub)](https://github.com/hina-kura49/atlas): features, license and stars. The number of viewers comes from a page only the owner can see
- [Safer and more secure digital products (European Commission)](https://commission.europa.eu/news-and-media/news/safer-and-more-secure-digital-products-2026-09-11_en): dates of the Cyber Resilience Act
- [The EU Cyber Resilience Act (Kirkland & Ellis)](https://www.kirkland.com/publications/kirkland-alert/2026/09/the-eu-cyber-resilience-act): reporting duties for products already on the market
- Pricing pages of [Dradis](https://dradis.com/pricing.html), [AttackForge](https://attackforge.com/pricing) and [PlexTrac](https://plextrac.com/pricing/)
