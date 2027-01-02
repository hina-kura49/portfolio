---
title: "Palantir Deep Dive: Breaking Down a Year in Which Revenue Nearly Doubled"
summary: "The first S&P 500 company in this series is Palantir. Its revenue in July–September 2026 was 1.96 times the year before. I break down how it earns money, where the growth comes from and what could go wrong, from its annual and quarterly reports and through a VC's eyes."
---

> **Key points**
>
> - Revenue for July–September 2026 was $2.31 billion, up 96% from a year earlier, with an operating margin of 47%.
> - US companies drive the growth. Revenue per customer (up about 88%) contributed more than the number of customers (up 29%).
> - Gross margin was 83%, above the 82% of a year earlier but down for two quarters in a row from 87% in January–March 2026. Third-party cloud hosting makes up most of the added cost.
> - The US accounts for 84% of revenue, and many contracts can be ended early at the customer's convenience.

This piece is meant to explain the business from public documents. It is not a recommendation to buy or sell the stock, and it does not cover the share price or market value. Unless noted, the numbers come from the company's filings with the US Securities and Exchange Commission (SEC).

## What the company does

Palantir makes software that connects data scattered across an organization so that people can use it in decisions and daily operations. It was founded in 2003 and began with software that supported counterterrorism investigations by US intelligence agencies. It later expanded to private companies.

| Item | Detail |
| --- | --- |
| Founded | 2003 |
| Headquarters | Aventura, Florida, US (as listed in the September 2026 quarterly report) |
| Listing | Direct listing in 2020; in the S&P 500 since September 23, 2024 |
| CEO | Alexander Karp |
| Employees | 4,429 full-time (end of 2025) |
| Customers | 1,090 (organizations that generated revenue in the 12 months to September 2026) |

Note how customers are counted. In a large government agency, each division that signs its own contract and is invoiced separately counts as one customer.

### Four products and the "Ontology"

There are four products.

| Product | Role |
| --- | --- |
| Gotham | For defense and intelligence: seeing what is happening in the field and planning missions |
| Foundry | The base for integrating data, analyzing it and building business apps. Every commercial customer uses it |
| AIP | Connects large language models to the customer's data and operations. Launched in 2023 |
| Apollo | Delivers and keeps updating software in the cloud, on customers' own servers and in disconnected environments |

At the center of all four is a layer the company calls the Ontology. It defines real-world objects such as plants, parts, orders and patients, the relationships between them, and actions such as "place an order" or "approve", in one form shared across the organization.

This layer is what lets AIP reach into operations. Given only the column names of a table, a language model cannot tell which column is stock or which action places an order. Once objects and actions are defined, the model can call those actions within the user's permissions.

## How it makes money

Revenue comes from software subscriptions and the maintenance and professional services that go with them. Contracts usually run one to five years, and revenue is generally spread evenly over the term.

Customers are either government or commercial, each split into US and non-US.

| July–September 2026 | Revenue ($ million) | Share | Year over year |
| --- | ---: | ---: | ---: |
| US commercial | 984 | 43% | +148% |
| US government | 953 | 41% | +96% |
| Non-US commercial | 184 | 8% | +21% |
| Non-US government | 193 | 8% | +31% |
| Total | 2,313 | 100% | +96% |

The two non-US rows are my estimates, calculated by subtracting the US figures from the totals.

In this quarter, US commercial revenue passed US government revenue for the first time. The image of a government contractor no longer matches where the money comes from.

![US commercial revenue by quarter, rising every quarter from $214 million in October–December 2024 to $984 million in July–September 2026](/images/articles/palantir-us-commercial-en.svg)

### How it sells: show something working first

Palantir says it deliberately seeks projects that are hard to install and carry a high risk of failure. Fewer competitors go after work that others avoid, and the result is hard to replace once in place.

The old weakness was that pilots took months, at Palantir's own expense. The company now uses short events called AIP bootcamps to build a working process on the customer's real data within days.

The share of revenue spent on selling fits this account. Sales and marketing fell from 61% of revenue in 2019 to 24% in 2025 and 18% in January–September 2026. Revenue itself grew a great deal over the same period, so bootcamps cannot take all the credit.

