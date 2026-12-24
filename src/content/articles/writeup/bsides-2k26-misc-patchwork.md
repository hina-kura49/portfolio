---
title: "勾配から学習の絵を戻す｜BSides Algiers 2k26 Patchwork writeup"
slug: bsides-2k26-misc-patchwork
date: 2026-12-19
kind: writeup
field: security
summary: "連合学習で 10 のクライアントが送った勾配から、学習に使った絵を復元する問題。最後の層のバイアスの勾配で位置を決め、勾配が一致する絵を L-BFGS で探して並べ、文字を読むまでの記録。"
comment: "勾配を送るだけなら安全、ってわけじゃないのがよく分かる問題。学習に使った絵が戻ってくるのはちょっと怖い。"
draft: true
status: "⏳ 2027/01/06 公開予定"
queue: 15
---

BSides Algiers 2k26 CTF の misc の問題「Patchwork」の writeup。1 枚の絵だけで計算した勾配から、その絵を復元する（勾配からの復元）。

> Ten clients trained one model together. Nobody shared a picture, only gradients. Recover what they trained on.

- 接続先: なし（配布物だけで解ける）
- 配布物: `patchwork.zip`（707592 バイト）。中身は `BRIEF.md`・`client.py`・`global.pt`・`updates/*.pt`（10 個）
- タグ: privacy, ai
- フラグ: `shellmates{gr4d13nts_n3v3r_f0rg3t}`
  - 復元した画像から読めたのは `gr4d13nts_n3v3r_f0rg3t` だけ。`shellmates{}` で包むのは推測。

## 最初に見たもの

`BRIEF.md` の要点:

```
Ten clients trained the same model for one round. Each one worked on a single picture and sent back a single gradient.

- `client.py`: the code they ran
- `global.pt`: the weights they all started from
- `updates/`: what they sent back, under random names

Know these before you start:
- Why a gradient computed on one example says so much about that example.
- What cross-entropy does to the last layer, for the right class and for all the others.
- Why a search that starts from noise does not always arrive.
```

参考文献は、連合学習（FedAvg）、勾配からの復元（DLG、iDLG）、ジグソーパズルで学ぶ手法の論文。

`client.py`（全文に近い抜粋）:

```python
POSITIONS = 10

class LeNet(nn.Module):
    def __init__(self):
        super().__init__()
        self.body = nn.Sequential(
            nn.Conv2d(1, 12, kernel_size=5, padding=2, stride=2), nn.Sigmoid(),
            nn.Conv2d(12, 12, kernel_size=5, padding=2, stride=2), nn.Sigmoid(),
            nn.Conv2d(12, 12, kernel_size=5, padding=2, stride=1), nn.Sigmoid(),
        )
        self.fc = nn.Sequential(nn.Linear(12 * 8 * 8, POSITIONS))

def local_update(net, patch, position):
    """patch: float tensor, 1x1x32x32, values in [0, 1]."""
    loss = F.cross_entropy(net(patch), torch.tensor([position]))
    return list(torch.autograd.grad(loss, net.parameters()))
```

読み取れること:

- 入力は 32×32 の白黒の切れ端（patch）1 枚。
- 正解のラベルは「位置」（0〜9）。つまり、1 枚の絵を 10 個に切って、各クライアントが 1 切れずつ持ち、「この切れ端は何番目か」を当てる学習をした。
- 送り返したのは、全パラメータについての勾配（重みをどちらに動かせば誤差が減るかの値）8 個。

## 見立て

勾配は「絵そのもの」ではないが、1 枚だけで計算した勾配は、その 1 枚の情報をほぼ全部持っている。

- **位置（ラベル）は最後の層から分かる。** 交差エントロピーの誤差では、最後の層のバイアスの勾配は「予測の確率 − 正解」になる。正解のクラスだけ「確率 − 1」で**負**、ほかは正。負の場所が正解の位置（iDLG の考え方）。
- **絵は、勾配が一致するように探せば出る。** 適当な絵から始めて、「この絵で計算した勾配」と「送られてきた勾配」の差が小さくなるよう、絵のほうを少しずつ直す（DLG の考え方）。モデルの活性化関数が Sigmoid で滑らかなので、この探し方が効く。
- BRIEF の 3 つ目（雑音から始めると着かないことがある）への備えとして、始める絵を変えて何回か試す。

## 解き方

1. **`.pt` を安全に読む。** `.pt` の中身は zip で、`data.pkl`（pickle 形式の目次）と `data/0`〜`data/7`（数値の生データ）が入っている。pickle は読み込むだけでコードを動かせる形式なので、読み込まない。`pickletools` で中身を文字として表示するだけにして、形（shape）を確かめた。

   | ファイル | 中身 | 形 |
   |---|---|---|
   | `data/0`, `data/1` | 1 つ目の畳み込みの重み・バイアス | (12,1,5,5), (12) |
   | `data/2`, `data/3` | 2 つ目 | (12,12,5,5), (12) |
   | `data/4`, `data/5` | 3 つ目 | (12,12,5,5), (12) |
   | `data/6`, `data/7` | 最後の層の重み・バイアス | (10,768), (10) |

   生データは 32 ビットの小数（リトルエンディアン）がそのまま並んでいるので、`numpy.fromfile` で読める。
