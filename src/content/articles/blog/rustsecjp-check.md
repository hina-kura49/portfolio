---
title: "Cargo.lock を読んで、危ない crate をプルリクエストで知らせる RustSecJP check"
slug: rustsecjp-check
date: 2026-12-20
kind: blog
field: security
summary: "Rust の依存の一覧（Cargo.lock）を読み、悪意のある crate・既知の脆弱性・名前の似た crate を、プルリクエストのコメントで日本語で知らせる道具 RustSecJP check の紹介です。"
comment: "依存の中に何が紛れ込んでるか、PR のたびに目で追うのは無理がある。日本語で教えてくれるだけで、読む気になるかどうかが全然違う。"
draft: true
status: "✍️ 書きかけ（書き終えると順番が来ます）"
queue: 16
---

RustSecJP check は、Rust のプロジェクトの `Cargo.lock`（依存している crate と版の一覧）を読み、問題のある crate が入っていないかを調べる道具です。結果はプルリクエストのコメントに日本語で出ます。GitHub Action としても、手元のコマンド `rustsecjp-check` としても使えます。

[RustSecJP/check（GitHub）](https://github.com/RustSecJP/check)

## 作ったきっかけ

<!-- ここは自分の言葉で書く: なぜ作ったか、どんな場面で困っていたか -->

## できること

`Cargo.lock` に載っている crate を、次の 4 つの観点で調べます。

- **悪意のある crate**: マルウェアを含むとして crates.io から削除された crate と、[RustSecJP/incidents](https://rustsecjp.github.io/incidents/) に記録された乗っ取りの版。
- **脆弱性**: 既知の助言（RUSTSEC / GHSA / CVE の番号つき）と、直った版。
- **保守されていない・健全でない crate**: 参考情報としての助言。
- **名前の似た crate**: 人気の crate と 1 文字違い、`-rs` を足したもの、`-` と `_` を入れ替えたもの。これは手がかりであって、判定ではありません。

RUSTSEC の助言に日本語訳があるときは、報告からその訳へリンクします。`--format json` を付けると、機械で読める形の報告になります。

## 使い方

GitHub Action として使うときは、リポジトリに `.github/workflows/rustsecjp-check.yml` を置きます。

```yaml
name: RustSecJP check
on:
  pull_request:
    paths: ["**/Cargo.lock", "**/Cargo.toml"]
permissions:
  contents: read        # read Cargo.lock through the API
  pull-requests: write  # post the result as a comment
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: RustSecJP/check@v1
        with:
          fail-on: malicious   # malicious | vulnerability | never
```

`actions/checkout` も Rust のツールチェーンも要りません。`Cargo.lock` に触れるプルリクエストのたびに、コメントを 1 つだけ付け、あとの push ではそのコメントを更新します。`fail-on` に当てはまるとジョブが失敗するので、マージの必須チェックにできます。

手元で動かすときは、[リリースのページ](https://github.com/RustSecJP/check/releases/latest)から自分の OS 用のファイルを取るか、Rust 1.88 以降でビルドします。

```sh
cargo install --locked --git https://github.com/RustSecJP/check
```

```sh
cd your-rust-project
rustsecjp-check                                    # every Cargo.lock below here
rustsecjp-check --fail-on vulnerability            # exit 1 on malicious or vulnerable crates
rustsecjp-check --format json --output report.json
```

終了コードは、`0` が該当なし、`1` が `--fail-on` に該当、`2` が確認を終えられなかった（通信の失敗など）です。

## しくみ

- **何もビルドせず、何も実行しません。** `Cargo.lock` は文字として読むだけです。プルリクエストでは、先頭のコミットの `Cargo.lock` を GitHub の API から取ります。そのため、フォークから来た `build.rs` やスクリプトが動くことはありません。
- **データの出どころ。** 悪意のある crate・脆弱性・参考情報は [OSV](https://osv.dev)（脆弱性のデータベース）に問い合わせます。乗っ取りなどの記録は RustSecJP/incidents を実行のたびに取ってきて、メモリの上で読みます。
- **外に出るのは名前と版だけ。** OSV に送るのは crates.io の crate の名前と版です。ソースコード、ファイルのパス、git や path の依存、非公開レジストリの名前は送りません。
- **似た名前の調べ方。** crates.io のダウンロード数の上位 1,000 個の名前をバイナリに埋め込み、5 文字以上の人気の名前から 1 回の編集（足す・消す・置き換える・隣どうしを入れ替える）で届く名前を報告します。`sha1` と `sha2` のような数字だけの違いは無視します。
- **Action が使うバイナリの確認。** Action は自分の版に合うリリースのバイナリを取り、`SHA256SUMS` と照らします。違っていれば止まります。
- Rust で書かれています。もとの Python 版（v0.1.0）が同じテストデータで出した報告を `tests/golden/` に置き、時刻と道具の版を除いて 1 バイトも違わないことをテストで確かめています。

## 注意と今後

- OSV にまだ載っていない問題は見つかりません。削除されたばかりの悪意のある crate は、助言が出るまでに数時間から数日かかることがあります。
- 判断は版の番号でします。同じ版で中身の違うファイルは見分けられません。
- 似た名前はおおまかな手がかりです。正当な crate が出ることも、見落とすこともあります。
- `Cargo.lock` のないプロジェクトは調べられません。
- crate のコード（`build.rs` や proc-macro の中身）は読みません。
- 調べるのは crates.io の crate だけです。git や path の依存、ほかのレジストリの crate は「未確認」として一覧に出ます。
- フォークからのプルリクエストでは、GitHub が渡すトークンが読み取り専用のため、コメントが付かないことがあります。結果はジョブの要約には出ます。

ライセンスは MIT か Apache-2.0 のどちらかを選べます。RustSecJP は Rust のセキュリティを扱う非公式の日本語のコミュニティで、Rust Project や Rust Foundation とは提携していません。
