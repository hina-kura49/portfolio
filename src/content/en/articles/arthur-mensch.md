---
title: "Arthur Mensch, dissected: he gives away his strongest model and bills the big companies"
summary: "In 2023 Mistral AI's Arthur Mensch told investors the strongest models would stay out of public reach. Three years later the company does the opposite. I set the memo's promises beside what happened, and trace how the way he makes money changed."
---

In the spring of 2023, a company with no product showed investors a seven-page memo. The company was Mistral AI, and the round it raised came to €105 million.

The memo said Mistral would publish its AI models openly, with one exception: `keeping the strongest and most specialised models reserved for negotiated access`.

In October 2026 Mistral released the largest model it had ever built. Anyone can download it. The thing that was supposed to be the exception got given away. So where does the money come from?

> **The short version**
>
> - Mensch used to draw the line at what to hold back. Now he draws it at who should pay. Ordinary companies use the models free; businesses that rent them out, and organizations with more than $1 billion in annual revenue, need a deal.
> - By his own account, sales were running at more than $400 million a year in February 2026. Mistral is private, and I couldn't find audited revenue or profit.
> - The pitch is AI that doesn't depend on America. Microsoft, an American company, is putting billions of dollars into the infrastructure behind it.

## Grading the seven-page memo

The memo got out, so we can compare what it said with what happened.

| What the memo said (2023) | What happened | My grade |
| --- | --- | --- |
| Beat ChatGPT 3.5 and others by a wide margin by the end of 2023 | Mixtral, in December 2023, matched or beat it on most tests, according to Mistral | Half |
| Raise 200 million next, in July–September 2024 | €385 million in December 2023 | Earlier and bigger |
| Rent computing power | Large 4 (2026) was trained on 3,800 GPUs in Mistral's own data centers | Changed course |
| Strongest models only for those who negotiate | Large 4 was released | Changed course |
| Negotiate licenses for high-quality data | Partnered with Agence France-Presse and others, but press reports also allege unauthorized use | Disputed |
| Offer the best technology within four years | In a July 2026 article, Mensch said Mistral did not yet have the best language models | Due in 2027 |

GPUs are the chips used for AI computing. I counted the four years from when the memo was written.

The memo also promised 1% of funding to a non-profit foundation for open-source work. I couldn't confirm from public sources whether that happened.

## How the paywall moved

Mistral publishes the weights of many of its models, meaning the numbers that make them work. With the weights, customers can run a model on their own computers and modify it. What varies is the terms. Here are some of the main models.

| When | Model | Terms |
| --- | --- | --- |
| Sep 2023 | Mistral 7B | Released. Free to use as you like |
| Feb 2024 | Mistral Large | No download. Paid access or an individual contract |
| Jul 2024 | Large 2 | Released. Running it yourself commercially needs a contract |
| Dec 2025 | Large 3 | Released. Free to use as you like |
| Oct 2026 | Large 4 | Released. Renting it out as a service needs a separate license |
| Dec 2026 | Mistral 5 Flash (preview) | Released. Renting it out needs a separate agreement, and so does use by organizations with over $1 billion in annual revenue |

At first, Mistral gave away the weaker models and sold the stronger ones. In a 2024 talk Mensch described that as the strategy: strong open models, plus paid ones that were stronger still.

The 2026 terms don't sort by strength. A small company can build a business on a strong model as it is. The ones who pay are those who profit from renting it to others, and large organizations.

That means you should be careful about calling Mistral's newest models "open source." You can download them, but there are limits on what you can do. Mistral itself says "open-weight."

## From brain scans to saving compute

| Year | What happened |
| --- | --- |
| 2011 | Entry year at École Polytechnique, one of France's top engineering schools |
| 2015–2018 | PhD on methods for analyzing huge sets of brain images |
| 2020 | Joins DeepMind's Paris office late in the year |
| 2022 | Co-author of the "Chinchilla" paper |
| 2023 | Founds Mistral in April. First model in September |
| 2024 | Partners with Microsoft in February |
| 2025 | Raises €1.7 billion in a round led by ASML, which makes chipmaking equipment |
| 2026 | Raises €3 billion in September, led by Samsung |

Chinchilla asked how to get the best model out of a fixed amount of computing. It showed that the big models of the day hadn't been trained on enough data for their size. A model with 70 billion parameters, fed four times the data, beat one with 280 billion.

Cut the waste before you get bigger. You can see that idea in Mistral's first product. 7B is small, at around 7 billion parameters. By Mistral's own tests it beat the 13-billion-parameter Llama 2 on every benchmark. Mensch says the team started with zero GPUs and built it in about four months, using around 500.

His co-founders, Guillaume Lample and Timothée Lacroix, had built Llama at Meta.

