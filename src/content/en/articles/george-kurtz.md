---
title: "George Kurtz, dissected: he turned an outage apology into his main contract"
summary: "In July 2024 a CrowdStrike update took down about 8.5 million Windows machines. Hardly any customers left, and two years later the company was adding new contracts at nearly three times the pace. I look at what CEO George Kurtz did, using results and court rulings."
---

On July 19, 2024, an update file from CrowdStrike crashed Windows computers around the world. Microsoft put the number at 8.5 million. Airports and hospitals were hit.

A product meant to protect customers had knocked them offline. That could have sunk the company. Instead, its customer retention rate held at 97%. Two years later, in August to October 2026, CrowdStrike added about 2.7 times as much in new contracts as it had in the same months right after the outage.

> **The short version**
>
> - He paid for the apology in product more than in cash. That helped spread the company's bundled contract.
> - CrowdStrike has been winning the shareholder and passenger cases. Delta's lawsuit was still open as of December 2026.
> - In November 2026 he agreed to buy Zscaler for $43.9 billion. He had always bought small companies, so this is a bet on a different scale.

## Why 97% stayed

After the outage, CrowdStrike offered customers a one-time package. They could choose more products, more time, or both.

The vehicle was a contract called Falcon Flex. Customers commit to an amount up front, get a discount, and decide later which products to use it on. They don't have to sign a new deal for each one.

In a 2025 interview Kurtz said "we accelerated the adoption of Falcon Flex because of the incident."

Here is how the numbers moved. ARR is the revenue you'd get if current contracts ran for a year.

```chart
title: Annual recurring revenue CrowdStrike added in each quarter
column: 2
type: columns
```

| Period | ARR added in those three months |
| --- | ---: |
| May–Jul 2024 (outage near the end) | $218M |
| Aug–Oct 2024 | $153M |
| Aug–Oct 2025 | $265M |
| May–Jul 2026 | $333M |
| Aug–Oct 2026 | $419M |

There was a real dip right after the outage. Within a year the company had made it up, and within two it was well ahead. Flex passed $2.29 billion of ARR at the end of July 2026, around 40% of the total by my calculation.

Customers tried the products they'd been given, then paid to keep them the next year. The apology seems to have doubled as a free trial. CrowdStrike says some customers use up their first commitment and come back for more.

Flex doesn't explain everything. The company also credits demand for products that secure AI for its growth in 2026. And switching is hard: security software installed on tens of thousands of computers isn't something you swap out casually. The 97% figure can't tell you who stayed because they were happy and who stayed because they were stuck.

## From accountant to penetration tester

| Year | What happened |
| --- | --- |
| 1993 | Having joined Price Waterhouse as an accountant, moves to its new security group |
| 1999 | Co-writes *Hacking Exposed*, a book on how attackers work. Starts Foundstone the same year |
| 2004 | Sells Foundstone to McAfee for $86 million and goes with it |
| 2009 | Becomes McAfee's CTO |
| 2010 | A McAfee update takes down Windows XP machines |
| 2011 | Leaves McAfee and starts CrowdStrike, announced the following February |
| 2019 | Takes CrowdStrike public |
| 2024 | The July outage |
| 2026 | Announces the Zscaler acquisition in November |

He started out teaching defenders how attackers operate.

CrowdStrike also came out of his time visiting customers for McAfee. Traditional antivirus looks for files already known to be bad. Kurtz decided customers needed something that watched how human intruders behave. So CrowdStrike put a light piece of software on each machine and did the thinking in the cloud, where a lesson from an attack on one customer could help protect the others.

Early on, big banks asked for a version they could run in-house. Kurtz says he turned them down and waited until they were ready for the cloud.

## Two bad updates, and what caused them

In the 2010 McAfee incident, the software mistook a legitimate Windows file for a virus. Kurtz was CTO at the time. After the 2024 outage, several news outlets pointed out the parallel. I haven't found any investigation that blamed his personal decisions for either one.

CrowdStrike explained the 2024 cause in its own report. The update was built around 21 input values. The software receiving it supplied only 20. It tried to read a 21st value that wasn't there, and took Windows down with it.

Testing missed the mismatch because the tests had used an "anything goes" condition for the 21st value. CrowdStrike says it now checks the number of values, tests more conditions, and will release updates in stages.

Kurtz published an apology the same day. He did not give the testimony a House committee had asked him for. Adam Meyers, a senior vice president, appeared at the September hearing and apologized. The committee chairman criticized Kurtz for not coming.

## Who sued, over what, and what happened

This is what I could confirm as of December 11, 2026.

