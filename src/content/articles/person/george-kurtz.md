---
title: "George Kurtz大解剖: 障害のおわびに配った製品を、主力の契約に変えた人"
slug: george-kurtz
date: 2027-01-03
kind: person
field: business
company: "George Kurtz"
subject: person
logos:
  - src: /images/companies/crowdstrike.webp
    name: "CrowdStrike"
    page: "https://commons.wikimedia.org/wiki/File:CrowdStrike_logo.svg"
summary: "2024 年 7 月、CrowdStrike の更新で約 850 万台の Windows が止まりました。それでも客はほとんど離れず、2 年後の新しい契約は当時の 3 倍近くあります。CEO の George Kurtz は何をしたのか。決算と裁判の結果から読みます。"
photo:
  src: /images/people/george-kurtz.webp
  by: "George Kurtz"
  page: "https://commons.wikimedia.org/wiki/File:George-kurtz-speaking.png"
  license: "CC BY-SA 4.0"
  licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0"
draft: true
status: "⏳ 2027/02/14 公開予定"
queue: 51
---

2024 年 7 月 19 日、CrowdStrike が配った更新ファイルで、世界中の Windows パソコンが動かなくなりました。Microsoft の推計で 850 万台。空港も病院も止まっています。

守るための製品が、客を止めたわけです。会社が傾いてもおかしくない事故でした。ところが、契約を続けた客の割合は 97% を保ちます。2 年後の 2026 年 8〜10 月に増えた契約額は、事故直後の同じ時期の約 2.7 倍でした。

> **先に結論だけ**
>
> - 事故のおわびを、返金より製品で払いました。それが、まとめ買いの契約を広げるきっかけになっています。
> - 株主と乗客の裁判は会社側が勝ち進んでいます。Delta 航空との裁判は、2026 年 12 月の時点で決着していません。
> - 2026 年 11 月、439 億ドルで Zscaler を買うと決めました。小さな会社を買ってきた人の、桁違いの賭けです。

## 97% が残った理由を考える

事故のあと、会社は客に一度きりの特典を出しました。使える製品を増やすか、期間を延ばすか、その両方か。客が選べる仕組みです。

使ったのが Falcon Flex という契約でした。先に使う金額を約束すると割引になり、その枠の中で、どの製品を使うかをあとから選べます。製品ごとに契約を結び直す手間がありません。

Kurtz は 2025 年の取材で、"we accelerated the adoption of Falcon Flex because of the incident"（事故があったので、Flex の広まりが速くなった）と話しています。

数字の動きを並べます。ARR は、いまの契約が 1 年続いた場合の売上のことです。

```chart
title: CrowdStrike がその 3 か月で増やした年間契約額（ARR）
column: 2
type: columns
```

| 期間 | その 3 か月で増えた ARR |
| --- | ---: |
| 2024 年 5〜7 月（終わりぎわに事故） | 2.18 億ドル |
| 2024 年 8〜10 月 | 1.53 億ドル |
| 2025 年 8〜10 月 | 2.65 億ドル |
| 2026 年 5〜7 月 | 3.33 億ドル |
| 2026 年 8〜10 月 | 4.19 億ドル |

事故の直後はたしかに落ち込みました。1 年で戻し、2 年で追い越しています。Flex の ARR は 2026 年 7 月末に 22.9 億ドルを超えました。全体の 4 割ほどにあたります（計算）。

配った製品を試した客が、翌年にお金を払って続ける。おわびが試用期間の役目も果たした、と読めます。会社によると、最初の枠を使い切って買い足す客も出ています。

ただし、全部を Flex の手柄にはできません。会社は 2026 年の伸びについて、AI を守る製品の需要も理由に挙げています。もう 1 つ、客が残った理由には、乗り換えの大変さもあるはずです。何万台ものパソコンに入れた守りのソフトは、簡単には入れ替えられません。97% という数字だけでは、満足して残ったのか、動けなかったのかは分かりません。

## 会計士から、侵入テストの専門家へ

