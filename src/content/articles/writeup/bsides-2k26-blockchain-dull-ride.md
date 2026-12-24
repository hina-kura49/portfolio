---
title: "タクシー数 1729 で答えを当てる｜BSides Algiers 2k26 Dull Ride writeup"
slug: bsides-2k26-blockchain-dull-ride
date: 2026-12-19
kind: writeup
field: security
summary: "ハッシュだけが書かれた「答えの数」を当てるコントラクトの問題。答えはタクシー数の 1729。起動前の計算問題（proof of work）を Python で解き、guess(1729) を送ってフラグをもらうまでの記録。"
comment: "答えがタクシー数の 1729 なの、ちょっとニヤッとした。コントラクトより、起動前の計算問題のほうが手間だったかも。"
draft: true
status: "⏳ 2026/12/31 公開予定"
queue: 9
---

BSides Algiers 2k26 CTF の blockchain の問題「Dull Ride」の writeup。答えは有名な数で、手間がかかるのはチェーンを起動して呼び出しを送るまでの手続きのほう。

> If you don't solve this challenge, I won't author blockchain challenges anymore.

- 接続先: `https://blockchain-dull-ride.challenges.bsides.shellmates.club/`（ここで自分専用のチェーンを起動する）
- 配布物: `DullRide.sol`・`Setup.sol`
- タグ: mathematics, very-easy
- フラグ: `shellmates{r4m4nuj4n_w0uld_b3_pr0ud}`

## 最初に見たもの

```solidity
/// I am the smallest number that can be written as the sum of
/// two positive cubes in two different ways.
contract Guess {
    // keccak256(abi.encode(<the number>)), so the source doesn't give it away
    bytes32 private constant ANSWER =
        0x76771c02f9df833c35efe606b1301d192e9d94d2e76a17acdf31b47424f1a210;
    bool public solved;

    function guess(uint256 n) external {
        require(keccak256(abi.encode(n)) == ANSWER, "nope");
        solved = true;
    }
}
```

`Setup.isSolved()` は `guessContract.solved()` を返すだけ。

## 見立て

「2 つの正の立方数の和として 2 通りに書ける最小の数」は、有名な 1729（1³+12³ = 9³+10³）。題名の Dull Ride は、ハーディがラマヌジャンを見舞ったときのタクシーの番号の逸話から。

手元で確かめると、`keccak256(abi.encode(1729))` は `ANSWER` と一致した。

```
76771c02f9df833c35efe606b1301d192e9d94d2e76a17acdf31b47424f1a210
```

あとは `guess(1729)` を送るだけ。手間がかかるのは、チェーンを起動するまでの手続きのほう。

## 解き方

### 1. 起動前の計算問題（proof of work）を解く

入口のページのスクリプトを読むと、流れは次のとおり。

- `GET /challenge` → `{"challenge":"s.AAAnEA==.<乱数>"}`
- 解を `POST /solution` に `{"solution":"s.<解>"}` で送る
- `POST /launch` で起動、`GET /data` で接続情報、解けたら `GET /flag`

`challenge` は redpwn の pow の形式。`s.` の次が難しさ（`AAAnEA==` = 10000）、その次が初期値。解き方は「p = 2^1279−1 のもとで、x ← x^(2^1277) mod p をしてから最下位ビットを反転」を 10000 回繰り返すだけ。配布されている `curl … | sh` の解答プログラムは使わず、Python で書いた。

```python
MOD=(1<<1279)-1; EXP=1<<1277
def solve(ch):
    _,d,x=ch.split('.')
    d=int.from_bytes(base64.b64decode(d),'big'); x=int.from_bytes(base64.b64decode(x),'big')
    for _ in range(d):
        x=pow(x,EXP,MOD)^1
    return 's.'+base64.b64encode(x.to_bytes((x.bit_length()+7)//8,'big')).decode()
```

`/solution` の応答は `{"message":"Challenge solved successfully"}`。

### 2. 起動して接続情報をもらう

`POST /launch` の応答に、RPC の URL（`{ORIGIN}/<uuid>?token=…`）、秘密鍵、`Setup` の番地、自分の財布の番地が入っている。チェーンは 30 分で消える。

### 3. `guess(1729)` を送る

1. `Setup.guessContract()` を呼んで `Guess` の番地を得る。
2. `guess(uint256)` のセレクタ（関数名のハッシュの先頭 4 バイト）に、1729 を 32 バイトにしたものを付けて送る。
3. `Setup.isSolved()` が 1 になったのを確かめる。
4. `GET /flag` でフラグをもらう（`POST` は 405 になる）。

## スクリプトの要点と実行結果

```python
g = Web3.to_checksum_address('0x' + w3.eth.call({'to': setup, 'data': Web3.keccak(text='guessContract()')[:4]}).hex()[-40:])
tx = {'to': g, 'data': Web3.keccak(text='guess(uint256)')[:4] + (1729).to_bytes(32, 'big'),
      'gas': 200000, 'gasPrice': w3.eth.gas_price,
      'nonce': w3.eth.get_transaction_count(acct.address), 'chainId': w3.eth.chain_id}
h = w3.eth.send_raw_transaction(acct.sign_transaction(tx).raw_transaction)
```

```
chain 31337 bal 1000000000000000000
76771c02f9df833c35efe606b1301d192e9d94d2e76a17acdf31b47424f1a210
1
solved 0000000000000000000000000000000000000000000000000000000000000001
{"flag":"shellmates{r4m4nuj4n_w0uld_b3_pr0ud}","message":"Congratulations!","success":true}
```

使ったスクリプトは 3 つ。

- `pow.py`: 計算問題を解く
- `launch.sh`: 計算問題 → 起動 → 接続情報の保存までをまとめたもの（引数はホスト名の先頭部分）
- `dull.py`: 上の送信

`web3` は Python の仮想環境（venv）に入れた。

## つまずいた点・学び

- 計算問題の解を 1 回目は弾かれた（`Challenge verification failed`）。シェルの 1 行に詰め込んだせいで解が空のまま送られていた。ファイルに書き出してから送る形に直して通った。
- `private` と書いた定数も、ソースやチェーンからは読める。ここではハッシュなので答えは隠れているが、答えが有名な数なら意味がない。
- solc や foundry が無くても、セレクタと引数を手で組めば呼び出しは送れる。
