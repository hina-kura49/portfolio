---
title: "Ilya Sutskever Deep Dive: He Spread the Right Answer, Then Said Its Time Was Up"
summary: "Make AI bigger and it gets smarter. One of the people who started that wave said in 2025 that the age of scaling was over, then announced eight months later that he would get ten times the compute. Using his own words and testimony, I look at why billions flow into a company with nothing to sell."
---

In November 2025, Ilya Sutskever told an interviewer that the age of making AI smarter by making it bigger had run roughly until 2025. Take today's scale and multiply it by 100, he said, and he doesn't believe everything would be transformed.

Eight months later, in July 2026, his company Safe Superintelligence (SSI) announced an investment from Nvidia and a plan to increase its compute tenfold in 12 months.

It looks like a U-turn, and it isn't his first. He has withdrawn his own earlier answer on whether to publish research, and on whether to fire a CEO. So why do money and people keep coming anyway?

> **The short version**
>
> - He forms big beliefs, and when he thinks one is wrong, he takes it back himself. In technology that has been a strength.
> - In a personnel fight it went badly. Testifying about the firing of Sam Altman, he acknowledged relying on things he hadn't checked first-hand.
> - SSI has no product and has announced no revenue. Investors are buying research that outsiders can't check, and this man's judgment.

## The answers he took back

| The earlier answer | The later answer |
| --- | --- |
| 2015: collaborate freely with others on research (at the founding of OpenAI) | 2023: opening up the details of powerful AI was a mistake |
| Add data and compute, and it will reliably get better | 2024: pre-training as we know it will end. 2025: we are back in an age of research |
| November 2023: votes to fire Altman | Days later: expresses regret and backs his return |
| 2024: the first product will be a safe superintelligence, and nothing comes out before it | 2025: he is no longer sure about that plan. There is value in showing the world something along the way |
| 2025: ideas are the bottleneck more than compute | 2026: the research is ready to be scaled up |

On the first row, he told The Verge: "We were wrong. Flat out, we were wrong."

Read closely, the last row isn't a contradiction. Even in the 2025 interview he never said compute was unnecessary. To test an idea, you don't need the biggest computer in the world. Once you find something promising, you make it big to confirm it. He was describing an order of events.

Pre-training is the step where an AI's foundation is built by having it read enormous amounts of text, much of it from the internet. At a conference in December 2024 he explained that compute keeps growing but data doesn't, because there is only one internet.

## It started with two GPUs

He was born in 1986 in Gorky in the Soviet Union, now Nizhny Novgorod. He moved to Israel at five and to Canada at 16. After a single month of high school there, he entered the University of Toronto as a third-year student.

| Year | What happened |
| --- | --- |
| 2012 | Builds AlexNet with Alex Krizhevsky and Geoffrey Hinton and wins an image recognition contest |
| 2013 | Google buys their company and he becomes a researcher there |
| 2014 | Publishes the seq2seq paper, on turning one piece of text into another |
| 2015 | Co-founds OpenAI and becomes its chief scientist |
| 2023 | As a board member, votes in November to fire Altman. Later leaves the board |
| 2024 | Leaves OpenAI in May and starts SSI in June |
| 2025 | Co-founder Daniel Gross leaves, and he becomes CEO himself |
| 2026 | Testifies in May in the lawsuit over OpenAI. Partners with Nvidia in July |

AlexNet was an AI that named what was in a picture. Its error rate was 15.3%, more than 10 points better than the runner-up. It was trained on two gaming GPUs that cost $500 each at launch.

What it showed was that a big, deep network trained on GPUs could beat other methods by a wide margin. He is also credited with establishing the belief in scale at OpenAI.

## Hits and misses

