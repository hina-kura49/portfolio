---
title: "Liang Wenfeng Deep Dive: He Said Money Was Never the Problem, Then Raised 156.5 Billion Yuan"
summary: "Liang Wenfeng paid for DeepSeek with the profits of a quant fund and kept outside investors away. Then, in 2026, he raised 156.5 billion yuan in two rounds. I went through his interviews and the numbers to see what changed and what he still won't give up."
---

In July 2024, a Chinese news outlet asked Liang Wenfeng whether he planned to raise money. Not in the short term, he said, and then:

> Money has never been the problem for us

The problem, he explained, was that export controls kept him from buying advanced chips.

Two years later, DeepSeek reportedly raised 156.5 billion yuan across two rounds, in June and October 2026 (my sum of the two reported amounts). Money had become a problem after all.

> **The short version**
>
> - DeepSeek began with about 10,000 GPUs bought before there was a clear use for them, paid for by a quant fund.
> - "We don't need funding" and "keep it cheap" were two of his policies. Both changed in 2026.
> - What hasn't changed: he keeps control of the company, and he publishes the models.

Neither DeepSeek nor High-Flyer, the fund, is listed. Most of the revenue and funding figures here come from press reports citing people close to the company. They aren't accounts the company has confirmed.

## What were 10,000 GPUs for?

Liang's main business was a fund that let computers trade stocks. It had about 100 GPUs in 2015, 1,000 in 2019 and around 10,000 in 2021. The machine that held those 10,000, Fire-Flyer 2, cost 1 billion yuan.

You would assume it was there to win at trading. In a 2023 interview, he said a few cards would have been enough for investing alone. He wanted to find out how far AI could go. He compared it to buying a piano for the house: you can afford it, and there are people at home who want to play.

As of 2023, no more than five companies in China were reported to have over 10,000 GPUs.

He did look for outside money. But many of the venture investors he met wanted a product soon and a way to cash out. He wanted to put research first, so it didn't fit, and he started with his own firm's money.

## What he has done

He was born in Guangdong in 1985. His father, he says, was a primary school teacher. He studied electronic information engineering at Zhejiang University, and his master's thesis was on tracking objects with a low-cost camera.

He was already collecting market data with classmates as a student. After graduating he holed up in a cheap flat in Chengdu, trying AI in one field after another and failing. Finance was the one that worked.

| Year | Event |
| --- | --- |
| 2015 | Starts a fund with a university friend, later known as High-Flyer |
| 2016 | Trades real money on stocks picked by a deep learning model for the first time |
| 2021 | Assets briefly pass 100 billion yuan. Apologizes for poor results at year-end |
| 2023 | Starts DeepSeek |
| 2024 | Releases DeepSeek-V2, setting off a price war in China |
| 2025 | Releases R1 in January. US chip stocks plunge |
| 2026 | Takes outside money for the first time in June, raises prices in August, raises again in October |

On January 27, 2025, Nvidia lost $589 billion in market value. At the time, it was the most any company had lost in a day.

## Hits and misses

| Bet | Numbers | What happened |
| --- | --- | --- |
| Buy GPUs before the use is clear | About 10,000, 1 billion yuan | One of the few companies able to train a large model on its own |
| Hire for ability over experience | A young researcher's idea cut memory use to 5–13% of the usual design | Made V2 cheap, and the giants cut prices too |
| Let AI trade stocks | Over 100 billion yuan in 2021 | Its worst drawdown ever at year-end. Shrank to about 50 billion |
| Stocks, again | Averaged +56.55% in 2025 | In July 2026, all 9 disclosed products fell more than 20% in a month |
| Do without outside money | "No plans" in 2024 | 156.5 billion yuan in two rounds in 2026 |

He didn't set out to start the price war. V2 cost 1 yuan per million tokens (the chunks of text an AI reads and writes), which he says was cost plus a small margin. When the giants followed one after another, he was very surprised.

On the trading side, the same kind of failure shows up twice. At the end of 2021, High-Flyer told investors that the long-term value of its stocks was fine but its timing had been poor, and apologized. When the market's style shifted suddenly, its AI had taken on even more risk.

The fall in July 2026 also followed a sudden shift in style. Other large quant funds dropped sharply that month, so this wasn't High-Flyer's failure alone. Still, five years on, an AI trained on the past remains weak against moves the past didn't contain.

## How to read "built for $5.6 million"

One of the things that made DeepSeek famous was a number: $5.576 million. It appears in the V3 paper of December 2024 as the cost of training.

