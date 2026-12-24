---
title: "4 言語で動く 1 ファイルを書く｜BSides Algiers 2k26 Polyglot writeup"
slug: bsides-2k26-misc-polyglot
date: 2026-12-19
kind: writeup
field: security
summary: "同じ 1 つのファイルを python3・node・ruby・bash で実行し、それぞれに別の決まった出力をさせる問題。言語ごとの読み方の違いを使って、9 行のポリグロットを組み立てた記録。"
comment: "4 つの言語に同時に違うことをさせるの、パズルとして普通に楽しい。読み方の違いを一個ずつ探すのが好きなんだよね。"
draft: true
status: "⏳ 2027/01/20 公開予定"
queue: 35
---

BSides Algiers 2k26 CTF の misc の問題「Polyglot」の writeup。4 つの言語で同時に正しく動く 1 つのファイル（ポリグロット）を書く。

> You put "polyglot programmer" on your CV.
> Time to prove it.

- 接続先: 問題の画面の「Start Instance」でチーム専用のサーバーを起動する。`ncat --ssl-verify <ランダムな名前>-misc-polyglot.instances.bsides.shellmates.club 443`
- 配布物: `server.py`
- タグ: misc, polyglot
- フラグ: `shellmates{0n3_f1l3_f0ur_t0ngu3s_r34l_p0lygl0t}`

## 最初に見たもの

`server.py` の要点。

```python
MAX_SIZE = 4096
TIMEOUT = 3

LANGS = [
    ("python3", ["python3"], "reversed",  lambda t: t[::-1]),
    ("node",    ["node"],    "uppercase", lambda t: t.upper()),
    ("ruby",    ["ruby"],    "twice",     lambda t: t * 2),
    ("bash",    ["bash"],    "length",    lambda t: str(len(t))),
]
```

- サーバーは 16 文字の乱数の `token` を見せて、base64 にしたファイルを 1 つ受け取る（4096 バイトまで）。
- **同じ 1 つのファイル**を python3・node・ruby・bash の 4 つで順に実行し、標準入力に `token` を渡す。
- それぞれの出力が、逆順・大文字・2 回繰り返し・文字数、になっていれば合格。4 つとも合格でフラグが出る。
- 実行は `nobody` で、`stderr` は捨てられ、作業フォルダは `/tmp`、制限時間は 3 秒。出力は前後の空白を取ってから比べる。

## 見立て

穴を突く問題ではなく、4 つの言語で同時に正しい 1 ファイル（ポリグロット）を書く問題。

言語ごとに「どこまで読むか」が違うのを使う。

| 言語 | 読み方 | 使える性質 |
|---|---|---|
| python3 | ファイル全体を文法として読む | `"""…"""` で複数行を文字列にできる。`#` 以降は注釈 |
| node | ファイル全体を文法として読む | `//` 以降と `/* … */` は注釈 |
| ruby | `__END__` だけの行で読むのをやめる | `"#{式}"` は文字列の中の式を実行する |
| bash | 1 行ずつ読んで実行する | `"$(命令)"` は文字列の中の命令を実行する |

厳しいのは全体を読む python3 と node の 2 つ。ruby と bash は前半で仕事を済ませて、後半を読ませなければよい。

## 解き方

出来上がりのファイル（9 行）。

```
__END__=0;
"$(read t; echo echo ${#t} '&&' kill -9 $$ > /tmp/p$$; chmod +x /tmp/p$$; echo /tmp/p$$)";
"#{print STDIN.gets.chomp*2}";
__END__
1 // 1 ; """
console.log(require('fs').readFileSync(0,'utf8').trim().toUpperCase())
/* """
print(input()[::-1])
# */
```

### 1 行目 `__END__=0;`

4 つの言語すべてで「変数への代入」として通る。4 行目の `__END__` を、python3 と node で未定義の名前にしないための準備。ruby では `__END__=0` は「`__END__` だけの行」ではないので、ここでは止まらない。

### 2 行目（bash の仕事）

python3・node・ruby から見ると、ただの文字列が 1 つ置いてあるだけで何もしない。

bash は二重引用符の中の `$( … )` を実行する。中でやっていること:

1. `read t` で `token` を読む。
2. `echo <文字数> && kill -9 <自分の番号>` という 1 行を `/tmp/p<番号>` に書く。
3. 実行できるようにして、そのファイルの名前を出力する。

`$( … )` の出力（ファイルの名前）が行全体の値になるので、bash はそのファイルを命令として実行する。すると文字数が本当の標準出力に出て、続けて bash 自身を止める。止めるのは、後ろの行（bash にとっては壊れた行）を読ませないため。

### 3 行目（ruby の仕事）

ruby は `"#{ … }"` の中を実行する。`token` を読んで 2 回繰り返して出す。ほかの言語にはただの文字列。

### 4 行目 `__END__`

ruby はここで読むのをやめる。python3 と node にとっては、1 行目で 0 を入れた変数を置いただけの行。

### 5〜9 行目（node と python3 の仕事）

- node: `1 // 1 ; """` は「`1`、あとは注釈」。6 行目で `token` を大文字にして出す。7 行目の `/*` から 9 行目の `*/` までは注釈。
- python3: `1 // 1 ;` は割り算、`"""` から 7 行目の `"""` までは文字列。8 行目で `token` を逆順にして出す。9 行目は `#` で注釈。

### 送る

TLS でつなぎ、`file (base64):` が出たら base64 にしたファイルを 1 行で送る。

## スクリプトの要点と実行結果

手元での確認（`echo abc123xyz | <言語> poly2`）:

```
python3: zyx321cba
node: ABC123XYZ
ruby: abc123xyzabc123xyz
bash: 9
```

サーバーの応答:

```
  [v] python3  9ldhch6ustp7eite
  [v] node     ETIE7PTSU6HCHDL9
  [v] ruby     etie7ptsu6hchdl9etie7ptsu6hchdl9
  [v] bash     16

[+] Everyone understood you: shellmates{0n3_f1l3_f0ur_t0ngu3s_r34l_p0lygl0t}
```

- `poly2`: 通ったファイル（上の 9 行）
- `poly`: 1 回目（bash だけ落ちた版）
- `99_send.py`: TLS でつないで base64 を送り、応答を表示する（引数はホスト名とファイル）

## つまずいた点・学び

- **1 回目は bash だけ落ちた**（`expected '16', got ''`）。`$( … )` の中の出力は bash に取り込まれて外に出ないので、最初は `/proc/$$/fd/1`（親の標準出力）に直接書こうとした。手元の Mac には `/proc` が無く、代わりに標準エラーで試して通ったつもりになっていた。サーバーでは、その口は別の利用者（サーバー本体）が開いたパイプなので、`nobody` からは開けなかったとみられる。
- 直し方として、「出力したい命令を小さなファイルに書き、そのファイルの名前を `$( … )` の結果にして、bash に実行させる」形に変えた。これなら出力は本当の標準出力に出る。
- 手元と本番で環境が違う部分（`/proc`、実行する利用者、書ける場所）は、手元で代用して確かめても確認にならない。
- 2 行目に `\;` を使うと python3 が「知らないエスケープ」と警告するので、`'&&'` でつないだ。
- 4 つを一度に満たす 1 行を探すより、「全体を読む言語（python3・node）」と「途中でやめられる言語（ruby・bash）」に分けて考えると組み立てやすい。
