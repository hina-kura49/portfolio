---
title: "Palantir Deep Dive: What Is Going On When Revenue Nearly Doubles in a Year?"
summary: "If you still think of Palantir as that mysterious government contractor, the current numbers are a surprise. Revenue grew 96% in a year. Who is paying, why are they paying more, and where is the danger? I take the company's own filings and start dividing."
---

Companies usually slow down as they get bigger. Palantir did the opposite. Its growth had dropped to 17% in 2023, and in July–September 2026 it hit 96%.

You could put that down to the AI boom and move on. But plenty of companies sell AI. I wanted to know why this one, so I took apart the numbers it files with the US Securities and Exchange Commission (SEC).

> **The short version**
>
> - US companies are driving the growth. And it is less about new customers than about existing ones paying almost twice as much.
> - Gross margin bothers me. It is higher than a year ago, but it has dropped two quarters running.
> - The US is 84% of revenue. You can't yet say it sells well around the world.

I won't talk about the share price. This isn't a piece about whether to buy or sell.

## So what does it actually do?

In one line: it makes software that joins up the data scattered around an organization, so the people doing the work can use it directly.

It started in 2003 with counterterrorism at US intelligence agencies. Connect records that sit in different places, and spot what looks wrong. It turned out that the same thing was useful in factories and hospitals too.

| Item | Detail |
| --- | --- |
| Founded | 2003 |
| Headquarters | Aventura, Florida, US (as listed in the September 2026 quarterly report) |
| Listing | Direct listing in 2020; in the S&P 500 since September 23, 2024 |
| CEO | Alexander Karp |
| Employees | 4,429 full-time (end of 2025) |
| Customers | 1,090 (organizations that generated revenue in the 12 months to September 2026) |

Take the customer count with a pinch of salt. In a large agency, each division with its own contract counts as a separate customer.

### Four products, one idea

| Product | Role |
| --- | --- |
| Gotham | For defense and intelligence: seeing what is happening in the field and planning missions |
| Foundry | The base for integrating data, analyzing it and building business apps. Every commercial customer uses it |
| AIP | Connects large language models to the customer's data and operations. Launched in 2023 |
| Apollo | Delivers and keeps updating software in the cloud, on customers' own servers and in disconnected environments |

That's a lot of names, but the one worth remembering is the Ontology. It is a layer that settles, in one shared form, what the real things in a business are (plants, parts, orders, patients), how they relate, and what you can do to them, such as "place an order" or "approve".

It sounds dull. Then AI came along, and it suddenly mattered a lot. Show a language model nothing but column names and it has no idea which one is stock, or what would place an order. If the things and the actions are already defined, all the model has to do is call them.

## Who is paying?

Customers pay a software subscription, with maintenance and support on top. Most contracts run one to five years, and the revenue is spread over the term.

And who are they?

| July–September 2026 | Revenue ($ million) | Share | Year over year |
| --- | ---: | ---: | ---: |
| US commercial | 984 | 43% | +148% |
| US government | 953 | 41% | +96% |
| Non-US commercial | 184 | 8% | +21% |
| Non-US government | 193 | 8% | +31% |
| Total | 2,313 | 100% | +96% |

The company doesn't publish the two non-US rows. I got them by subtracting the US figures from the totals, so treat them as rough.

If you had Palantir filed under "government", this is the moment to update that. This quarter, US commercial revenue passed US government revenue for the first time.

![US commercial revenue by quarter, rising every quarter from $214 million in October–December 2024 to $984 million in July–September 2026](/images/articles/palantir-us-commercial-en.svg)

### Going after the painful projects on purpose

The way it sells has changed as well. The annual report says it actively seeks out projects that are hard to install, easy to fail at and unattractive to everyone else. The logic is that nasty work has fewer competitors, and once you're in, you're hard to remove.

There was a catch. Pilots used to take months, and Palantir paid for them.