| Who sued | What they claim | Outcome |
| --- | --- | --- |
| Shareholders | The company misled investors about how safe its updates were | Dismissed in January 2026; the judgment is final |
| Air passengers | Its negligence caused their delays and cancellations | Dismissed in June 2025 and upheld on appeal. They have asked the Supreme Court to hear the case |
| Delta Air Lines | It shipped an untested update, costing about $500 million | Ongoing. In discovery, with no trial date |

In the shareholder case, the judge said two of the 15 statements at issue could plausibly have been misleading. He dismissed it because the plaintiffs hadn't shown intent to deceive. That isn't a finding that every statement was accurate.

In Delta's case, a Georgia judge ruled in May 2025 that claims including gross negligence could go forward. Some of the fraud claims were cut. The ruling lets the case continue. It doesn't say CrowdStrike is liable.

CrowdStrike's lawyer argues that the contract caps damages, so the worst case is in the single-digit millions. That is a long way from $500 million. The company also says Delta's own decisions made its recovery slower than other airlines', and it has countersued.

There is a separate inquiry. In June 2025 CrowdStrike disclosed that the US Justice Department and the SEC had asked for information about how it counts revenue and ARR, and about the outage. Bloomberg reported that investigators were looking at a $32 million deal with a reseller, meant for the Internal Revenue Service. According to press reports, the IRS never bought the products. The company says it stands by its accounting. As of January 2027, I couldn't find how the inquiry ended.

## CrowdStrike by the numbers

The company watches customers' computers, cloud systems and employee accounts, and stops intruders when it finds them. More than 90% of revenue is subscriptions.

| Period | Revenue | Growth | Operating margin | Free cash flow margin |
| --- | ---: | ---: | ---: | ---: |
| Year to Jan 2025 | $3.95B | +29% | −2.9% | 27% |
| Year to Jan 2026 | $4.81B | +22% | −6.1% | 26% |
| Aug–Oct 2026 | $1.58B | +28% | about 0% | 30% |

I calculated both margins. Free cash flow is cash from operations minus spending on equipment and the like.

The operating profit CrowdStrike likes to quote for August to October 2026 is $405.5 million. Under standard accounting it was a loss of $0.8 million. Most of the gap is stock-based pay and the taxes on it: $371.8 million, or about 23% of revenue by my calculation. No cash goes out, but shareholders bear the cost as the share count grows.

**The strength is that customers can add products without installing anything new.** One piece of software goes on, and features can be switched on later. Flex made the paperwork just as easy.

**The danger comes from the same place.** The more you consolidate on one vendor, the worse it is when that vendor goes down. The Delta case and the government inquiry are also unresolved.

Then there's Zscaler, which checks network traffic so employees can safely reach company systems from anywhere. CrowdStrike is paying entirely in stock, and Zscaler's shareholders will own about 15.9% of the combined company. Closing is expected between August 2027 and January 2028, and needs approval from Zscaler's shareholders and from regulators.

Forrester called it the largest cybersecurity acquisition ever and noted that CrowdStrike has never integrated anything this big. Its previous three deals added up to about $1.2 billion.

## How he thinks

**Old companies lose because they can't move.** On the day CrowdStrike went public, Kurtz said established rivals couldn't hit their numbers and shift to the cloud at the same time. That's his case for having been cloud-only from the start.

**Make buying easy.** He says Flex borrowed from the volume discount program at Amazon's cloud business. Good technology won't spread if it's a pain to purchase. He has also said Flex will eventually be the only kind of license the company offers.

**Don't grow by headcount.** In May 2025 CrowdStrike cut about 500 jobs, 5% of its staff. Kurtz told employees that AI lets the company hire more slowly. Analysts at Gartner and elsewhere questioned how much AI really had to do with it.

## How I see it

From here on, this is my opinion.

The clever part of the response was how he paid for the apology. A refund is money out the door, and that's the end of it. Paying in product costs the company less, and customers end up trying features they'd never used. It isn't a bad deal for them either, if they come out better protected. He put the loss and the gain into the same contract.

Few companies could copy it. You need a product that's hard to leave and a shelf of others the customer hasn't bought yet. If you only have one product and it fails, you've got nothing to give away.

I worry about reading too much trust into that 97%. Customers staying isn't the same as customers forgiving. If something this big happened again, I doubt a package like that would work as well.

That makes the Zscaler deal a serious promise. Protection for a company's computers and for its network traffic will sit with one vendor. It's convenient, and it leaves fewer ways out when something breaks. Extra revenue won't be enough to show the deal worked. I'd give equal weight to whether CrowdStrike can now contain a bad update while it's still small.

