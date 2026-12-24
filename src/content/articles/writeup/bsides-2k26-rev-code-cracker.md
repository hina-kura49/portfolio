---
title: "asar の JS を読む｜BSides Algiers 2k26 CodeCracker writeup"
slug: bsides-2k26-rev-code-cracker
date: 2026-12-19
kind: writeup
field: security
summary: "Electron 製の金庫アプリの問題。AppImage を起動せずに squashfs と app.asar を取り出し、JavaScript の 3 桁の番号による XOR を逆算してフラグを出すまでの記録。"
comment: "Electron のアプリは、起動しなくても asar を開けば JS がそのまま読める。中身が丸見えなのは作る側として気をつけたい。"
draft: true
status: "⏳ 2027/01/08 公開予定"
queue: 20
---

BSides Algiers 2k26 CTF の warmup（reverse） の問題「CodeCracker」の writeup。Electron のアプリを起動せずに中の JavaScript を取り出し、金庫の番号を逆算する。

> Welcome to the crew, Rockey. You said you could crack any safe. Let's see you prove it.
>
> Download both parts, then join them with `cat CodeCracker.part-00 CodeCracker.part-01 > CodeCracker.AppImage` before launching the AppImage.

- 接続先: なし（手元で完結）
- 配布物: `CodeCracker.part-00`（80MB）・`CodeCracker.part-01`（約 40MB）。つなぐと Linux x86-64 用の AppImage になる
- タグ: electron, reverse, warmup
- フラグ: `shellmates{w3lc0m3_t0_th3_cr3w_r00k13}`

## 最初に見たもの

問題文どおりに 2 つをつなぐ。

```
$ cat CodeCracker.part-00 CodeCracker.part-01 > CodeCracker.AppImage
$ file CodeCracker.AppImage
ELF 64-bit LSB executable, x86-64, version 1 (SYSV), dynamically linked, ... stripped
```

AppImage は「起動用の小さな ELF」の後ろに「squashfs（圧縮したファイル置き場）」をそのままつないだ形式。Linux で起動しなくても、squashfs の始まる位置さえ分かれば中身を取り出せる。手元は macOS なので、この方法で進めた。

## 見立て

- タグが `electron` なので、アプリの本体は JavaScript。Electron のアプリは `resources/app.asar` という書庫にソースがまとまっている。
- warmup なので、難読化なしで JS を読めば済むはず。

## 解き方

### 1. squashfs の始まる位置を求める

ELF はセクション表（セクションの一覧）がファイルの最後に置かれる。だから「セクション表の終わり」が ELF の終わりで、そこから squashfs が始まる。位置は ELF ヘッダーの 3 つの値から計算できる。

```python
import sys, struct
d = open(sys.argv[1], 'rb').read(64)
shoff = struct.unpack('<Q', d[0x28:0x30])[0]            # e_shoff: セクション表の位置
shentsize, shnum = struct.unpack('<HH', d[0x3a:0x3e])   # 1 件の大きさと件数
print(shoff + shentsize * shnum)
```

```
188392
```

### 2. 中身を取り出す

```
$ unsquashfs -o 188392 -d extracted CodeCracker.AppImage
$ ls extracted/resources
app.asar
```

### 3. `app.asar` を展開する

asar は「先頭に JSON の目次、その後ろにファイルを並べただけ」の形式。先頭 16 バイトに 4 つの数（3 つ目までがヘッダーの大きさ、4 つ目が JSON の長さ）があり、ファイルの中身は `8 + (2 つ目の数)` の位置から始まる。短い Python で展開した（`npx @electron/asar extract` でも同じ）。

```python
f = open(src, 'rb')
_, hs, _, jl = struct.unpack('<IIII', f.read(16))
hdr = json.loads(f.read(jl)); base = 8 + hs
# 目次をたどり、各ファイルを base + offset から size バイト読む
```

`node_modules` 以外で出てきたのはこれだけ。

```
236    package.json
1763   src/index.html
1231   src/main.js
4319   src/renderer.js
4876   src/styles.css
```

### 4. `renderer.js` を読む

金庫の判定は次の部分だけ。

```js
const sealedFlag = [
  0x47, 0x5a, 0x55, 0x58, 0x5e, 0x5d, 0x55, 0x46,
  ...
];

function decodeFlag(code) {
  const bytes = sealedFlag.map((byte, i) => byte ^ code.charCodeAt(i % code.length));
  return String.fromCharCode(...bytes);
}

function pullHandle() {
  const code = inputs.map((input) => input.value).join('');   // 3 つのダイヤルの数字
  const contents = decodeFlag(code);
  if (!contents.startsWith('she')) { /* Locked */ return; }
  flag.textContent = contents;
}
```

- 3 桁の番号を**文字として**（`'4'` = 0x34 など）繰り返し XOR するだけ。
- 結果が `she` で始まれば開く。

### 5. 番号を出す

方法は 2 つある。

- **逆算**: 先頭 3 文字が `she` と分かっているので、`0x47 ^ 's' = 0x34 = '4'`、`0x5a ^ 'h' = 0x32 = '2'`、`0x55 ^ 'e' = 0x30 = '0'`。番号は `420`。
- **総当たり**: 000〜999 の 1000 通りを全部試す。

総当たりの結果（`she` で始まるのは 1 つだけ）:

```python
for c in range(1000):
    k = '%03d' % c
    t = ''.join(chr(b ^ ord(k[i % 3])) for i, b in enumerate(s))
    if t.startswith('she'): print(k, t)
```

```
420 shellmates{w3lc0m3_t0_th3_cr3w_r00k13}
```

## つまずいた点・学び

- AppImage は起動しなくてよい。ELF の終わり（`e_shoff + e_shentsize * e_shnum`）を求めて `unsquashfs -o` で取り出せる。Linux が手元に無くても進められる。
- Electron の問題は、まず `app.asar` を展開して JS を読む。
- 「鍵が短い繰り返し XOR」で「平文の先頭が分かっている」なら、鍵は逆算で一発で出る。フラグの形式（`shellmates{`）そのものが手がかりになる。
- 配布ファイルは 2 つに分かれて 120MB あるが、読むべきところは 4KB の JS 1 つだった。大きさに惑わされない。