That is where the AIP bootcamp comes in. Using the customer's real data, they build something that works within days. Showing beats pitching. That is obvious once you say it; getting the product to the point where days are enough is the impressive part.

The numbers fit. Sales and marketing ate 61% of revenue in 2019. It was 24% in 2025 and 18% in the first nine months of 2026. Some of that is simply revenue growing so fast, so bootcamps don't get all the credit.

## Let's do some division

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

Yes, stock compensation in 2020 really was 116%, more than the revenue itself. It's not a typo. Costs tied to the listing all landed in that year.

Five years later, the operating margin had gone from −107% to 32%.

### More customers, or more from each one?

This is the part I most wanted to know. Take US commercial, where the growth is, and divide revenue by the number of customers.

| | To September 2025 | To September 2026 | Growth |
| --- | ---: | ---: | ---: |
| Revenue ($ million) | 1,172 | 2,850 | +143% |
| Customers | 530 | 686 | +29% |
| Revenue per customer ($ million) | 2.2 | 4.2 | +88% |

The number of customers grew by only three tenths. The big move is in revenue per customer, which went from $2.2 million to $4.2 million in a year.

The company's own net dollar retention says 165%. Take only the customers from a year ago, subtract everyone who left or cut back, and they still pay 1.65 times as much.

You see the same thing in where the extra money came from. Commercial revenue rose by $619 million in July–September, and $407 million of it came from organizations that were already customers at the end of 2025. For government, existing customers made up 94%.

So the engine is less about winning new customers than about spreading once inside.

### How far can you trust the profit?

The results deck says "adjusted operating margin 62%" in large type. That leaves out the cost of the stock given to employees. Stock is a real cost, so I use the figure that includes it. That is still 47%, which is plainly strong.

Net income needs more care. On $1.15 billion of pre-tax income for the quarter, tax was just $14 million, about 1%. It's hard to imagine that lasting, so operating income is the safer number to watch.

Money isn't a worry for now. It has $10.4 billion in cash, cash equivalents and US Treasuries, and no debt.

## Where it's strong

To me, the biggest strength is how annoying it would be to leave.

The more departments use it, the more "this is how our company works" piles up inside Palantir. Leaving isn't just a matter of moving the data. The definitions, the permissions and the screens all have to be rebuilt. That would explain why revenue per customer keeps going up.

It also stays out of the fight over AI models. AIP connects to commercial models and open ones. Whoever wins, somebody has to connect the model to the company's data and work.

And it runs where there is no internet. It was hardened in military settings, which makes it an easier sell in heavily regulated industries.

## Where it could go wrong

Gross margin is what bothered me most. In 2026 it went 87%, 85%, 83%. The same quarter a year earlier was 82%, so it's too early to say things are getting worse. Still, cost of revenue for July–September rose by $176 million, and $135 million of that was third-party cloud hosting.

The filing doesn't say what is in there. I suspect the cost of running AI is part of it. If costs rise every time people use the product more, today's margin won't hold.

Then there's the lean toward the US. It was 75% of revenue a year ago and is 84% now. Non-US commercial grew only about 21%. That would look fine on its own, but next to 148% in the US it's a wide gap.

The contracts are softer than they look, too. Many let the customer leave for convenience. Revenue still to come from contracts that can't be cancelled is $4.9 billion, or about two quarters at the current pace.

It also leans on big accounts. The top 20 customers pay an average of $146 million a year each. No single one is over 10% of revenue, but one of them accounts for 27% of the money still owed to Palantir.

Shareholders don't get much of a say, either. As long as their holdings stay above a set line, the three founders have stock that adjusts to keep their combined votes at 49.999999%. That many nines makes you look twice. The company itself says the founders effectively decide what shareholders vote on.

Last, there is what it's used for. Militaries and intelligence agencies use this software, and some people will always object to that. It could hurt hiring and commercial sales.

## Who is it up against?

The first competitor in the annual report isn't another software company. It's customers building their own.