| 年 | できごと |
| --- | --- |
| 1993 | 会計士として入った Price Waterhouse で、新しいセキュリティ部門に加わる |
| 1999 | 攻撃の手口を解説する本『Hacking Exposed』を共著で出す。同じ年に Foundstone を創業 |
| 2004 | Foundstone を 8,600 万ドルで McAfee に売り、自分も移る |
| 2009 | McAfee の CTO（技術の責任者）になる |
| 2010 | McAfee の更新が Windows XP を止める事故が起きる |
| 2011 | McAfee を辞め、CrowdStrike を始める。発表は翌年 2 月 |
| 2019 | CrowdStrike を株式市場に上場 |
| 2024 | 7 月に大規模障害 |
| 2026 | 11 月に Zscaler の買収を発表 |

攻撃する側の手口を、守る側に教えるところから始まった人です。

CrowdStrike の出発点も、McAfee で客先を回った経験でした。古いウイルス対策ソフトは、知っている悪いファイルを探します。客に要るのは、侵入してくる人間のやり方を見張る道具だと考えました。そこで、パソコンには軽いソフトだけを置き、判断はクラウドで行う形にします。1 社への攻撃で学んだことを、ほかの客の守りにも使えるからです。

創業のころ、大手の銀行からは自社の中に置く版を求められました。Kurtz は作らずに断り、客の準備ができるのを待ったと話しています。

## 2 度の更新事故と、分かった原因

2010 年の McAfee の事故では、Windows の正しいファイルを、対策ソフトがウイルスと間違えました。当時の CTO が Kurtz です。2024 年の事故のあと、複数の報道がこの共通点を取り上げました。どちらについても、本人の判断が原因だったと認めた調査を私は見つけていません。

2024 年の原因は、CrowdStrike 自身が報告書で説明しています。更新ファイルは 21 個の値を使う作りでした。受け取る側のソフトが渡していたのは 20 個です。存在しない 21 個目を読みに行き、Windows ごと止まりました。

試験では見つけられませんでした。21 個目に「何でもよい」という条件を入れて試していたため、ずれが表に出なかったのです。会社は、値の数の確認と試験の条件を増やし、更新を少しずつ配る形に変えると書いています。

Kurtz は当日に謝罪の文章を出しました。一方、米下院の委員会が求めた証言には立っていません。9 月の公聴会に出て謝ったのは、上級副社長の Adam Meyers です。委員長はこの対応を批判しました。

## 裁判は、誰が何を主張して、どうなったか

2026 年 12 月 11 日までに確認できた状況です。

| 訴えた側 | 主張 | 結果 |
| --- | --- | --- |
| 株主 | 更新の安全さについて投資家を誤解させた | 2026 年 1 月に棄却され、判決が確定 |
| 飛行機の乗客 | 過失で遅延や欠航の被害を受けた | 2025 年 6 月に棄却。控訴審も支持。乗客は最高裁に審理を求めている |
| Delta 航空 | 試験をせずに更新を配り、約 5 億ドルの損害が出た | 続行中。証拠を集める段階で、裁判の日は未定 |

株主の裁判で、判事は 15 の発言のうち 2 つは誤解を招く可能性があるとしました。そのうえで、だます意図が示されていないとして退けています。発言が全部正しかったと認めたわけではありません。

Delta の裁判では、2025 年 5 月、ジョージア州の判事が重過失などの訴えを続けてよいと判断しました。詐欺にあたるという主張の一部は外れています。これは「裁判を続けてよい」という判断で、CrowdStrike に責任があると決めたものではありません。

CrowdStrike の代理人は、契約に上限があるので、払うとしても数百万ドルの桁だと主張しています。約 5 億ドルとは大きな開きがあります。会社は、Delta の復旧が他社より遅れたのは Delta 側の判断のせいだとも述べ、逆に訴え返しました。

もう 1 つ、別の調査があります。会社は 2025 年 6 月、米司法省と証券取引委員会から、売上や ARR の数え方と障害について情報を求められたと公表しました。Bloomberg は、税務当局向けに代理店と結んだ 3,200 万ドルの取引が調べられていると報じています。税務当局は製品を買わなかったという報道です。会社は会計処理に問題はないとしています。その後の結論は、2027 年 1 月の時点で見つけられませんでした。

## CrowdStrike の数字

客のパソコン、クラウド、社員のアカウントなどを見張り、侵入を見つけて止める会社です。売上の 9 割以上は定額の契約料です。

