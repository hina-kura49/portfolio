---
title: "Jensen Huang大解剖: 売上ゼロの市場で、10 年待てた人"
slug: jensen-huang
date: 2027-01-03
kind: person
field: business
company: "Jensen Huang"
subject: person
logos:
  - src: /images/companies/nvidia.webp
    name: "NVIDIA"
    page: "https://commons.wikimedia.org/wiki/File:NVIDIA_logo.svg"
summary: "AI の波に乗った人、と言われがちな NVIDIA の Jensen Huang。数字を並べると、波が来る前の 10 年のほうがこの人らしく見えます。外した賭け、2026 年 11 月の辞任と復帰、そして 1 人に頼る会社の弱さまで追いました。"
photo:
  src: /images/people/jensen-huang.webp
  by: "Anderseidesvik"
  page: "https://commons.wikimedia.org/wiki/File:Jensen_Huang_Stanford_2026-04-30_010_(cropped).jpg"
  license: "CC BY-SA 4.0"
  licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0"
draft: true
queue: 12
status: "⏳ 2027/01/06 公開予定"
---

NVIDIA の 2008 年 1 月期の売上は 41 億ドルでした。8 年後の 2016 年 1 月期は 50 億ドル。8 年かけて 2 割しか増えていません。

その間ずっと、ゲーム用の半導体に、ゲームでは使わない計算の機能を載せ続けていました。今の売上は、3 か月で 1,158 億ドルです。

> **先に結論だけ**
>
> - すごさは、AI を当てたことより、客がいないうちに始めて 10 年やめなかったことにあります。
> - 負けた市場からは引いています。ゲーム機もスマートフォンも、途中で手放しました。
> - 会社がこの人に頼りすぎています。2026 年 11 月に辞任して 11 日で戻った騒ぎで、それが数字に出ました。

辞任のきっかけは、私生活に関わる報道でした。この記事ではそこに立ち入らず、会社の問題として残ったことだけを書きます。

## 何をした人か

1963 年に台北で生まれ、タイで暮らしたあと、子どものときに米国へ渡りました。オレゴン州立大学で電気工学を学び、半導体の会社の AMD と LSI Logic で働きながら、スタンフォード大学で修士号を取っています。

30 歳のとき、仲間 2 人と NVIDIA を作りました。相談の場所は、サンノゼのファミリーレストラン Denny's です。本人は昔、別の店で皿洗いをしていました。

| 年 | できごと |
| --- | --- |
| 1993 | Chris Malachowsky、Curtis Priem と NVIDIA を作る |
| 1996 | 最初の半導体が行き詰まり、社員を 100 人から 40 人に減らす |
| 1997 | RIVA 128 が売れ、倒産を免れる |
| 1999 | 株式を上場。GPU という呼び名を広める |
| 2006 | GPU を普通の計算に使えるようにする CUDA を発表 |
| 2012 | CUDA で学習した AI「AlexNet」が画像認識で注目される |
| 2022 | Arm の買収を断念 |
| 2025 | 会社の時価総額が、世界で初めて 5 兆ドルを超える |
| 2026 | 11 月 11 日に取締役会が辞任を受理。23 日に CEO へ復帰 |

創業から 33 年、11 日間を除いて、ずっと同じ人が CEO です。

## 3 回の失敗から決まったこと

2023 年、台湾大学の卒業式で、本人が自分の失敗を 3 つ話しています。自分は成功していた、"until I started NVIDIA"（NVIDIA を始めるまでは）、という前置きつきでした。

**1 つ目は、ゲーム機です。** セガの仕事で会社を回していたのに、自分たちの技術が業界の標準とずれていると気づきました。作り切れば時代遅れ、やめれば資金切れです。Huangはセガに行き、契約は果たせないと認めたうえで、お金は払ってほしいと頼みました。セガは 500 万ドルを出します。それでできた RIVA 128 は、4 か月で 100 万個売れました。

**2 つ目が CUDA です。** こちらは失敗というより、長い我慢でした。