It's often retold as "they built an AI for $5.6 million." The paper claims much less.

- It counts only the GPU hours of the final, official training run.
- It assumes the GPUs were rented at $2 an hour. It isn't what they cost to buy.
- It leaves out earlier research and experiments.

The paper says plainly what it excludes. Nothing was hidden. Readers dropped the footnote.

## Two companies: DeepSeek and High-Flyer

### DeepSeek

It builds AI models and publishes them. The V4 weights (the numbers learned in training) come under the MIT license, which allows commercial use. Almost all revenue comes from developers paying to call the models. The chat app is free, with no ads.

| Item | Reported figure | As of |
| --- | --- | --- |
| Revenue | About 475 million yuan, roughly 10 times all of 2025 | January–July 2026 |
| Gross margin | 44.6% overall, 82.9% for the API business | January–July 2026 |
| Annualized revenue | Over $1 billion, from under $500 million a few months earlier | September 2026 |
| First round | About 51 billion yuan, some 20 billion of it from Liang | June 2026 |
| Second round | 105.5 billion yuan, valuing the company at 615.5 billion | October 2026 |
| Liang's stake | Down from 81.65% to 67.4% | June to November 2026 |

Annualized revenue takes the recent pace and stretches it over a year. It doesn't mean DeepSeek earned $1 billion in a year. I found no figures for operating or net profit, even in press reports.

**Strengths.** Customers stayed when prices went up. In August 2026, V4-Pro output went from $0.87 per million tokens to $1.98 off-peak and $3.96 at peak. Liang reportedly told investors that customers hadn't left.

**Risks.** First, it is short of computers. Demand outrunning capacity was reported as a reason for the price rise, and Nvidia's most advanced chips are under US export controls.

The other risk is the flip side of openness. Other companies can run the published models and sell access to them. If you live on usage fees, you end up competing on price with your own release.

### High-Flyer

It averaged +56.55% in 2025, second among Chinese quant funds managing 10 billion yuan or more. In early 2026 it managed over 70 billion yuan.

Then, in July alone, all 9 of its disclosed products fell by more than 20%. At the end of July just one was up for the year, by 0.04%. I couldn't find reliable figures for August onward. The firm doesn't publish revenue or profit.

According to reports from August 2026, Liang indirectly holds 76.2% of High-Flyer and directly holds 85% of its sister firm, Jiuzhang. For nearly three years, the fund's earnings supported DeepSeek.

## How he thinks

**Don't over-trust experience.** As he explains it, experienced people tell you right away how a thing should be done. People without it keep working the question until they find an answer that fits the situation at hand. Even High-Flyer's two main salespeople came from outside the industry.

Researchers at DeepSeek can use GPUs without asking for approval. Once an idea looks promising, the company steps in and puts people and machines behind it. The design that cut memory use began as one young researcher's interest. A dedicated team then spent months making it work.

**Publishing doesn't mean losing.** Staying closed only protects you for a while. The real defense is a team that can keep making new things. So the papers and the models go out. In 2024 he said the company would not go closed.

**Set the price from the cost.** Don't sell at a loss, and don't take huge profits. That was his principle in 2024. I can't tell whether the 2026 increase breaks it, because the costs aren't public.

In July 2026, a text said to be a record of his meeting with investors spread online, and the fundraising was paused. The company hasn't confirmed that it is genuine, so I haven't used its contents as evidence.

## What people criticize

**Did it learn from other companies' AI?** In February 2026, OpenAI told a US House committee in writing that DeepSeek had collected answers from US models to train its own. It also said accounts linked to DeepSeek employees had developed ways around its access limits. This is a competitor's claim. No court has established it.

**Security.** In September 2025 CAISI, a US government body, reported that agents (AI set up to carry out tasks) built on DeepSeek's models were on average 12 times more likely than leading US models to follow malicious instructions. It also found they repeated inaccurate Chinese Communist Party narratives four times as often as US models. Keep in mind who is speaking: this is the US government assessing a rival country's product.

**Personal data.** In January 2025, Italy's regulator found DeepSeek's answers about user data insufficient and ordered it to stop processing Italian users' data. The company replied that it doesn't operate in Italy and that European law doesn't apply to it.

**Opacity.** Liang rarely appears in public. That was fine while he was spending his own money. Whether it's still fine after taking more than 100 billion yuan from many others is another matter.

## How I see it

From here on, this is my opinion.

