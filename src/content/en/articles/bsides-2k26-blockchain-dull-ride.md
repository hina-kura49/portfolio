---
title: "Taxicab number 1729 | BSides Algiers 2k26 Dull Ride writeup"
summary: "A contract challenge where you must guess a number that is stored only as a hash. The answer is the taxicab number 1729. A record of solving the proof of work in Python, sending guess(1729), and getting the flag."
comment: "The answer being 1729, the taxicab number, made me smile. The math puzzle before launch may have been more work than the contract."
---

A writeup of "Dull Ride", a blockchain challenge from BSides Algiers 2k26 CTF. The answer is a famous number. The real work is the procedure to launch the chain and send the call.

> If you don't solve this challenge, I won't author blockchain challenges anymore.

- Target: `https://blockchain-dull-ride.challenges.bsides.shellmates.club/` (you launch your own chain here)
- Files: `DullRide.sol`, `Setup.sol`
- Tags: mathematics, very-easy
- Flag: `shellmates{r4m4nuj4n_w0uld_b3_pr0ud}`

## First look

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

`Setup.isSolved()` just returns `guessContract.solved()`.

## Analysis

"The smallest number that can be written as the sum of two positive cubes in two different ways" is the famous 1729 (1³+12³ = 9³+10³). The title Dull Ride comes from the story of the taxi number when Hardy visited Ramanujan in the hospital.

I checked locally, and `keccak256(abi.encode(1729))` matched `ANSWER`.

```
76771c02f9df833c35efe606b1301d192e9d94d2e76a17acdf31b47424f1a210
```

All that is left is to send `guess(1729)`. The real work is the procedure to launch the chain.

## Solution

### 1. Solve the proof of work before launch

Reading the script on the entry page, the flow is as follows.

- `GET /challenge` → `{"challenge":"s.AAAnEA==.<random>"}`
- Send the solution to `POST /solution` as `{"solution":"s.<solution>"}`
- Launch with `POST /launch`, get connection info with `GET /data`, and once solved, `GET /flag`

`challenge` uses the redpwn pow format. After `s.` comes the difficulty (`AAAnEA==` = 10000), then the initial value. To solve it, repeat "x ← x^(2^1277) mod p with p = 2^1279−1, then flip the lowest bit" 10000 times. I did not use the provided `curl … | sh` solver and wrote it in Python instead.

```python
MOD=(1<<1279)-1; EXP=1<<1277
def solve(ch):
    _,d,x=ch.split('.')
    d=int.from_bytes(base64.b64decode(d),'big'); x=int.from_bytes(base64.b64decode(x),'big')
    for _ in range(d):
        x=pow(x,EXP,MOD)^1
    return 's.'+base64.b64encode(x.to_bytes((x.bit_length()+7)//8,'big')).decode()
```

The response from `/solution` is `{"message":"Challenge solved successfully"}`.

### 2. Launch and get the connection info

The response from `POST /launch` contains the RPC URL (`{ORIGIN}/<uuid>?token=…`), a private key, the `Setup` address, and your own wallet address. The chain is deleted after 30 minutes.

### 3. Send `guess(1729)`

1. Call `Setup.guessContract()` to get the `Guess` address.
2. Send the `guess(uint256)` selector (the first 4 bytes of the function name's hash) followed by 1729 as 32 bytes.
3. Check that `Setup.isSolved()` is now 1.
4. Get the flag with `GET /flag` (`POST` returns 405).

## Key parts of the script and the result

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

I used three scripts.

- `pow.py`: solves the proof of work
- `launch.sh`: runs proof of work → launch → saving the connection info in one go (the argument is the first part of the host name)
- `dull.py`: the transaction above

I installed `web3` in a Python virtual environment (venv).

## Pitfalls and takeaways

- The first proof-of-work solution was rejected (`Challenge verification failed`). I had crammed everything into one shell line, so an empty solution was sent. It passed once I wrote the solution to a file first and then sent it.
- A constant marked `private` can still be read from the source or the chain. Here it is a hash, so the answer is hidden. But if the answer is a famous number, that does not help.
- Even without solc or foundry, you can send a call by building the selector and arguments by hand.
