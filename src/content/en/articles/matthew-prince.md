---
title: "Matthew Prince Deep Dive: He Didn't Want the Power, Then Made It a Default"
summary: "In 2017 Cloudflare's co-founder threw a site off his network on a whim and wrote that nobody should be able to do that. Eight years later he was pushing a setting that stops AI crawlers. Is that a contradiction, or a different kind of power? I look at it alongside the company's numbers."
---

In August 2017 Matthew Prince kicked a neo-Nazi site off Cloudflare. In an email to staff that day he said he had woken up in a bad mood and decided to do it. Then he wrote: "No one should have that power."

Eight years later, in July 2025, the same man announced that Cloudflare would block AI companies from collecting what people write online, by default.

Cloudflare stands in front of websites, blocking attacks and making pages load faster. According to the survey firm W3Techs, about 30% of the world's websites used it as of January 2027. Change one setting at that front door and you change the rules for much of the internet. Why did he decide to use a power he said he didn't want?

> **The short version**
>
> - He dislikes the power to cut people off for what they say. He is happy to use the power that lets site owners choose.
> - Since 2025 he has been the one applying pressure to AI companies, and has helped win concessions from Google.
> - The company grows about 30% a year and still loses money under standard accounting. In May 2026 it cut about 20% of its staff.

## Cut, don't cut, cut again

| Date | Who | What he did | How he explained it |
| --- | --- | --- | --- |
| August 16, 2017 | The Daily Stormer, a neo-Nazi site | Cut off | Told staff it was an arbitrary decision of his own |
| 2019 | 8chan, a message board | Cut off | Found the content reprehensible |
| August 31, 2022 | Everyone | Said it would not cut | Turning off security services is not a power it should hold |
| September 3, 2022 | Kiwi Farms, a forum | Blocked | An immediate threat to human life |

The 2022 policy describes what happened after the first two. Authoritarian governments began asking Cloudflare to drop human rights groups as well, often quoting Cloudflare's own explanation back to it.

So it decided to act like a phone company, which doesn't cut your line because you say awful things. Three days after publishing that, it cut someone off again.

You can call that a broken promise, and you'd be right. He himself called it a dangerous decision he wasn't comfortable with. But each time he changes his mind, he publishes his reasons and his doubts under his own name. That record is why any of us can check.

## The lawyer who wasn't, and the free plan

Born in Utah in 1974, he majored in English literature and went on to law school at the University of Chicago. The dot-com crash came the year he graduated. The securities law job he wanted disappeared, so he joined an insurance startup instead and lost its investors' money. After that, he says, he got by as a bartender and a test-prep teacher.

| Year | What happened |
| --- | --- |
| 2004 | Starts Project Honey Pot with Lee Holloway to track where spam comes from |
| 2009 | Teams up with Michelle Zatlyn at Harvard Business School and wins its business plan contest |
| 2010 | Launches Cloudflare |
| 2017 | Cuts off the Daily Stormer |
| 2025 | Announces AI crawlers will be blocked by default. A major outage in November |
| 2026 | Cuts more than 1,100 jobs |

It was Zatlyn's question that led to Cloudflare. Why would anyone bother signing up for a service that only tracks the bad guys? Prince answered that what they really wanted was for someone to stop them, and it went from there.

Small sites got it free from the start. To collect data on attacks, Cloudflare needed a lot of sites using it. He also knew that customers paying $20 a month would never make a big company, and says the plan was to start free and work up to large enterprises.

That worked. And the number of front doors it gave away is now what he bargains with when he faces AI companies.

## Pay or stay out

The old deal with search engines was that they copied your writing and sent you readers in return. AI answers the question on the spot, so the readers never arrive. By Prince's account, getting the same number of readers from Google is almost 10 times harder than it was a decade ago.

When publishers first came to him about it, he thought they were just complaining about new technology. Then he looked at Cloudflare's own data and changed his mind.

After the July 2025 announcement it went like this.

1. AI crawlers are blocked by default unless they pay.
2. In July 2026 Cloudflare warns that from September 15 it will also stop companies that use one crawler for both search and AI training, on pages with ads. That means Google, Microsoft and Apple.
3. All three offer a way to refuse training alone, or promise one by a set date. Cloudflare lets them through for search.