| The bet | In numbers |
| --- | --- |
| Deep networks on GPUs (2012) | A 15.3% error rate, more than 10 points ahead of second place |
| Joining OpenAI (2015) | In May 2026 he testified that his stake was worth about $7 billion |
| A team to make superintelligence safe (2023) | Promised 20% of OpenAI's compute, but requests were often denied, according to a person on the team. Both leaders left in May 2024 |
| Firing Altman (2023) | Reversed within days |
| SSI, a lab that sells nothing (2024) | Valuation went from $5 billion to $32 billion. Still no product |

His technical bets have been strong. Getting promises kept inside an organization has been harder. The safety team was promised compute and couldn't get it. SSI looks to me like a response to that. With nothing to sell, there is no product division to fight for the machines. That last part is my guess.

## SSI: what is inside a company with nothing to sell

Its website says it has one goal and one product: a safe superintelligence, meaning an AI that surpasses human intelligence and is safe. It has offices in Palo Alto and Tel Aviv.

SSI is private and publishes no accounts. It has announced no revenue, so there is no margin to calculate. All we can see is the money it has raised.

```chart
title: Money raised by SSI
column: 2
type: bars
```

| When | Raised | Valuation | Who says so |
| --- | ---: | ---: | --- |
| September 2024 | $1 billion | $5 billion | Amount from the company, valuation from press reports |
| Spring 2025 | $2 billion | $32 billion | The Financial Times. In November Sutskever himself said SSI had raised $3 billion in total |
| July 2026 | $5 billion (Nvidia) | Not announced | Bloomberg and Reuters. The company says only that it is large |

The numbers differ by source. Some put the spring 2025 valuation at $30 billion, and one article says SSI had raised around $7 billion before the Nvidia deal. I used the figures that match what Sutskever has said.

Reports in July 2026 put the staff at a few dozen. If you assume 50 people, a $32 billion valuation is more than $600 million each (my calculation). The usual yardsticks don't work here.

Its strength is that the money goes into research. As he explains it, much of what the big labs raise is spent on computers that serve their users. They also need people to build products and sell them. Take that away, he argues, and the gap in research compute is smaller than it looks.

The weak spots come from the same place.

- **Nobody can check.** SSI has published no papers and released no product. Nvidia says it got a look at the research before investing, but not what it saw.
- **The timing is unknown.** He puts an AI that learns like a human at 5 to 20 years away. The far end is four times the near end.
- **Money going in a circle.** Nvidia invests, and the money goes toward using Nvidia's machines. Deals like this have been criticized in the press as circular.
- **Dependence on one person.** Meta offered to buy SSI and he said no. Gross, his co-founder and the CEO at the time, went to Meta. The departure that would really hurt now is his own.

Asked how SSI will make money, he said that for now they focus on the research and the answer will reveal itself.

## How he thinks

Asked how he picks research, he listed beauty, simplicity and the right kind of inspiration from the brain. When those line up, you get a top-down belief that things have to be this way. When an experiment fails, the data alone won't tell you whether the idea is wrong or there is just a bug. That belief is what decides whether you keep going.

What he thinks today's AI lacks is the ability to learn broadly from little experience. Models score high on tests, then repeat the same mistake at work. People see far less data and understand it more deeply. He says he has ideas about closing that gap, and that he can't discuss them.

His thinking on safety has moved too. At first the plan was to stay out of the race and build in silence. In 2025 he said he had changed his mind: unless you show people the thing, they can't imagine how powerful it is.

## What critics say

The biggest issue is the firing in November 2023.

Other board members asked Sutskever for a document, and he wrote 52 pages arguing that Altman showed a pattern of lying. He confirmed this in an October 2025 deposition and again in court in May 2026. He had been thinking about removing Altman for at least a year. He sent the document as a disappearing email because he was afraid it would leak.

The problem was how it was checked. According to the deposition, he knew parts of it only second-hand, and he now says he has learned how important first-hand knowledge is. He also said the process was rushed and that the board was inexperienced.

This is Sutskever's side of the story. No court has found that Altman lied to the board. The case in which he testified, brought by Elon Musk, ended in May 2026 with Musk losing because he had sued too late.