## The numbers

![Revenue by year from 2018 to 2025, rising from $0.6 billion to $4.5 billion](/images/articles/palantir-revenue-en.svg)

| Year to December | Revenue growth | Gross margin | Sales and marketing | Stock compensation | Operating margin |
| --- | ---: | ---: | ---: | ---: | ---: |
| 2019 | +25% | 67% | 61% | 33% | −78% |
| 2020 | +47% | 68% | 63% | 116% | −107% |
| 2021 | +41% | 78% | 40% | 50% | −27% |
| 2022 | +24% | 79% | 37% | 30% | −8% |
| 2023 | +17% | 81% | 33% | 21% | 5% |
| 2024 | +29% | 80% | 31% | 24% | 11% |
| 2025 | +56% | 82% | 24% | 15% | 32% |

Sales and marketing and stock compensation are shown as a share of revenue.

Growth slowed to 17% in 2023, then sped up again after AIP launched. Growth usually slows as revenue gets larger, so this shape is rare. Stock compensation exceeded revenue in 2020 because of costs that came with the listing.

### Breaking down the growth: more customers, or more per customer?

Here US commercial revenue is split into the number of customers and the revenue from each. Both cover the 12 months to September.

| | To September 2025 | To September 2026 | Growth |
| --- | ---: | ---: | ---: |
| Revenue ($ million) | 1,172 | 2,850 | +143% |
| Customers | 530 | 686 | +29% |
| Revenue per customer ($ million) | 2.2 | 4.2 | +88% |

Most of the growth comes from expansion within existing customers. The company's net dollar retention, which compares what last year's customers pay now with what they paid then, was 165%. Revenue from the same customers grew 1.65 times even after cancellations and cuts.

Another clue points the same way. Of the $619 million increase in commercial revenue in July–September, $407 million (66%) came from organizations that were already customers at the end of 2025. For government the figure is 94%.

### Quality of earnings

- **It is profitable even after stock compensation.** The company leads with an "adjusted operating margin" of 62%, which leaves stock compensation out. With it included, the margin is 47%, and that is the figure I use here.
- **It pays almost no tax.** On pre-tax income of $1.15 billion for the quarter, tax was $14 million, or about 1%. Nothing guarantees that this will last, so operating income is a safer measure than net income.
- **It has plenty of cash.** It holds $10.4 billion in cash, cash equivalents and US Treasury securities, and has no debt.

## Strengths

**Definitions of the work build up inside each customer.** The more departments use the product, the richer the definitions of objects, relationships and actions become. Switching away means rebuilding those definitions, the permissions and the screens, on top of moving the data. The steady rise in revenue per customer is consistent with this.

**It can stand apart from the race between language models.** AIP connects to both commercial and open models. Whichever model is best, something has to connect it to the customer's data and operations.

**It runs in difficult environments.** The software can be delivered to customers' own servers and to networks cut off from the outside. What was built for defense also works in heavily regulated industries.

## Weaknesses and risks

**Gross margin has fallen for two quarters in a row.** In 2026 it was 87% in January–March, 85% in April–June and 83% in July–September. It is still above the 82% of a year earlier, so it is too early to call this a decline. Cost of revenue for July–September rose by $176 million from a year earlier, and $135 million of that was third-party cloud hosting. The filing gives no further breakdown, but more AI processing may be part of it. If costs rise with use, gross margin will settle below today's level.

**It depends on the US.** The US share of revenue is 84%, up from 75% a year earlier. Non-US commercial revenue grew only about 21%.

**Contracts are only so strong.** Many contracts let customers terminate for convenience. Noncancelable contracted revenue not yet recognized was $4.9 billion at the end of September 2026, about two quarters of revenue at the July–September level.

**It relies on large customers.** The top 20 customers averaged $146 million over 12 months. No customer exceeds 10% of revenue, but one accounts for 27% of accounts receivable.

**Shareholders have little power over management.** As long as their holdings stay above a set threshold, the three founders have special shares whose votes adjust to bring their combined voting power to 49.999999%. The company itself says the founders effectively control matters put to shareholders.