## Mistral AI by the numbers

It sells three main things: paid access to models, work installing and adapting them on customers' own systems, and rented computing power. Its engineers go to customers and tailor the models to the job. The company says it has more than 125 large customers, including Airbus, ASML and HSBC.

Since Mistral is private, it matters who each number comes from.

| When | Figure | Source |
| --- | ---: | --- |
| Early 2025 | $20M annual run rate | Mensch, to the Financial Times |
| Feb 2026 | Over $400M annual run rate | Same |
| Mar 2026 | About $350M recurring revenue | Le Monde (checked through a secondary source) |
| Forecast for end of 2026 | $1B recurring revenue | The CFO, to Reuters, September 2026 |

A run rate takes sales from one period and stretches them over a year. It isn't what the company actually took in over twelve months. The growth is about 20-fold in a year, but the gap between $400 million and $350 million is unexplained. As of January 3, 2027, I couldn't find an announcement saying whether Mistral reached $1 billion.

I couldn't confirm margins either. Spending gives a hint. In May 2026 Mensch told France's National Assembly that Mistral would put about €1 billion into research and development that year. That's about the same size as its revenue target.

The company's valuation went from about €240 million in June 2023 (people close to the company, via TechCrunch) to more than €21 billion in September 2026 (the company). That's roughly 88 times, by my calculation.

**The strength is that customers can run it themselves.** Banks and governments have work where data can't leave the building. In June 2026 the US restricted foreign access to two advanced models from an American company. Reuters reported that technological independence had become an urgent issue for Europe. If you hold the weights, there's less risk of someone else switching you off.

**The danger is the cost of infrastructure.** Mistral plans to put €4 billion into data centers in France and Sweden. It announced $830 million of borrowing in March 2026 and €229 million in December. The French government is guaranteeing €114.5 million of the second loan. Computing hardware loses value quickly. If customers don't keep coming, the debt will still be there.

There's a performance gap too. Large 4's own release page says that on one outside index it ranks first among Western open-weight models but behind the leading Chinese ones. By Mistral's account, Mistral 5 Flash in December 2026 matched the latest from China's DeepSeek and others.

## How Mensch thinks

**AI is closer to a power plant.** He told the National Assembly that his business turns electricity into intelligence. That fits with Mistral's move from renting computers to owning them.

**Independence is bargaining power.** If you import all your digital services, he argues, you have no leverage over the United States. He also wants public buyers to favor European companies. That would be good for his own company as well.

**Regulate the use, not the model.** In a 2023 interview he compared AI models to programming languages. People can misuse a language, he argued, but nobody regulates the language itself.

## Criticism and open questions

**Microsoft.** In 2023 Mistral pushed for lighter rules on foundation models in the EU's AI Act, arguing that European companies would be put at a disadvantage. The following February, news broke of a €15 million investment by Microsoft. A director at the Open Markets Institute, an antitrust group, said it exposed Mistral's "European champion" argument as a farce. Green members of the European Parliament asked the Commission to look into possible conflicts of interest. Mensch replied that Mistral was an independent European company.

In July 2026 the two went further. Microsoft is putting billions of dollars into Mistral's European infrastructure and will use some of the capacity for its own customers. It isn't taking new equity.

**Training data.** The French investigative site Mediapart reported that Large 3 was trained on copyrighted books and lyrics without permission. It said it got the chatbot to reproduce up to 58% of *The Little Prince*. Mistral said popular works are copied many times over on the internet. I found no ruling by a court or regulator that the company broke the law.

In March 2026 Mensch proposed a levy on the revenue of companies offering AI models in Europe, with the money going to culture. In return, they would be shielded from liability for training on material available online. It pays creators and protects his own company in the same move.

## How I see it

From here on, this is my opinion.

I think Mensch's skill was in not choosing between open and commercial. Hide the strong model, and customers have to talk contracts before they can try it. Make everything free, and companies with huge data centers rent it out cheaply while the people who built it get nothing. The 2026 terms leave the door open to engineers and send the bill to the big players.

But I also think that line moves too easily. Large 3 was free to use. A year later, big companies need a contract for Flash. Customers can't tell what the terms will be on the next one. For a company that sells freedom from lock-in, that's a real weakness.

I don't see taking Microsoft's money as a betrayal in itself. If the hardware is in Europe and the weights are in customers' hands, dependence really does go down. The test is whether Mistral has enough other customers to pay off that hardware if Microsoft stops using it.

My advice to founders: before you write a price list, write down who you want to use the product free and who you want to pay. Mistral began by dividing its products by strength and ended up dividing its customers. Tightening terms later costs trust, so it's easier to draw the line early.

In 2027 the memo's four years run out. Whether Mistral has "the best technology" will depend on how you measure it. I'd look first at whether that $1 billion in revenue really showed up.