For founders, the useful part is what you prepare before anything goes wrong. What could you give away as an apology? Would it lead to more business? A company that can answer both will find a bad day easier to survive.

## Sources

Checked on January 3, 2027. Multiples and figures marked as my calculation are worked out from published numbers. The SEC's site and CrowdStrike's investor site refused automated access, so I checked the results against republished releases and press coverage.

- [Results for the year to January 2026 (release republished by Seeking Alpha)](https://seekingalpha.com/pr/20422812)
- August–October 2026 results: [Deepak Gupta](https://guptadeepak.com/earnings/crowdstrike-q3-fy2027/), [Quiver Quantitative](https://www.quiverquant.com/news/CrowdStrike+Reports+%241.58+Billion+Revenue+and+Agreement+to+Acquire+Zscaler), [Quartr](https://quartr.com/events/crowdstrike-holdings-inc-crwd-q3-2027-acquisition_3ggGr7EG)
- ARR by quarter (24/7 Wall St.): [May–Jul 2024](https://247wallst.com/companies/crwd/earnings/2025/Q2), [Aug–Oct 2024](https://247wallst.com/companies/crwd/earnings/2025/Q3), [Aug–Oct 2025](https://247wallst.com/companies/crwd/earnings/2026/Q3), [May–Jul 2026](https://247wallst.com/companies/crwd/earnings/2027/Q2), [97% retention](https://247wallst.com/companies/crwd/earnings/2025/Q4)
- [Kurtz interview (CRN Asia, 2025)](https://www.crnasia.com/news-network/2025/crowdstrike-ceo-george-kurtz-on-aws): Flex and the outage, and why the company is cloud-only
- [The post-outage package explained (June 2025 earnings call, The Motley Fool)](https://www.fool.com/earnings/call-transcripts/2025/06/03/crowdstrike-crwd-q1-2026-earnings-transcript/)
- Career: [George Kurtz (Wikipedia)](https://en.wikipedia.org/wiki/George_Kurtz), [company profile](https://www.crowdstrike.com/en-us/about-us/executive-team/george-kurtz/), [IPO-day interview (TechCrunch, 2019)](https://techcrunch.com/?p=1841901), [the thinking behind CrowdStrike (Fortune, 2015)](https://fortune.com/2015/07/29/crowdstrike-cybersecurity-george-kurtz/amp/)
- The 2024 outage: [root cause report (CrowdStrike)](https://crowdstrike.com/wp-content/uploads/2024/08/Channel-File-291-Incident-Root-Cause-Analysis-08.06.2024.pdf), [the same-day apology](https://www.crowdstrike.com/en-us/blog/to-our-customers-and-partners/), [the hearing (The Spokesman-Review)](https://www.spokesman.com/stories/2024/sep/24/congress-grills-crowdstrike-about-multibillion-dol), [the parallel with 2010 (Anadolu)](https://aa.com.tr/en/economy/crowdstrikes-ceo-also-linked-with-similar-crisis-in-2010-via-mcafee/3284478)
- Lawsuits: [overall status (Settlement Insight, December 2026)](https://settlementinsight.com/crowdstrike-lawsuit), [shareholder case dismissed (ITPro)](https://www.itpro.com/business/crowdstrike-shareholder-lawsuit-dismissed-delta-lawsuit-ongoing), [Delta's case (The Register)](https://www.theregister.com/2025/05/21/judge_allows_deltas_lawsuit_against/), [Delta's claims (TechRadar)](https://www.techradar.com/pro/security/deltas-lawsuit-against-crowdstrike-to-go-ahead-after-okay-from-judge)
- Government inquiry: [requests for information (SiliconANGLE)](https://siliconangle.com/2025/06/04/crowdstrike-faces-federal-scrutiny-following-global-windows-outage/), [the $32 million deal (Bloomberg, via Accounting Today)](https://www.accountingtoday.com/articles/doj-sec-investigating-32m-crowdstrike-deal-with-carahsoft), [the company's reply (Entrepreneur)](https://www.entrepreneur.com/finance/us-regulators-target-crowdstrike-is-it-a-signal-or-noise/491612)
- Zscaler: [deal terms (Help Net Security)](https://helpnetsecurity.com/2026/11/23/crowdstrike-zscaler-43-9-billion-acquisition), [Forrester's analysis](https://www.forrester.com/blogs/crowdstrike-and-zscaler-the-pre-black-friday-43-billion-deal/)
- [The 500 job cuts (CyberScoop)](https://cyberscoop.com/crowdstrike-layoffs-5-percent-george-kurtz/)