**3 つ目はスマートフォン。** いったんはうまくいきましたが、通信用の半導体を持つ会社が攻めてくると、正面から戦わずに引きました。空いた力は、自動車とロボットに回しています。

並べると、やめる基準が見えてきます。大きくても、ほかの会社と同じものを作る市場からは降りる。小さくても、自分たちにしかできない市場には残る。売上の大きさで決めていないのです。

## 当たりが来るまでの 10 年

CUDA は、GPU をグラフィックス以外の計算にも使えるようにする仕組みです。ゲーム用の製品すべてに載せたので、費用は全部にかかります。でも、使う人はほとんどいませんでした。

```chart
title: 賭けが実るまでの NVIDIA の純損益
column: 4
type: bars
```

| 1 月期 | 売上 | 粗利率 | 純損益 |
| --- | ---: | ---: | ---: |
| 2008 | 41.0 億ドル | 46% | +8.0 億ドル |
| 2009 | 34.2 億ドル | 34% | −0.3 億ドル |
| 2010 | 33.3 億ドル | 35% | −0.7 億ドル |
| 2016 | 50.1 億ドル | 56% | +6.1 億ドル |
| 2017 | 69.1 億ドル | 59% | +16.7 億ドル |

粗利率は 1 年で 11 ポイント落ち、2 年続けて赤字です。ちょうど金融危機の時期なので、CUDA だけのせいとは言えません。それでも本人は、利益が大きく削られ、株主は CUDA を疑っていたと振り返っています。時価総額は長いあいだ 10 億ドルを少し超えたあたりでした。

売上がはっきり動くのは 2017 年 1 月期。発表から 10 年たっています。この年の伸びが全部 AI のおかげというわけではありませんが、ここから先の坂は急になりました。

その前に来た客は、大学の研究者でした。店で売っているゲーム用の部品を買い、計算に使い始めたのです。NVIDIA は分野ごとに開発者を手伝い、そのうちの 1 つが AI でした。AI を狙い撃ちしたわけではありません。**何かが来る場所に、先に店を開けておいた**という勝ち方です。

取締役の Mark Stevensによると、Huangは、投資する先は売上がまだゼロの市場だとよく言うそうです。

## 外したもの

| 賭け | 結果 |
| --- | --- |
| 最初の半導体 NV1 | 業界の標準とずれ、社員の半分以上を減らす |
| スマートフォン | 2011 年に通信用半導体の Icera を 3 億 6,700 万ドルで買うが、のちに市場から撤退 |
| Arm の買収 | 2020 年に 400 億ドルで合意。2022 年に規制で断念し、前払いの 12 億 5,000 万ドルを失う |

どれも安くはありません。ただ、CUDA と違って、だめだと分かってからは長く引きずっていません。

Arm の件には続きがあります。売れ残った Arm は、いま孫正義のソフトバンクグループで、いちばん大きな財産になっています。

## NVIDIA という会社

待っていたものが来たあとの数字です。年度は 1 月末で締めます。

```chart
title: NVIDIA の売上
column: 2
rows: 1-4
type: columns
```

| 1 月期 | 売上 | 伸び | 営業利益率 |
| --- | ---: | ---: | ---: |
| 2023 | 270 億ドル | 0% | 16% |
| 2024 | 609 億ドル | +126% | 54% |
| 2025 | 1,305 億ドル | +114% | 62% |
| 2026 | 2,159 億ドル | +65% | 60% |
| 2026 年 8〜10 月期 | 1,158 億ドル | +103% | 67% |

半導体を売る会社で、営業利益率が 6 割を超えています。売上の 93% はデータセンター向けです。

**強み**は、半導体そのものより、CUDA の上に 20 年分のソフトウェアと開発者がたまっていることだと思います。乗り換えるには、道具も書いたプログラムも見直さなければなりません。

**危ないところ**は 4 つあります。