## Sources

Checked on January 3, 2027. Figures marked as my calculation are worked out from published numbers. Mistral is private, so revenue figures come from the company or the press. I read the 2023 memo as a PDF hosted on a third-party site.

- [The 2023 investor memo (PDF)](https://rivista.ai/wp-content/uploads/2024/05/Mistral.AI-Strategic-Memo.pdf), [first round (TechCrunch)](https://techcrunch.com/2023/06/13/frances-mistral-ai-blows-in-with-a-113m-seed-round-at-a-260m-valuation-to-take-on-openai), [second round (TechCrunch)](https://techcrunch.com/2023/12/11/mistral-ai-a-paris-based-openai-rival-closed-its-415-million-funding-round)
- Model releases and terms (Mistral): [7B](https://mistral.ai/news/announcing-mistral-7b), [Mixtral](https://mistral.ai/news/mixtral-of-experts), [Large](https://mistral.ai/news/mistral-large), [Large 2](https://mistral.ai/news/mistral-large-2407), [Mistral 3](https://mistral.ai/news/mistral-3), [Large 4](https://mistral.ai/news/mistral-large-4), [Large 4 release page](https://huggingface.co/mistralai/Mistral-Large-4-1T-A52B), [Mistral 5](https://mistral.ai/news/mistral-5), [Mistral 5 Flash release page](https://huggingface.co/mistralai/NemoChonk-Flash-422B-A24B-Preview)
- Career: [Arthur Mensch (Wikipedia)](https://en.wikipedia.org/wiki/Arthur_Mensch), [École Polytechnique](https://www.polytechnique.edu/en/news/arthur-mensch-ceo-mistral-acting-big-brother-ecole-polytechnique-ai-and-entrepreneurship), [the Chinchilla paper](https://arxiv.org/abs/2203.15556), [talk with Elad Gil (2024)](https://blog.eladgil.com/p/discussion-w-arthur-mensch-ceo-of)
- Revenue: [the Financial Times interview, summarized by The Decoder](https://the-decoder.com/mistrals-revenue-grows-20x-in-one-year-as-europe-pushes-for-ai-independence/), [Le Monde's figure, via Latent Space](https://latent.space/wiki/companies/mistral/), [the CFO's comments (Reuters, in The Star)](https://www.thestar.com.my/tech/tech-news/2026/09/08/french-ai-company-mistral-hits-24-billion-valuation-in-funding-round)
- The company overall: [the €3 billion round (Mistral)](https://mistral.ai/fr/news/mistral-makes-sovereign-open-weight-ai-to-frontier/), [overview of its business and partners (TechCrunch)](https://techcrunch.com/2025/09/09/what-is-mistral-ai-everything-to-know-about-the-openai-competitor/)
- Infrastructure: [the $830 million loan (WinBuzzer)](https://winbuzzer.com/2026/04/01/mistral-ai-secures-830m-debt-paris-data-center-xcxwbn/), [the €229 million loan (JDN)](https://www.journaldunet.com/en/1560497-mistral-ai-secures-229-million-in-funding-with-french-state-support/)
- National Assembly testimony (May 2026): [Paperjam](https://paperjam.lu/article/le-luxembourg-cite-en-exemple-par-arthur-mensch), [LCP](https://lcp.fr/index.php/actualites/intelligence-artificielle-le-patron-de-mistral-ai-arthur-mensch-n-exclut-pas-une-hausse), [Revue Conflits](https://www.revueconflits.com/arthur-mensch-devant-lassemblee-nationale-lia-une-question-de-souverainete/)
- AI Act and Microsoft: [Mensch's case (TechCrunch, 2023)](https://techcrunch.com/2023/11/16/mistral-eu-ai-act/), [the antitrust group's criticism (RTÉ)](https://www.rte.ie/news/business/2024/0227/1434744-microsoft-mistral-ai-probe), [the Greens' request and the reply (Euronews)](https://www.euronews.com/next/2024/03/01/green-meps-ask-eu-to-look-into-ethics-of-mistral-ais-microsoft-partnership), [the July 2026 agreement (The Next Web)](https://thenextweb.com/news/microsoft-fund-mistral-european-ai-expansion), [how the capacity is used (Wikipedia)](https://en.wikipedia.org/wiki/Mistral_AI)
- Copyright: [Mediapart's report, summarized by L'Éclaireur Fnac](https://leclaireur.fnac.com/article/657588-entrainement-de-lia-que-quoi-est-accuse-mistral-ai/), [the levy proposal (Tech.eu)](https://tech.eu/2026/03/20/ai-model-giants-should-pay-a-levy-to-operate-in-europe-says-mistral-boss/)