| Option | What the customer gets | What the customer takes on |
| --- | --- | --- |
| Build it in-house | Freedom, no outside dependence | Hiring, the risk of never finishing, maintenance |
| A large software company | Links to products already in use, price | Joining up work that spans products |
| A systems integrator or government contractor | People and industry knowledge | Custom work for each project, and its later cost |
| Palantir | A base that covers operations, and a fast start | Price, dependence on one company |

The right-hand column is my own take, not something from the report.

I think the do-it-yourself rival is going to matter more. If AI writes the code, more companies will decide to build it themselves. For plain screens, that's already enough. What's left is the stuff that hurts when it fails: permissions, audit, operations. The question is whether people will pay for that.

## How I see it

From here on, it's all opinion.

Palantir looks like a company that hit it big with AI. I think it's winning on the ten-plus years of preparation before AI showed up. AIP came out in 2023, but the base it sits on was already inside the customers. Put the same AI on top without that base and you don't get the same result.

I'd ask the same things of a startup.

- Swap out the AI model. What is still left inside the customer?
- Does revenue per customer grow without anyone selling?
- When use pushes costs up, can the price follow?

If I'm wrong, it should show up here first.

| Number to watch | Now | Worrying sign |
| --- | --- | --- |
| Gross margin | 83% | Falls below 80% and keeps falling |
| Net dollar retention | 165% | Falls while new customer growth stays weak |
| US commercial customers | 686, +5% from the previous quarter | Stops growing |
| Non-US commercial revenue | About +21% year over year | The gap with the US keeps widening |

The customer count is the one I'd watch. Quarter-on-quarter growth has gone 8%, 8%, 6%, 5%, shrinking a little each time. When revenue per customer stops climbing, can new customers carry it alone? I don't know yet.

## What this means for my own product

I make [Atlas](https://github.com/hina-kura49/atlas), a case management tool for hardware security assessments. Putting it next to Palantir is a stretch, but a few things carry over.

First, the real competitor. If Palantir's is the customer's own code, mine is spreadsheets and notes. Comparing feature counts with specialist tools misses the point. If it doesn't feel easier than a spreadsheet on day one, I've lost.

Next, bootcamps. Showing something that works on the customer's own data is powerful, and Atlas can't import the findings you already have. All you can do is play with sample data. That has to come first.

Atlas has a little of the Ontology idea in it. Engagements, devices, findings and tasks are linked from the start, and you can add fields and types. The more of a team's way of working settles in there, the harder it should be to leave.

On AI costs I went the other way. Atlas never calls an AI; you connect your own. So my costs don't grow, and I don't earn anything from the AI part either. I don't know yet which choice is right.

I [took Atlas apart the same way](/en/articles/atlas-deep-dive/). That one is about a product with no revenue yet.

## Sources

Checked on January 2, 2027. Percentages and revenue per customer are calculated from the figures in these documents.

- [Quarterly report for July–September 2026 (Form 10-Q)](https://investors.palantir.com/files/2026%20Q3%20PLTR%2010-Q.pdf): revenue by segment and region, costs, tax, contracted revenue, receivables
- [Annual report for 2025 (Form 10-K)](https://investors.palantir.com/files/2025%20FY%20PLTR%2010-K.pdf): business and products, employees, competition, voting rights
- [Q3 2026 business update](https://investors.palantir.com/files/Palantir%20-%20Q3%202026%20Business%20Update.pdf): quarterly US commercial revenue, customer counts, net dollar retention, cash
- [SEC company data (XBRL)](https://data.sec.gov/api/xbrl/companyfacts/CIK0001321655.json): revenue, expenses and income since 2018
- [Palantir, Dell Among New S&P 500 Members (Bloomberg)](https://www.bloomberg.com/news/articles/2024-09-06/palantir-dell-among-new-s-p-500-names-as-index-rebalances): joining the S&P 500