I don't think "money has never been the problem" was a bluff. In 2024 he hit the wall of chips he couldn't buy before he hit any wall of money. For research alone, that held. Once people all over the world use your model, you need machines to answer them. DeepSeek turned into a company whose costs rise with every user, and the policy changed with it. That's my reading.

What stands out is how he changed it. About 20 billion of the 51 billion yuan in the first round was his own. Most outside investors reportedly came in through a partnership he manages, and can't sell for five years. He took the money and kept the right not to be rushed. In 2023, talks with investors failed because they wanted to cash out early. Three years later, it looks as if he got them to accept his terms.

Not everyone can copy this. He could say no because another company was earning. If you're starting something, I'd split it into three questions.

- Do you have a business that can feed the research? If not, you have less freedom to turn investors away.
- Can that business feed it in a bad year too? High-Flyer can move 20% in a month.
- When the policy has to change, have you already decided what you will never hand over?

What I want to see next is profit. In the fall of 2026, DeepSeek was reported to be preparing a listing in Shanghai. As of January 2027, no date has been set. If the filing comes out, outsiders will be able to check for the first time whether the low prices come from the technology or from machines it already owned.

## Sources

Checked on January 3, 2027. The total for the two rounds is my sum of the reported amounts.

- [Interview with Liang, in English translation (ChinaTalk; original by Waves, July 2024)](https://www.chinatalk.media/p/deepseek-ceo-interview-with-chinas): funding, prices, openness and hiring. The quote is from here
- [Interview with Liang, in English translation (LessWrong; original by Waves, May 2023)](https://www.lesswrong.com/posts/kANyEjDDFWkhSKbcK/two-interviews-with-the-founder-of-deepseek): why he bought GPUs, and his talks with investors
- [Liang Wenfeng (Wikipedia)](https://en.wikipedia.org/wiki/Liang_Wenfeng): early life and thesis
- [The DeepSeek-V3 paper](https://arxiv.org/pdf/2412.19437): the training cost and what it leaves out
- [DeepSeek-V4-Pro download page (Hugging Face)](https://huggingface.co/deepseek-ai/DeepSeek-V4-Pro): the license
- Funding: [first round (TNW)](https://thenextweb.com/news/deepseek-closes-7bn-plus-round-with-an-unusual-structure), [first-round investors and High-Flyer's July (ifeng, in Chinese)](https://i.ifeng.com/c/8vLPzyHioWL), [the partnership and five-year lockup (Wikipedia, DeepSeek)](https://en.wikipedia.org/wiki/DeepSeek), [second round (ITHome, in Chinese)](https://ithome.com/1/020/121.htm), [Liang's stake (Sina Finance, in Chinese)](https://finance.sina.cn/2026-11-24/detail-inizvuza0027870.d.html) and [the pause (TNW)](https://thenextweb.com/news/deepseek-funding-pause-viral-posts-liang-wenfeng)
- Revenue and prices: [annualized revenue (TNW)](https://thenextweb.com/news/deepseek-revenue-run-rate-1bn), [gross margin (36Kr)](https://eu.36kr.com/en/p/3998096784562053) and [the price rise (InfoWorld)](https://www.infoworld.com/article/4209439/deepseek-raises-some-v4-prices-by-more-than-10x-as-ai-demand-strains-capacity.html). For January–July 2026 revenue, only 36Kr's English edition says 475 million "dollars." I used yuan, which matches the conversion in other reports
- High-Flyer: [2025 results (Jiemian, in Chinese)](https://m.jiemian.com/article/13883283.html), [product results for July 2026 (NetEase, in Chinese)](https://www.163.com/dy/article/L3L7DH680519875F.html), [the 2021 apology (China Securities Journal, in Chinese)](https://www.cs.com.cn/tzjj/jjdt/202112/t20211228_6231249.html) and [the cut in size (CLS, in Chinese)](https://www.cls.cn/detail/950607)
- [Nvidia's loss of market value (Tom's Hardware)](https://www.tomshardware.com/tech-industry/artificial-intelligence/nvidia-loses-usd589-billion-in-market-cap-broad-stock-plunge-triggered-by-deepseek-ai-release)
- Criticism: [OpenAI's claim (Reuters)](https://finance.yahoo.com/news/openai-accuses-deepseek-distilling-us-221629899.html), [the CAISI evaluation (NIST)](https://www.nist.gov/news-events/news/2025/09/caisi-evaluation-deepseek-ai-models-finds-shortcomings-and-risks) and [the Italian regulator's statement](https://www.garanteprivacy.it/home/docweb/-/docweb-display/docweb/10097450)