- **客が少ない。** 直接の客のうち 3 社で、売上の約 36% を占めます。
- **先に約束した仕入れが大きい。** 仕入れなどの約束は 3,900 億ドル。1 つ前の四半期は 2,790 億ドルでした。需要が止まっても、約束は残ります。
- **客の借金まで支えている。** 保証の上限は 1,180 億ドルで、うち 1,050 億ドルはオハイオ州のデータセンター 1 か所の分です。
- **中国に売れない。** 次の四半期の見通しに、中国向けのデータセンター用の計算半導体は入っていません。2027 年 1 月 1 日には、主力の Blackwell の中国への販売を禁じる米国の法律も効力を持ちました。

売るだけの会社から、客がお金を借りる手助けまでする会社に変わってきました。伸びているうちは回りますが、止まったときの痛みは、昔より大きくなります。

## 11 日間の辞任で見えたこと

2026 年 11 月、Huangは社長と CEO、取締役を辞めました。代わりを務めたのは、財務責任者の Colette Kressです。11 月 23 日、取締役会は全員一致で復帰を決めました。

株価は正直でした。騒ぎの前から復帰の前までに 33% 近く下がり、復帰した日に 31% 上がっています。その後また下げ、2026 年は 27.7% 安で終わりました。

戻っても、問題は片づいていません。報じられている内容は次のとおりです。

- 四半期報告書の提出が遅れました。会社は、内部統制に重大な弱点があったと認めています。経営陣が手本を示さず、社内の規則で届けるべき関係を届けていなかった、という内容です。過去の決算の数字に誤りはなかったとしています。
- 取締役会の独立した調査は、12 月の時点で続いています。証券取引委員会、司法省、商務省も、一部の客や輸出規制をめぐって調べています。
- 議会では、先端の半導体が中国に流れた疑いを追及されました。Huangは、会社は法律を守っていると証言しています。副大統領の Vanceは、本人は司法省の捜査の対象ではないと述べました。
- 調査が終わる前に復帰させたことについて、株主が訴えを起こしました。まだ訴えた側の主張の段階です。

違反があったかどうかの結論は出ていません。はっきりしたのは、後継ぎを用意できていなかったことです。

## どう経営する人か

直属の部下がとても多い人です。2023 年の本人の話では 50 人。普通の経営者は 10 人ほどだと言われます。部下と 1 対 1 の面談はせず、社員からは「いま大事な 5 つのこと」を短いメールで受け取ります。

部下が多いほど階層が減り、情報が早く流れる。これが本人の説明です。実際、次の市場へ会社ごと向きを変えるには向いています。

弱点も同じところにあります。間の階層が薄いと、会社全体を見た経験のある人が育ちにくくなります。辞任のとき、Fortune は、はっきりした 2 番手がいないことを指摘しました。全部が 1 人に集まる仕組みは、その人がいる間だけ速いのです。

## 批判されているところ

いちばん重いのは輸出規制です。NVIDIA は規制を緩めるよう政府に働きかけてきました。商売としては当然でも、安全保障を心配する議員からは、国よりお金を優先していると批判されています。

もう一つは、会社の見張り役の弱さです。復帰の前には、取締役会の関係者が政権の高官と話していました。会社は、本人の復帰が安全保障の危険にならないという意見を得たと説明しています。大統領は、自分が会社を説得したと話しました。経営者を選ぶのは取締役会の仕事なので、外から決まったように見えること自体が傷になります。

## 私はこう見ている

ここからは私の意見です。

「AI を予言した人」という見方には、あまり賛成できません。2006 年に AI が来ると分かっていたなら、地震の探査や分子の計算を 1 つずつ回る必要はなかったはずです。分かっていたのは、計算を速くすれば何かが起きる、というところまでだったと思います。

それで足りました。行き先が分からなくても、次の条件がそろえば待てます。

- 本業のゲームが、待つあいだの費用を払ってくれる。
- 待つための投資が、本業の製品にそのまま載っている。
- やめさせようとする株主に、押し切られない。

3 つ目は、創業者が CEO を続けているからできたことです。そして同じ力が、2026 年には誰も止められない弱さとして出ました。長く待てる会社と、1 人に頼る会社は、同じ作りの表と裏なのだと思います。

ハードウェアの安全性に関心がある立場からは、もう一つ気になることがあります。売った半導体が今どこにあるのかを、確かめる仕組みです。NVIDIA は、半導体の身元と場所を確かめる技術を広げると言っています。作って売って終わり、という商売ではなくなりました。この先の NVIDIA を見るなら、速さの発表と同じくらい、そこを見ておきたいです。