You could say he blinked. You could also say he got the concession first. Disappearing from Google is a serious blow for any website. If Cloudflare had gone through with it, I think the anger would have landed on Cloudflare.

## Hits and misses

| His call | What happened |
| --- | --- |
| Spread for free, then sell to big companies | $2.17 billion in revenue in 2025 |
| Google will offer a way out of AI summaries within 12 months (September 2025) | Released worldwide on August 31, 2026, with a UK regulator's order behind it |
| Automated traffic passes human traffic in late 2027 | It happened in May 2026, by Cloudflare's count |
| A policy of not cutting off security services (2022) | An exception within three days |
| A network that stays up | Worldwide outages on November 18 and December 5, 2025, by its own mistakes |

The Google one was a bet he offered during an interview. It came true four days before the deadline. But he had expected Google to do it voluntarily, and there he was wrong. The UK's competition regulator had already made it an obligation.

The November outage came from a settings file used to spot bots, which doubled in size. The software reading it had a size limit, and once the file passed it, the software failed. It took about three hours for most traffic to come back. Prince published an explanation of the cause the same day.

## Cloudflare now

```chart
title: Cloudflare revenue
column: 2
rows: 1-4
type: columns
```

| Period | Revenue | Growth | Gross margin | Operating margin |
| --- | ---: | ---: | ---: | ---: |
| 2022 | $0.98 billion | +49% | 76.1% | −20.6% |
| 2023 | $1.30 billion | +33% | 76.3% | −14.3% |
| 2024 | $1.67 billion | +29% | 77.3% | −9.3% |
| 2025 | $2.17 billion | +30% | 74.5% | −9.6% |
| July–September 2026 | $0.78 billion | +39% | 71.2% | −8.7% |

**Strengths.** Growth is speeding up again. The company called July–September 2026 its fastest in nearly four years. It is also where many AI-built apps get hosted, with more than 7 million developers. It can carry free customers because they run on capacity that would otherwise sit idle.

Despite the losses, it generates cash. That is because much of the cost, such as stock given to employees, isn't paid in cash. After paying for equipment, it had $82.1 million left over in July–September.

**Risks.** Gross margin fell about 6 points between 2024 and July–September 2026 (my calculation). It looks to me as if the business is shifting toward things that need more equipment and bandwidth with every sale.

The founders' grip hasn't loosened. Their shares carry 10 votes each, and at the end of 2024 they held about 52.8% of the votes. If the founders agree, they win even when every other shareholder objects.

## What people criticize

**He wants to be the gatekeeper.** The Register said as early as 2025 that this was a bid to become the internet's gatekeeper. Cloudflare wrote the standard that decides whether Google and others get through, and Cloudflare sells the tools that block bots. The referee is also running the concession stand.

**Cutting jobs on a record day.** On May 7, 2026 the company told staff it was cutting more than 1,100 people, about 20% of them, the same day it reported record revenue. It said the reason was how AI had changed the work, not saving money. The stock fell 24% by the next day. Restructuring and related charges came to $161.7 million for January–September 2026.

People who left got the equivalent of their base pay through the end of 2026. He had personally sent every job offer, he wrote, so this news had to come from the founders too. I think that was a decent way to do it. It still leaves a question: did nobody notice until a fifth of the company was no longer needed?

**Too much rides on it.** One company's bad settings file took down the websites of companies that had nothing to do with it. People gather there because it's useful, and it becomes dangerous because they gathered. Cloudflare can't solve that alone.

## How I see it

From here on, this is my opinion.

In a 2025 interview, he was asked about exactly this contradiction. Do you want power or not? What makes him nervous, he answered, is deciding whether content is good or bad. Cloudflare is not an editor, he said.

I mostly accept that line. Cutting off a forum means deciding in place of its owner. Blocking AI crawlers means the owner gets to say no. Before this, the crawlers simply took what they wanted, and owners had almost no way to refuse.

But **a default is not neutral.** Most people never change their settings. Cloudflare can say it only offers a choice, yet it decides which way the switch points on day one. That moves far more websites than dropping one forum ever did.

In 2017 Prince wrote that what matters is rules people can know in advance, applied in public and not on a whim. I think his own standard is the fairest way to judge Cloudflare today. I'd watch two things.