The other criticism is secrecy. I understand the argument that dangerous technology shouldn't be published. But a company with "safe" in its name is doing something that outsiders can't check. So far the only evidence that it is safer than its rivals is his word.

## My view

This part is my opinion.

I think his value lies less in being right than in **how quickly he throws out an answer that has gone stale**. Once the whole world is moving on "bigger is smarter," it must be hard for the person who spread the idea to go looking for another road. The other companies have already put huge sums into it.

But someone who discards answers that fast needs a way of checking the new ones. With AlexNet, the contest score settled who was right. Nobody was there to score the firing of Altman. He treated second-hand accounts as evidence, and within days the outcome flipped. It is the same person, and whether there was a yardstick made all that difference.

Which of the two is SSI closer to? I think it leans toward the one without a yardstick. If you publish no papers and ship no product, nobody outside can tell you that you are wrong. Nvidia has seen the research, but Nvidia also sells the computers.

So the next funding figure isn't what I'm waiting for. I would watch these.

- Does anything come out, even one thing, that outsiders can try?
- After the compute grows tenfold, does he go back to saying the research isn't there yet?

For founders, I think the lesson is that changing your mind is nothing to be ashamed of. But you also need to decide who will check the new answer. Otherwise the people around you can't tell conviction from wavering.

## Sources

Checked on January 3, 2027.

- [Interview with Ilya Sutskever (Dwarkesh Podcast, November 2025)](https://www.dwarkesh.com/p/ilya-sutskever-2): the age of research, SSI's plans and the 5-to-20-year estimate
- [Interview on OpenAI's change of policy (The Verge, 2023)](https://www.theverge.com/2023/3/15/23640180/openai-gpt-4-launch-closed-research-ilya-sutskever-interview): the quote
- [His December 2024 conference talk (Reuters, in Deccan Herald)](https://www.deccanherald.com/technology/ai-with-reasoning-power-will-be-less-predictable-3317758)
- SSI: [its website](https://ssi.inc/), [the joint announcement with Nvidia (PDF)](https://nvidianews.nvidia.com/_gallery/download_pdf/6a6756a43d6332a361dc7878/) and reports on the deal from [TechCrunch](https://techcrunch.com/2026/07/27/ilya-sutskevers-safe-superintelligence-partners-with-nvidia-to-scale-its-ai-research/), [CTech](https://calcalistech.com/ctechnews/article/qy9eg5jw4) and [The Next Web](https://thenextweb.com/news/nvidia-ssi-sutskever-investment-vera-rubin-10x-compute)
- [The $32 billion valuation (TechCrunch, April 2025)](https://techcrunch.com/2025/04/12/openai-co-founder-ilya-sutskevers-safe-superintelligence-reportedly-valued-at-32b) and [the change of CEO (TechCrunch, July 2025)](https://techcrunch.com/2025/07/03/ilya-sutskever-will-lead-safe-superintelligence-following-his-ceos-exit)
- Testimony on the firing: [the October 2025 deposition (posted on LessWrong)](https://www.lesswrong.com/posts/9mp6vBwxitoZcvDmG/ilya-sutskever-deposition-transcript), [in court in May 2026 (Reuters, in The Star)](https://www.thestar.com.my/tech/tech-news/2026/05/12/ex-openai-exec-sutskever-says-he-spent-a-year-gathering-proof-of-alleged-altman-dishonesty) and [Musk's defeat (The Next Web)](https://thenextweb.com/news/musk-loses-openai-lawsuit-altman-jury-verdict)
- [The safety team and its compute (TechCrunch, 2024)](https://techcrunch.com/2024/05/18/openai-created-a-team-to-control-superintelligent-ai-then-let-it-wither-source-says/)
- Wikipedia: [AlexNet](https://en.wikipedia.org/wiki/AlexNet), [Ilya Sutskever](https://en.wikipedia.org/wiki/Ilya_Sutskever) and [Safe Superintelligence](https://en.wikipedia.org/wiki/Safe_Superintelligence_Inc.)