## 出典

2027 年 1 月 2 日に確認しました。英語の発言の訳は私によるものです。

- 本人の話: [台湾大学での講演（NVIDIA の記事、2023 年）](https://blogs.nvidia.com/blog/2023/05/26/huang-ntu-commencement)・[講演の書き起こし（Interconnected）](https://interconnect.substack.com/p/jensen-huang-ntu-commencement-speech)
- [NVIDIA の創業から AI まで（Sequoia Capital）](https://www.sequoiacap.com/podcast/crucible-moments-nvidia/): RIVA 128 の売れ行き、売上ゼロの市場
- [セガの 500 万ドル（The Next Web）](https://thenextweb.com/news/nvidia-sega-1995-5-million-rescue)・[会社の年表（NVIDIA）](https://www.nvidia.com/en-us/about-nvidia/corporate-timeline/)・[Arm の買収の断念（NVIDIA）](https://nvidianews.nvidia.com/news/nvidia-and-softbank-group-announce-termination-of-nvidias-acquisition-of-arm-limited)
- NVIDIA の業績: [2026 年 8〜10 月期の発表](https://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-third-quarter-fiscal-2027)・[2026 年 1 月期の発表](https://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-fourth-quarter-and-fiscal-2026)・[SEC の企業データ](https://data.sec.gov/api/xbrl/companyfacts/CIK0001045810.json)。割合は計算したもの
- [客の集中、仕入れの約束、保証（CrowdfundedWealth）](https://www.crowdfundedwealth.com/articles/nvidia-q3-fiscal-2027-results-8-k-what-the-filing-says): 会社の届け出を読んだ記事
- 辞任と復帰: [TechCrunch](https://techcrunch.com/2026/11/12/nvidias-jensen-huang-resigns-chipmaker-names-cfo-colette-kress-as-interim-ceo/)・[CNBC](https://www.cnbc.com/2026/11/23/nvidia-jensen-huang-ceo.html)・[取締役会と政権のやりとり（CBS News）](https://www.cbsnews.com/news/nvidia-board-jensen-huang-rehired-talks-trump-administration/)・[後継者の問題（Fortune）](https://fortune.com/2026/11/12/jensen-huang-nvidia-flat-org-succession-planning/)
- その後: [四半期報告書と調査（Unite.AI）](https://www.unite.ai/nvidia-files-delayed-10-q-with-reporting-controls-still-ineffective/)・[議会での証言（NPR）](https://www.npr.org/2026/12/01/nx-s1-6059384/congress-nvidia-jensen-huang-hearings)・[輸出規制の解説（PolitiFact）](https://politifact.com/article/2026/dec/01/ai-chips-export-controls-nvidia/)・[公聴会と追跡の技術（CNBC）](https://www.cnbc.com/2026/12/04/jensen-huang-nvidia-national-security.html)・[議員の批判（CNBC）](https://www.cnbc.com/2026/12/11/nvidia-jensen-huang-house-intelligence-gotteheimer-chips.html)・[Vanceの発言（CNBC）](https://www.cnbc.com/2026/12/07/vance-huang-nvidia-congress-export-controls.html)・[株主の訴え（Kotaku）](https://kotaku.com/nvidia-shareholders-jensen-huang-stock-price-lawsuit-affair-collapse-2001006596)・[年末の株価と新しい法律（FinanceFeeds）](https://financefeeds.com/nvidia-nvda-stock-134-saturday-week-ahead-export-law-in-force-bull-153-bear-119/)
- [経営のやり方（CNBC、2023 年）](https://www.cnbc.com/2023/11/29/nvidia-ceo-senior-executives-dont-need-pampering-career-guidance.html)
- [Jensen Huang（Wikipedia）](https://en.wikipedia.org/wiki/Jensen_Huang)・[Nvidia（Wikipedia）](https://en.wikipedia.org/wiki/Nvidia): 生い立ち、創業期、買収の金額
