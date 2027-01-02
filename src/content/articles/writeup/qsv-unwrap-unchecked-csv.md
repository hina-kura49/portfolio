---
title: "列の足りない CSV で qsv が未定義動作になる問題（GHSA-7qmm-8x89-3xwr）"
slug: qsv-unwrap-unchecked-csv
date: 2027-01-02
kind: writeup
field: security
summary: "CSV を扱う道具 qsv の stats と frequency が、列の数がそろわない CSV で未定義動作になる問題。「行は必ず読める」と決めつけた unwrap_unchecked が原因。報告した時点で、最新版ではすでに直っていた。24.0.0 で修正済み。"
comment: "古い版を見て報告したら、とっくに直ってた。それでも告知として出してくれた開発元に感謝。最新版を先に見る、これは自分への戒め。"
draft: true
status: "📝 下書き"
---

qsv は、Rust で書かれた CSV の集計・加工の道具である。`qsv stats` と `qsv frequency` に、列の数がそろわない CSV を渡すと、未定義動作（コンパイラが結果を何も保証しない状態）になる問題があった。

- 対象: 24.0.0 より前
- 修正版: 24.0.0（2026-10-05）
- 深刻度: Medium
- 分類: CWE-758（未定義の動作への依存）
- 告知: [GHSA-7qmm-8x89-3xwr](https://github.com/dathere/qsv/security/advisories/GHSA-7qmm-8x89-3xwr)
- CVE 番号: まだ付いていない（2027-01-02 時点）

この問題は、私が報告する前に、開発者が自分で見つけて直していた。告知は、古い版の利用者に更新を促すために公開されたものである。

## 原因: 「行は必ず読める」という思い込み

`stats` は、CSV を 1 行ずつ取り出して集計する。16.1.0 の処理は次のとおり。

```rust
for row in it {
    // safety: we know the row is Ok because we're using an iterator
    // Note that `stats` assumes a valid CSV, so we don't check for CSV errors
    // in this performance-critical path
    let row_result: csv::ByteRecord = unsafe { row.unwrap_unchecked() };
```

`row` の型は `Result` で、読み取りに成功した行か、エラーのどちらかが入っている。`unwrap_unchecked()` は、成功したと決めつけて中身を取り出す。中身がエラーだった場合の動作は定義されていない。

コメントは「イテレータから来ているので `Ok` だと分かる」と説明している。しかしイテレータが保証するのは、次の要素があることだけである。その要素が `Ok` かどうかは、ファイルの中身で決まる。

qsv の設定では、列の数のずれを許す `flexible` が初期状態で `false` になっている。この場合、見出しと列の数が違う行があると、`csv` クレートは `Err(UnequalLengths)` を返す。**特別な指定をしなくても、1 行ずれた CSV を渡すだけで前提が崩れる。**

`frequency` にも、同じ書き方が 2 か所あった。

## 再現: 同じ処理を小さく切り出して Miri にかけた

16.1.0 の qsv 全体は、手元でビルドできなかった。そこで、同じ `csv` クレートを使い、問題の処理だけを切り出した。

```rust
let mut rdr = csv::ReaderBuilder::new()
    .flexible(false)
    .from_reader(&b"a,b,c\n1,2\n"[..]);
for row in rdr.byte_records() {
    let _rec: csv::ByteRecord = unsafe { row.unwrap_unchecked() };
}
```

見出しは 3 列、次の行は 2 列である。まず `unsafe` を使わないテストで、この行が本当に `Err` になることを確かめた。次に、未定義動作を検出する道具 Miri で上のコードを動かした。

```
error: Undefined Behavior: entering unreachable code
```

実際の qsv で何が起きるかは、開発者が書いた [issue #4611](https://github.com/dathere/qsv/issues/4611) に詳しい。配布されている版では、`stats` は SIGTRAP、`frequency` は SIGSEGV で、メッセージを何も出さずに終了したという。

## 影響: 他人から受け取った CSV を集計する場面

列のずれた CSV は珍しくない。悪意がなくても、表計算ソフトからの書き出しや手作業の編集で生まれる。

qsv をほかの処理に組み込んでいる場合は、ファイルの中身だけで処理を止められる。確認されているのは異常終了までで、任意のコードの実行や情報の漏えいは確認していない。

すぐに更新できないときは、先に列の数をそろえる方法が告知に載っている。

```sh
qsv fixlengths input.csv -o fixed.csv
```

## 修正: 最初のエラーで止まり、内容を表示する

24.0.0 では、読み取りのエラーが出た時点で処理を止め、その内容を表示するようになった（[#4614](https://github.com/dathere/qsv/pull/4614)）。

## 経過

日付は日本時間。

| 日付 | できごと |
|---|---|
| 2026-02-16 | 私が調べた 16.1.0 の公開日 |
| 2026-09-16 | 開発者が自分で気づき、issue #4611 を作成 |
| 2026-10-05 | 修正の入った 24.0.0 を公開 |
| 2026-11-13 | 私が 16.1.0 について報告 |
| 2026-11-23 | 開発元が告知を公開 |

最初は SECURITY.md に書かれたアドレスへメールを送ったが、宛先が見つからずに戻ってきた。GitHub の非公開の窓口から出し直し、開発元は古いアドレスを廃止した。

## 学び

- 報告の前に、最新版のコードと既存の issue を見る。今回は、手元にあった 16.1.0 だけを調べていた。最新版を開いていれば、すでに直っていると分かった。
- `unsafe` の横にある「安全な理由」のコメントは、調べる入口になる。理由の文をそのまま疑い、崩れる入力があるかを探せばよい。
- `unwrap_unchecked` を使ってよいのは、そのすぐ手前で成功を確かめてある場合に限られる。外から来るファイルの中身は、その根拠にならない。