- Do people outside Cloudflare get a say in the standard that decides which AI companies get through?
- If gross margin keeps falling, can it go on treating free customers the same way?

For anyone who builds tools, this gets closer to home. On a settings screen, which box do you tick in advance? It looks like a small detail. It is probably where a maker's opinion reaches the most people.

## Sources

Checked on January 3, 2027.

- His own writing (Cloudflare): [why it cut off the Daily Stormer, 2017](https://blog.cloudflare.com/why-we-terminated-daily-stormer/), [abuse policy, August 2022](https://blog.cloudflare.com/cloudflares-abuse-policies-and-approach/), [blocking Kiwi Farms, September 2022](https://blog.cloudflare.com/kiwifarms-blocked/), [the AI crawler announcement, July 2025](https://blog.cloudflare.com/content-independence-day-no-ai-crawl-without-compensation/), [the November 2025 outage](https://blog.cloudflare.com/18-november-2025-outage/), [the job cuts, May 2026](https://blog.cloudflare.com/building-for-the-future/) and [the founders' letter, September 2026](https://blog.cloudflare.com/cloudflares-2026-annual-founders-letter/)
- [The 2017 email to staff (Gizmodo)](https://gizmodo.com/cloudflare-ceo-on-terminating-service-to-neo-nazi-site-1797915295): source of the quote
- [Interview with Matthew Prince (Stratechery, September 2025)](https://stratechery.com/2025/an-interview-with-cloudflare-founder-and-ceo-matthew-prince-about-internet-history-and-pay-per-crawl/): his career, why it's free, the Google bet and his answer about power
- AI crawlers: [July 2026 announcement](https://www.cloudflare.com/press/press-releases/2026/cloudflare-allows-the-agentic-internet-to-flourish-with-a-simple-philosophy-your-content-your-rules/), [September 2026 announcement](https://blog.cloudflare.com/accountable-mixed-use-ai-crawlers/), [explainer on the September change (Semrush)](https://semrush.com/blog/cloudfare-blocks-ai-training) and [the gatekeeper criticism (The Register, 2025)](https://www.theregister.com/2025/07/01/cloudflare_creates_ai_crawler_toll/)
- Google's response: [Google's announcement](https://blog.google/products-and-platforms/products/search/new-controls-website-owners/) and [the UK regulator's order (Engadget)](https://www.engadget.com/2186257/google-will-allow-websites-to-exclude-themselves-from-ai-search-results/)
- Cloudflare's results: [July–September 2026 (press release on Finviz)](https://finviz.com/news/417855/cloudflare-announces-third-quarter-2026-financial-results), [2025](https://cloudflare.net/files/doc_financials/2025/q4/Q4-25-Exhibit-99-1_FINAL.pdf), [2024](https://www.cloudflare.com/press/press-releases/2025/cloudflare-announces-fourth-quarter-and-fiscal-year-2024-financial-results/), [2023](https://www.cloudflare.com/press/press-releases/2024/cloudflare-announces-fourth-quarter-and-fiscal-year-2023-financial-results/) and [2022](https://www.cloudflare.com/press/press-releases/2023/cloudflare-announces-fourth-quarter-and-fiscal-year-2022-financial-results/)
- [2024 annual report (copy filed in the German Bundestag's lobby register)](https://www.lobbyregister.bundestag.de/media/a5/70/782100/Cloudflare-Inc-Annual-Report-2025.pdf): voting power and how it can carry free customers
- Reports on the job cuts: [TechCrunch](https://techcrunch.com/2026/05/08/cloudflare-says-AI-made-1100-jobs-obsolete-even-as-revenue-hit-a-record-high/) and [The Next Web](https://thenextweb.com/news/cloudflare-layoffs-agentic-ai-earnings-stock)
- [Cloudflare's history](https://www.cloudflare.com/our-story/), [the work after the outages (Cloudflare)](https://blog.cloudflare.com/code-orange-fail-small-complete/), [Cloudflare usage (W3Techs)](https://w3techs.com/technologies/details/cn-cloudflare) and [Matthew Prince (Wikipedia)](https://en.wikipedia.org/wiki/Matthew_Prince)