**Reputation and ethics.** The software is used in defense, intelligence and public safety. Criticism of those uses could affect hiring and commercial sales.

## How it differs from competitors

The first competitor Palantir names is not another software company but the customer's own internal development. The table lists the rivals named in its annual report as options a customer could choose. The "What the customer takes on" column is my own reading.

| Option | What the customer gets | What the customer takes on |
| --- | --- | --- |
| Build it in-house | Freedom, no outside dependence | Hiring, the risk of never finishing, maintenance |
| A large software company | Links to products already in use, price | Joining up work that spans products |
| A systems integrator or government contractor | People and industry knowledge | Custom work for each project, and its later cost |
| Palantir | A base that covers operations, and a fast start | Price, dependence on one company |

In-house development matters more as a rival as AI writes more code. If building becomes cheaper, the reason to buy should move from screens and integration work to the parts that cannot be allowed to fail, such as permissions, audit and operations.

## My view

From here on, this is my opinion rather than fact.

I see Palantir's current growth less as a product of AI demand itself than as the result of spending more than ten years on a layer that defines the customer's work, before AI arrived. AIP came out only in 2023, but the base it sits on was already inside its customers.

Applied to a startup, an investor could ask:

- Is the company building up something inside its customers that stays when the language model is swapped out?
- Does revenue per customer grow without extra selling?
- Can the price reflect costs that rise with use?

If this view is wrong, these numbers should move first.

| Number to watch | Now | Worrying sign |
| --- | --- | --- |
| Gross margin | 83% | Falls below 80% and keeps falling |
| Net dollar retention | 165% | Falls while new customer growth stays weak |
| US commercial customers | 686, +5% from the previous quarter | Stops growing |
| Non-US commercial revenue | About +21% year over year | The gap with the US keeps widening |

Quarterly growth in the number of US commercial customers has eased over the last four quarters: 8%, 8%, 6% and 5%. Whether customer numbers alone can carry growth once revenue per customer levels off is still unknown.

## What I take from it for my own product

I make [Atlas](https://github.com/hina-kura49/atlas), a case management tool for hardware security assessments. The scale could not be more different, but I can use four things from Palantir.

- **Decide who the real competitor is.** Palantir's first competitor is in-house development. For Atlas it is spreadsheets and notes. Before comparing feature lists with specialist tools, it has to feel easier than a spreadsheet on day one.
- **Show it on their data, within days.** This is the idea behind bootcamps. Atlas has sample data but no way to import a list of findings you already have. That is what I should build first.
- **Treat the definitions of objects and relationships as an asset.** Atlas links engagements, devices, findings and tasks from the start, and you can add fields and types. The more of a team's way of working builds up there, the harder it is to replace.
- **Decide who bears the cost of AI.** At Palantir, most of the increase in cost of revenue was third-party cloud hosting. Atlas never calls an AI service; users connect their own. It carries no AI cost, and it cannot earn from AI use either.

I also [broke down Atlas itself in the same format](/en/articles/atlas-deep-dive/).

## Sources

Checked on January 2, 2027. Percentages and revenue per customer are calculated from the figures in these documents.

- [Quarterly report for July–September 2026 (Form 10-Q)](https://investors.palantir.com/files/2026%20Q3%20PLTR%2010-Q.pdf): revenue by segment and region, costs, tax, contracted revenue, receivables
- [Annual report for 2025 (Form 10-K)](https://investors.palantir.com/files/2025%20FY%20PLTR%2010-K.pdf): business and products, employees, competition, voting rights
- [Q3 2026 business update](https://investors.palantir.com/files/Palantir%20-%20Q3%202026%20Business%20Update.pdf): quarterly US commercial revenue, customer counts, net dollar retention, cash
- [SEC company data (XBRL)](https://data.sec.gov/api/xbrl/companyfacts/CIK0001321655.json): revenue, expenses and income since 2018
- [Palantir, Dell Among New S&P 500 Members (Bloomberg)](https://www.bloomberg.com/news/articles/2024-09-06/palantir-dell-among-new-s-p-500-names-as-index-rebalances): joining the S&P 500
