---
title: "bincode-next 3.1.1 のメモリ安全の問題 3 件を Miri で見つけた記録"
slug: bincode-next-soundness-bugs
date: 2027-01-02
kind: writeup
field: security
summary: "Rust のシリアライズ用クレート bincode-next 3.1.1 で、unsafe を書いていない利用者のコードから未定義動作に届く問題を 3 件報告した。範囲外のポインタ計算、範囲外の読み取り、初期化していないメモリの受け渡し。3.1.2 で修正済み。"
comment: "速くするための unsafe は、だいたい「相手が約束を守る」前提で書かれている。その約束がどこにも書いてないことがあるんだよね。報告から 1 日かからず直ったのもすごい。"
draft: true
status: "📝 下書き"
---

bincode-next は、Rust の値とバイト列を変換するクレートである。3.1.1 には、利用者が `unsafe` を一切書いていなくても未定義動作（コンパイラが結果を何も保証しない状態）に届く問題が 3 件あった。

- 対象: bincode-next 3.1.1
- 修正版: 3.1.2（2026-11-13）
- CVE 番号: まだ付いていない（2027-01-02 時点）

| 告知 | 内容 | 入力だけで届くか | 深刻度 |
|---|---|---|---|
| [GHSA-ch5h-p749-f3m6](https://github.com/Apich-Organization/bincode/security/advisories/GHSA-ch5h-p749-f3m6) | 範囲外のポインタ計算（x86_64 のみ） | 届く | Medium |
| [GHSA-92qw-4j26-qrgp](https://github.com/Apich-Organization/bincode/security/advisories/GHSA-92qw-4j26-qrgp) | 範囲外の読み取り | 入力と、自作の `Reader` が必要 | High |
| [GHSA-mgmj-p8px-8486](https://github.com/Apich-Organization/bincode/security/advisories/GHSA-mgmj-p8px-8486) | 初期化していないメモリの受け渡し | 自作の `Reader` か `io::Read` が必要 | High |

## 安全なコードから届くなら、クレートの側の欠陥になる

Rust では、`unsafe` を使わないコードは未定義動作を起こさないことになっている。この約束は、`unsafe` を含むライブラリが「安全な使い方なら、どう使われても壊れない」ように作られていて初めて成り立つ。安全な使い方から未定義動作に届くなら、利用者ではなくライブラリの側を直す必要がある。

確認には Miri を使った。Miri は Rust のプログラムを 1 命令ずつ解釈しながら、範囲外の参照や初期化していない値の読み取りを検出する道具である。普通に実行すると何も起きないように見える問題も見つけられる。

## 1. 先読みのヒントが、確保した範囲を越える

整数の `Vec` を読み取る処理には、次のデータを早めにキャッシュへ載せるよう CPU に頼む「プリフェッチ」が入っている。x86_64 用のコードは、64 バイト先の位置を、残りの長さを見ずに計算していた。

```rust
if j % 8 == 0 {
    core::arch::x86_64::_mm_prefetch(
        reader.slice.as_ptr().add(64).cast::<i8>(),
        // ...
```

プリフェッチはメモリの中身を読まないので、無害に見える。しかし Rust では、確保した範囲（末尾の次の位置まで）を越えるポインタを `add` で計算した時点で未定義動作になる。

10 バイトの入力で届く。

```rust
let bytes: Vec<u8> = vec![1, 0, 0, 0, 0, 0, 0, 0, 0, 0];
let (v, _): (Vec<u64>, usize) =
    bincode_next::borrow_decode_from_slice(&bytes, config::standard()).unwrap();
```

```
error: Undefined Behavior: in-bounds pointer arithmetic failed: attempting to offset
pointer by 64 bytes, but got alloc39789+0x1 which is only 9 bytes from the end of the allocation
```

同じマクロの aarch64 用のコードには `reader.slice.len() > 64` の確認があり、x86_64 用だけ抜けていた。このため Apple シリコンの Mac でそのまま試すと、何も検出されない。Miri で `--target x86_64-unknown-linux-gnu` を指定して確かめた。

実際にメモリが壊れることは確認していない。今の CPU とコンパイラでは、おそらく害は出ない。

## 2. 「n バイトください」の返事の長さを確かめていない

`Reader` は、データの読み取り元を表すトレイトで、利用者が自由に実装できる。その `peek_read(n)` は、先の n バイトを消費せずに見せるメソッドである。

可変長の整数を読む処理は、返ってきたスライスが必ず n バイトあるものとして読んでいた。

```rust
if let Some(bytes) = read.peek_read(9) {
    let b = unsafe { *bytes.as_ptr() };
    // ... 目印のバイトなら、続く 8 バイトを read_unaligned で読む
```

3.1.1 の `peek_read` の説明には、ちょうど n バイトを返すとは書かれていない。残りが少ないときに「手元にある分だけ」を返す実装は、自然に書ける。

```rust
fn peek_read(&mut self, n: usize) -> Option<&[u8]> {
    let end = (self.pos + n).min(self.buf.len());
    Some(&self.buf[self.pos..end])
}
```

この `Reader` に、8 バイトの整数が続くことを示す目印 `253` だけの入力を渡すと、1 バイトの領域の外を 8 バイト読む。

```
error: Undefined Behavior: memory access failed: attempting to access 8 bytes,
but got alloc43175+0x1 which is at or beyond the end of the allocation of size 1 byte
```

この問題のテストは、Miri を使わずに実行しても SIGSEGV で落ちた。読んだ値はデコードの結果として返るので、条件によっては隣のメモリの中身が漏れる可能性がある。

bincode-next に付属する `Reader` は足りないときに `None` を返すため、この問題は起きない。影響を受けるのは、短いスライスを返す `Reader` を自作している場合である。そのような公開クレートが実在するかは調べていない。

## 3. 初期化していないメモリを、利用者に渡している

`Vec<u8>`・`String`・`[u8; N]` を読むとき、3.1.1 は領域を確保し、初期化しないまま `&mut [u8]` として利用者の `Reader::read` に渡していた。

受け取った側が先に中身を見ると、初期化していないメモリを読むことになる。

```rust
fn read(&mut self, bytes: &mut [u8]) -> Result<(), DecodeError> {
    for b in bytes.iter() {          // 書き込む前に中身を見る
        if *b == 0xAA { self.observed += 1; }
    }
    // このあと、全部のバイトを正しく埋める
```

```
error: Undefined Behavior: reading memory at alloc43152[0x0..0x1], but memory is uninitialized
```

この実装は、渡された領域を最後まで埋めるという約束を守っている。標準ライブラリの `io::Read` の説明でも、領域を初期化しておくのは呼び出す側の責任とされている。

元になった bincode 2.0.1 は `vec![0u8; len]` で 0 を埋めてから渡していた。bincode-next で省いた初期化が、そのまま欠陥になったと考えられる。

攻撃者が送るデータだけでは、この問題には届かない。

## 修正: 相手の実装を信用しない形に変えた

3.1.2 の変更は次のとおり。

- **1 件目**: x86_64 用のコードにも `reader.slice.len() > 64` の確認を入れた。
- **2 件目**: `read.peek_read(9).filter(|b| b.len() >= 9)` のように、返ってきた長さを確かめてから使う。
- **3 件目**: `read_uninit` という関数にまとめた。`peek_read` で見えたデータをコピーするか、見えなければ 0 で埋めてから利用者に渡す。`Reader::read` の説明にも、渡す領域は初期化済みだと書き加えた。

## 経過

日付と時刻は日本時間。

| 日時 | できごと |
|---|---|
| 2026-11-13 1:03 | SECURITY.md の宛先にメールで報告 |
| 2026-11-13 15:31 | 開発元が 3 件とも確認したと返信 |
| 2026-11-14 0:20 | 修正版 3.1.2 とともに告知を公開 |

報告から公開まで 1 日かかっていない。

## 学び

- 安全なトレイトの実装を、`unsafe` の前提にするわけにはいかない。利用者は説明に書かれていない約束を知らないし、守らなくてもコンパイラは止めない。長さの確認は、受け取る側に置く必要がある。
- 同じ処理が CPU ごとに分かれているときは、並べて比べるとよい。1 件目は、片方にある確認がもう片方にない、という差から見つかった。
- 手元の CPU で問題が出なくても、別の CPU 向けのコードは動いていない。Miri は対象の CPU を切り替えて試せる。