| 期間 | 売上 | 伸び | 営業利益率 | 手元に残る現金の割合 |
| --- | ---: | ---: | ---: | ---: |
| 2025 年 1 月期 | 39.5 億ドル | +29% | −2.9% | 27% |
| 2026 年 1 月期 | 48.1 億ドル | +22% | −6.1% | 26% |
| 2026 年 8〜10 月 | 15.8 億ドル | +28% | ほぼ 0% | 30% |

利益率と現金の割合は計算しました。現金は、営業で得たお金から設備などの支払いを引いた額です。

会社がよく示す 2026 年 8〜10 月の営業利益は 4 億 550 万ドルです。正式な会計では 80 万ドルの赤字でした。差のほとんどは、社員に株で払う報酬などです。その額は 3 億 7,180 万ドル、売上の 23% ほどになります（計算）。現金は出ていきませんが、株が増えるぶんを株主が負担しています。

**強みは、つなぎ直さずに買い足せることです。** ソフトを 1 つ入れれば、あとから機能を足せます。Flex がそれを契約の面でも簡単にしました。

**危ないところも、同じ場所にあります。** 1 社にまとめるほど、その 1 社が止まったときの影響は大きくなります。Delta の裁判の結果と、当局の調査の結末も残っています。

そして Zscaler です。社員が社外からでも安全に会社のシステムを使えるよう、通信を見張る会社です。株だけで払い、Zscaler の株主は合わせた会社の約 15.9% を持つことになります。終わるのは 2027 年 8 月から 2028 年 1 月の間の予定で、Zscaler の株主と当局の承認が要ります。

調査会社の Forrester は、セキュリティ業界で過去最大の買収だとしたうえで、CrowdStrike はこの大きさの統合をしたことがないと指摘しました。その前の 3 件は、合わせて 12 億ドルほどです。

## どう考える人か

**古い会社は、移れないから負ける。** 上場した日の取材で、Kurtz は、昔からの競争相手は目先の業績を守りながらクラウドへ移ることができないと話しました。だから最初からクラウドだけで作った、という理屈です。

**売る手間を減らす。** Flex の手本は Amazon のクラウドの大口割引だと、本人が明かしています。技術が良くても、買うのが面倒なら広がらない。いずれ契約の形は Flex だけにするとも話していました。

**会社の大きさを、人の数で増やさない。** 2025 年 5 月には約 500 人、全体の 5% を減らしました。AI で採用の増え方を抑えられる、と社員への手紙で説明しています。AI を理由に挙げたことには、調査会社 Gartner のアナリストなどから疑問の声も出ました。

## 私はこう見ている

ここからは私の意見です。

事故のあとの打ち手で上手だったのは、おわびの払い方です。返金すれば、お金が出ていって終わります。製品で払えば、会社の負担は軽く、客は使ったことのない機能を試すことになります。客にとっても、守りが増えるなら悪い話ではありません。損と得を同じ契約に入れたところが巧みでした。

これをまねできる会社は限られます。やめにくい製品を持ち、まだ売っていない製品もそろっている必要があるからです。製品が 1 つしかない会社が事故を起こしたら、配るものがありません。

気になるのは、97% という数字を信頼の証拠として読みすぎることです。客が残ったことと、客が許したことは別だと思います。次に同じ規模の事故が起きたとき、特典の効き目は今回より弱くなるでしょう。

その意味で、Zscaler の買収は重い約束です。パソコンの守りと、会社の通信の守りが同じ会社に集まります。便利になる一方で、止まったときに逃げ道が減ります。この買収が成功したかどうかは、増えた売上だけでは測れません。更新の失敗を小さな範囲で止められるようになったかを、同じ重さで見るべきです。

起業する人に役立つのは、事故の前の準備です。おわびに何を配れるか。配ったものは、次の仕事につながるか。この 2 つに答えられる会社は、悪い日を越えやすくなります。

## 出典

2027 年 1 月 3 日に確認しました。「計算」と書いた数字と倍率は、公表された数字から計算したものです。米証券取引委員会と同社の投資家向けサイトは自動での取得を断っていたため、決算は発表文の転載と報道で確かめています。