2. **位置を決める。** 各 update の `data/7`（最後の層のバイアスの勾配、10 個）で、いちばん小さい（唯一負の）場所を位置とする。10 個の update で 0〜9 が 1 つずつ出た。
3. **絵を復元する。** update ごとに次を行う。
   - 絵 `x`（1×1×32×32）を、乱数、または灰色（0.5）に少し雑音を足したもので始める。
   - `x` と決めた位置で誤差を計算し、全パラメータの勾配を出す。
   - 送られてきた勾配との差の二乗の合計を、小さくしたい値とする。
   - L-BFGS（曲がり具合も使う、収束の速い最適化の方法）で `x` を直す。
   - 計算は倍精度（64 ビットの小数）で行う。単精度だと、差が小さくなったところで止まりやすい。
   - 最大 6 回、始める絵を変えて試し、差が `1e-9` を切ったらそこで終える。切らなければ、いちばん差が小さいものを採る。
4. **結果を確かめる。** 10 枚とも差は `1.5e-7` 以下。復元した絵の値は、ほぼ 0〜1 に収まった（元の絵の値の範囲と同じ）。うまく復元できた印。
5. **並べる。** 位置 0〜9 の順に、32×32 の切れ端を横に並べる。320×32 の 1 枚の絵になり、文字が読める。
6. **読む。** `gr4d13nts_n3v3r_f0rg3t`。紛らわしい文字は拡大して確かめた。
   - 5 文字目は数字の `1`（上から下まで同じ高さで、下に横棒がある。小文字の l ではない）。
   - `f0rg3t` の `0` は、中に点があるのでゼロ。

## スクリプトの要点と実行結果

スクリプト:

- `dlg.py` … 位置を決め、絵を復元して `recon.npz` に保存する
- `stitch.py` … 位置の順に横に並べて `row.png` に保存する

`dlg.py` の要点:

```python
G=load(n); lab=int(torch.argmin(G[7]))        # バイアスの勾配で唯一負の場所 = 位置
...
opt=torch.optim.LBFGS([x],lr=1,max_iter=20,history_size=100,line_search_fn='strong_wolfe')
def closure():
    opt.zero_grad()
    loss=F.cross_entropy(fwdp(x),torch.tensor([lab]))
    g=torch.autograd.grad(loss,Wp,create_graph=True)      # 勾配を、さらに微分できる形で出す
    d=sum(((a-b)**2).sum() for a,b in zip(g,G))           # 送られてきた勾配との差
    d.backward(); return d
```

実行結果（`dlg.py 6`。約 1 分、CPU だけ）:

```
1027c4d1 label 5 loss 2.183447601593504e-08 range -0.0010340945403238845 1.0020884908478205
1e2feb89 label 7 loss 1.4175679012389166e-08 range -0.00010062281381856262 1.0010061468906586
2265b1f5 label 0 loss 2.508290024093242e-08 range -9.283297340502048e-05 1.0024558987645356
414c343c label 6 loss 2.7094585874701304e-08 range -0.0034654666249959807 1.0018719648018037
7ed4d57b label 8 loss 2.045546375234699e-08 range -0.0006595028235362723 1.0018149590007035
91b7584a label 1 loss 2.6664576238008537e-08 range -0.000506507834253266 1.0028021012472845
c2ce6f44 label 9 loss 1.8870335289460216e-08 range -0.00013866507621275388 1.0013487338498457
c386bbc4 label 4 loss 1.5240265240548772e-07 range -0.003716226782347236 1.0173368171718657
cd613e30 label 3 loss 2.0178768056972846e-08 range -0.0005501559056104995 1.001509242037383
d8f16adf label 2 loss 1.413345927722932e-08 range -0.00016504997632757002 1.0007719738263772
```

復元した 10 枚を位置の順に横に並べた絵（320×32）は、4 倍に拡大した `row.png` として保存し、そこから文字を読んだ。

## つまずいた点・学び

- 並べ方は、横 10 枚と、5 枚 × 2 段の両方を作って見比べた。どちらでも同じ文字が同じ順で読める。横 10 枚なら 1 行の文になる。
- ファイル名は乱数なので、どの update が何番目かは名前からは分からない。最後の層のバイアスの勾配の符号だけで決まる。ここが BRIEF の 2 つ目の問い（交差エントロピーが最後の層に何をするか）の答え。
- 最後の層の重みの勾配は「（確率 − 正解）× 直前の層の出力」なので、割り算で直前の層の出力（768 個）がそのまま出る。そこから畳み込みを逆にたどる解き方も考えたが、2 層目より前は式の数が足りない。勾配を合わせる探し方のほうが手数が少なかった。
- 倍精度で計算し、始める絵を複数試す形にしたので、今回は 10 枚とも収束した。差が大きいまま止まる切れ端が出たら、始める絵の種を増やすのが先。
- `.pt` は pickle を含む。出どころの分からないファイルは `torch.load` せず、生の数値だけを読むのが安全。形は `pickletools` の表示で確かめられる。
- 「絵は共有していない、勾配だけ」は、1 枚ずつ計算した勾配では守りにならない。
