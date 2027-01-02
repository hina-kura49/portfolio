# h.kurashina Portfolio

Astro・React・TypeScript で作る個人サイトです。https://hkurashina.dev/ で公開しています。

- `/` … Home（実績・経歴・連絡先）
- `/products/` … つくったもの
- `/articles/` … 記事（News・Writeup・Blog・Interview・企業大解剖）

## 記事を書く

`src/content/articles/_template.md` を、種類のフォルダ（`writeup/`・`blog/`・`news/`・`interview/`・`company/`）に複製して、ファイル名をアドレスにしたい英数字（例: `ccbar-menubar.md`）に変えます。先頭の欄で題・日付・種類（`kind`）・分野（`field`）・要約を書きます。`draft: true` のあいだは `npm run dev` でだけ見え、公開されません。公開された記事が 1 本以上あると、上のタブに Articles が出ます。

## 公開待ちの列（1 日 1 本ずつ公開）とダッシュボード

列は 2 つ: Guides（`src/content/guides/`）と記事（`src/content/articles/`）。毎日 0 時（日本時間）に、それぞれの列の先頭が 1 本ずつ公開される（`.github/workflows/publish.yml`）。その日に公開済みのものがある列は出さない。

- 公開待ち: `draft: true` に `queue:` の番号が付いたもの。番号が小さいものから出る。編集画面では「公開待ちの順番」に数を入れる（最後なら 9999、次の日なら 0）。保存の後、自動で 1・2・3… に振り直される
- 下書き: `queue:` の無い `draft: true`
- `status:`（「⏳ 2026/12/22 公開予定」など）は編集画面の一覧に出すための欄で、`npm run queue -- plan` が書く。内容が変わるたびに自動で書き直される

```sh
npm run queue -- list                  # 列の順番と、それぞれが出る日
npm run queue -- add <ファイル名>       # 列の最後に足す
npm run queue -- add <ファイル名> --next  # 列の先頭に入れる（次の日に出る）
npm run queue -- remove <ファイル名>    # 列から外す（下書きに戻る）
```

ダッシュボードは `https://admin.hkurashina.dev/`。本数・これからの 14 日・週ごとの本数・列と下書きの一覧と、Google アナリティクスのページビュー・伸び（ブラウザで Google にログインして読む。設定は `src/data/dashboard.ts`）。

## ローカルで起動

Node.js 22.12以上とnpmを使用します。

```sh
git clone https://github.com/h-kurashina/portfolio.git
cd portfolio
npm ci
npm run dev
```

http://localhost:5173 を開いてください。ポートが使用中の場合、別のポートへ自動移動せず停止します。

## ビルドとテスト

```sh
npm run build
npx playwright install chromium
npm test
```

テスト用サーバーはPlaywrightが起動します。ローカルで起動済みの開発サーバーがある場合は再利用します。インストール済みのGoogle Chromeを使う場合は `PORTFOLIO_BROWSER_CHANNEL=chrome npm test` を実行してください。

GitHub Actionsでもビルドとブラウザテストを実行します。

## ページ

1 枚のページだけです（別のページは作らない）。上から、ヒーロー・脆弱性の報告実績・ペネトレーションテストの取引先・About と Now・Projects・Organizations・Open Source・Translate・Contact の順に並びます。右上で英語と日本語を切り替えられます（`?lang=ja` でも指定可）。文言は `src/data/home.ts` にまとめています。

## ロゴ・アイコンについて

`public/images/logos/` の企業・プロジェクトのロゴは、報告先や調査対象を示すためだけに使っています。商標は各社・各プロジェクトのものです。Meta・LINE・Supabase・Rust・C は [Simple Icons](https://simpleicons.org/)（CC0。`public/licenses/simple-icons-CC0.txt`）、Google の G は Wikimedia Commons、Codex は公式サイトのアプリのアイコン、OpenAI・APITable などは各組織の GitHub のアイコン、LinkAce はプロジェクトのロゴです。ロゴの無い個人のプロジェクトには、使っている言語（Rust・C）のロゴを付けています。

`public/images/clients/` は、ペネトレーションテストの取引先の各社サイトのアイコンです（各社の許可を得て掲載）。ドメインやサーバーなどの診断の中身は載せません。

`public/images/translate/` は、翻訳元の組織・作者の GitHub のアイコンです（翻訳元を示すためだけに使っています）。

## 編集画面（/admin/）

`https://admin.hkurashina.dev/admin/` で、ブラウザから記事を書けます（[Sveltia CMS](https://sveltiacms.app/)）。設定は `public/admin/config.yml` です。

- ログインは「Sign In Using Access Token」から。このリポジトリに書き込める GitHub のアクセストークンを入れます。書き込みの権限が無いアカウントは入れません。
- 保存すると `main` にコミットされ、サイトが作り直されます。「下書き」をオンにしているあいだは公開されません（ただしリポジトリは公開なので、下書きのファイルそのものは見えます）。
- 英語版は「英語版」の一覧から直せます。公開・下書きは、同じ名前の日本語の記事に合わせて切り替わります。
- 日本語を直したら、英語版も合わせます。`npm run translations` で、英語版が無い記事と、日本語だけが変わった記事が出ます（書きかけの `<!-- -->` がある記事は出ません）。英語を直したら `npm run translations -- done articles/<名前>` で記録します。記録は `src/content/en/synced.json` です。
- 手元では、`npm run dev` のあと `http://localhost:5173/admin/index.html` を開き、「Work with Local Repository」でこのフォルダを選びます。

## 記事の点検

`npm run check:articles` で、記事の題・要約の長さ、アドレスの名前、見出し、書きかけの印（`<!-- -->`）、画像の説明を確かめます。`npm run build` の先頭でも走り、公開する記事に問題があるとビルドを止めます。下書きは指摘を出すだけです。