- [2026 年 1 月期の決算発表（Seeking Alpha に転載）](https://seekingalpha.com/pr/20422812)
- 2026 年 8〜10 月の決算: [Deepak Gupta](https://guptadeepak.com/earnings/crowdstrike-q3-fy2027/)・[Quiver Quantitative](https://www.quiverquant.com/news/CrowdStrike+Reports+%241.58+Billion+Revenue+and+Agreement+to+Acquire+Zscaler)・[Quartr](https://quartr.com/events/crowdstrike-holdings-inc-crwd-q3-2027-acquisition_3ggGr7EG)
- 四半期ごとの ARR（24/7 Wall St.）: [2024 年 5〜7 月](https://247wallst.com/companies/crwd/earnings/2025/Q2)・[2024 年 8〜10 月](https://247wallst.com/companies/crwd/earnings/2025/Q3)・[2025 年 8〜10 月](https://247wallst.com/companies/crwd/earnings/2026/Q3)・[2026 年 5〜7 月](https://247wallst.com/companies/crwd/earnings/2027/Q2)・[97% の継続率](https://247wallst.com/companies/crwd/earnings/2025/Q4)
- [Kurtz の取材（CRN Asia、2025 年）](https://www.crnasia.com/news-network/2025/crowdstrike-ceo-george-kurtz-on-aws): Flex と事故、クラウドだけで作った理由
- [事故後の特典の説明（2025 年 6 月の決算説明会、The Motley Fool）](https://www.fool.com/earnings/call-transcripts/2025/06/03/crowdstrike-crwd-q1-2026-earnings-transcript/)
- 経歴: [George Kurtz（Wikipedia）](https://en.wikipedia.org/wiki/George_Kurtz)・[会社の紹介ページ](https://www.crowdstrike.com/en-us/about-us/executive-team/george-kurtz/)・[上場した日の取材（TechCrunch、2019 年）](https://techcrunch.com/?p=1841901)・[創業の考え方（Fortune、2015 年）](https://fortune.com/2015/07/29/crowdstrike-cybersecurity-george-kurtz/amp/)
- 2024 年の障害: [原因の報告書（CrowdStrike）](https://crowdstrike.com/wp-content/uploads/2024/08/Channel-File-291-Incident-Root-Cause-Analysis-08.06.2024.pdf)・[当日の謝罪文](https://www.crowdstrike.com/en-us/blog/to-our-customers-and-partners/)・[公聴会（The Spokesman-Review）](https://www.spokesman.com/stories/2024/sep/24/congress-grills-crowdstrike-about-multibillion-dol)・[2010 年の事故との共通点（Anadolu）](https://aa.com.tr/en/economy/crowdstrikes-ceo-also-linked-with-similar-crisis-in-2010-via-mcafee/3284478)
- 裁判: [全体の状況（Settlement Insight、2026 年 12 月）](https://settlementinsight.com/crowdstrike-lawsuit)・[株主の裁判の棄却（ITPro）](https://www.itpro.com/business/crowdstrike-shareholder-lawsuit-dismissed-delta-lawsuit-ongoing)・[Delta の裁判（The Register）](https://www.theregister.com/2025/05/21/judge_allows_deltas_lawsuit_against/)・[Delta の主張（TechRadar）](https://www.techradar.com/pro/security/deltas-lawsuit-against-crowdstrike-to-go-ahead-after-okay-from-judge)
- 当局の調査: [情報の求め（SiliconANGLE）](https://siliconangle.com/2025/06/04/crowdstrike-faces-federal-scrutiny-following-global-windows-outage/)・[3,200 万ドルの取引（Accounting Today に載った Bloomberg の記事）](https://www.accountingtoday.com/articles/doj-sec-investigating-32m-crowdstrike-deal-with-carahsoft)・[会社の反論（Entrepreneur）](https://www.entrepreneur.com/finance/us-regulators-target-crowdstrike-is-it-a-signal-or-noise/491612)
- Zscaler: [買収の条件（Help Net Security）](https://helpnetsecurity.com/2026/11/23/crowdstrike-zscaler-43-9-billion-acquisition)・[Forrester の分析](https://www.forrester.com/blogs/crowdstrike-and-zscaler-the-pre-black-friday-43-billion-deal/)
- [500 人の削減（CyberScoop）](https://cyberscoop.com/crowdstrike-layoffs-5-percent-george-kurtz/)
