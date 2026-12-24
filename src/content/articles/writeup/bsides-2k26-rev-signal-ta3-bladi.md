---
title: "Hermes から復号を読む｜BSides Algiers 2k26 SignalTa3Bladi writeup"
slug: bsides-2k26-rev-signal-ta3-bladi
date: 2026-12-19
kind: writeup
field: security
summary: "Android 端末の写しから、メッセージアプリの暗号化された本文を読む問題。Hermes のバイトコードを逆コンパイルして鍵の作り方を読み、保存されないはずのリンクコードを画面の写しから拾って復号するまでの記録。"
comment: "保存されないはずのリンクコードが、画面の写しに残ってた。暗号が強くても、周りから漏れるんだよな。"
draft: true
status: "⏳ 2026/12/28 公開予定"
queue: 4
---

BSides Algiers 2k26 CTF の reverse の問題「SignalTa3Bladi」の writeup。アプリが保存しない秘密が、OS の残した画面の写しから漏れる。

> Some top-notch CTF participants managed to swipe t4k1's phone, and now they're coming for his flag.
> Good thing he's on Signal. Well… Signal ta3 bladi. 🇩🇿 Prove him wrong.

- 接続先: なし
- 配布物: `signalta3bladi-phone.zip`（Android 端末の `data/` 以下の写し。631 ファイル）
- タグ: reverse, android, react-native, hermes, forensics, chacha20-poly1305, hkdf
- フラグ: `shellmates{w4sl4_s34l3d_bu7_n07_s3cr37}`

## 最初に見たもの

zip の一覧から、基本アプリ以外で目についたのは次のもの。

```
data/app/~~…/dz.wasla.messenger-…/base.apk                      ← メッセージアプリ「Wasla」本体
data/user/0/dz.wasla.messenger/databases/wasla.db               ← メッセージの DB
data/user/0/dz.wasla.messenger/shared_prefs/wasla_identity.xml  ← アプリの設定
data/user/0/org.fossify.notes/databases/notes.db                ← メモアプリ
data/system_ce/0/snapshots/10.jpg 11.jpg 12.jpg                 ← 最近使ったアプリの画面の写し
data/system_ce/0/recent_tasks/10_task.xml 11_task.xml 12_task.xml
```

`wasla.db` は暗号化されておらず、`sqlite3` でそのまま開ける。ただしメッセージの本文だけが暗号文になっている。

```sql
CREATE TABLE messages (_id INTEGER PRIMARY KEY AUTOINCREMENT, conversation_id TEXT NOT NULL …,
    sender TEXT NOT NULL, sent_at INTEGER NOT NULL, status INTEGER NOT NULL DEFAULT 2,
    nonce BLOB NOT NULL, body BLOB NOT NULL);
INSERT INTO messages VALUES(1,'c_sleepwell','sleepwell',1797521213137,2,
    x'17585ee42e97c71b6c2b49c7', x'29fca74afd0ceb19eee4…');
```

- `nonce` は 12 バイト、`body` は長さがばらばら。全部で 33 件、会話は 6 つ。
- `wasla_identity.xml` には `vault_seed`（hex 64 桁 = 32 バイト）と `vault_version` = 3 がある。

```xml
<string name="vault_seed">432a577f2e4322f4f5f79ebe14ae92692ffabc3229108e5957d9469c29b553a7</string>
<long name="vault_version" value="3" />
```

メモアプリの `notes.db` には平文で次の一行があった。フラグは sleepwell との会話にありそうだと分かる。

```
- demo token -> sleepwell sends it on Wasla, NOT sms
```

## 見立て

- 鍵のもと（`vault_seed`）は端末に平文で置いてある。あとは「本文をどう復号するか」をアプリから読めばよい。
- APK の中身は `lib/*/libhermesvm.so` と `assets/index.android.bundle`。つまり React Native 製で、処理の本体は Java ではなく JavaScript 側にある。
- `file` で見ると bundle は `Hermes JavaScript bytecode, version 98`。Hermes は React Native 用の JavaScript エンジンで、JavaScript をあらかじめバイトコード（中間の命令列）に直して配る。そのままでは読めないので、逆コンパイルする。

## 解き方

### 1. bundle を逆コンパイルして、復号の処理を探す

`hermes-dec`（Hermes バイトコードを JavaScript もどきに戻す道具）を使った。

```
$ pip install hermes-dec
$ hbc-decompiler apk/assets/index.android.bundle work/bundle.js
$ grep -n -E 'openVault|vault_seed' work/bundle.js
184499:        r6 = function(a0, a1) { // Original name: openVault, environment: r3
184513:                r6 = r7.vault_seed;
```

関数の元の名前が残っているので、`vault_seed` で探せば `openVault` にすぐ着く。

### 2. `openVault` を読む（鍵の作り方）

読みにくいが、上から追うと次のことをしている（抜粋）。

```js
r8 = r9.bind(r10)(r6, r8);            // a1（リンクコード）から '-' を消す
r13 = r6.bind(r8)();                  // 大文字にする
r17 = r8.bind(r2)(r7);                // hexToBytes(vault_seed)
r7 = 'wasla::vault::v3::dz|';
r7 = r7 + r13;
r16 = r12.bind(r2)(r7);               // utf8ToBytes('wasla::vault::v3::dz|' + コード)
r15 = r12.bind(r2)(r4);               // utf8ToBytes('wasla-local-message-key')
r14 = 32;
r8 = r20[r11](r19, r18, r17, r16, r15, r14);   // hkdf(sha256, seed, salt, info, 32)
```

つまり鍵は HKDF（短い秘密から鍵を作る決まった手順）で作る 32 バイト。

| 引数 | 値 |
|---|---|
| ハッシュ | SHA-256 |
| 入力の秘密（ikm） | `vault_seed` を hex から戻した 32 バイト |
| salt | `"wasla::vault::v3::dz|"` + リンクコード（ハイフンなし・大文字） |
| info | `"wasla-local-message-key"` |
| 長さ | 32 |

`'wasla-local-message-key'` は関数の外で変数に入れてあり（`_closure0_slot4`）、`openVault` の少し下の行で見つかる。

### 3. `open` を読む（本文の復号）

`openVault` が返す `open` が、1 件ずつ復号する関数。

```js
r11 = r13.bind(r5)(r11);              // utf8ToBytes(conversation_id)
r9 = r8.chacha20poly1305;
r9 = r9.bind(r5)(r8, r12, r11);       // chacha20poly1305(key, nonce, 追加認証データ)
r12 = r8.bind(r9)(r10);               // .decrypt(body)
```

- 暗号は ChaCha20-Poly1305（暗号化と改ざん検知を一度に行う方式）。
- nonce は DB の `nonce` 列、追加認証データ（暗号化はしないが改ざん検知に含める値）は `conversation_id` の文字列。
- `body` の末尾 16 バイトが認証タグ（この形の API の決まり）。鍵が違えばタグが合わず失敗するので、当たり外れがはっきり分かる。

### 4. 足りないのは「リンクコード」

salt に入るリンクコードは、`createVault` の中で `randomHex(6)`（6 バイト = hex 12 桁）で作り、4 桁ごとに `-` で区切って画面に出している。`saveIdentity` に渡すのは `vault_seed`・`vault_version`・`vault_created_at` の 3 つだけで、コードは保存していない。実際、`wasla_identity.xml` にも DB にも無い。

48 ビットなので総当たりは現実的でない。端末のどこかに残っていないかを探した。

### 5. 最近使ったアプリの画面の写しに残っていた

Android は、アプリを切り替えたときの画面を「最近使ったアプリ」一覧用の画像として `data/system_ce/0/snapshots/<タスク番号>.jpg` に保存する。どのアプリの画像かは `recent_tasks/<タスク番号>_task.xml` に書いてある。

```
$ strings recent_tasks/11_task.xml | head -4
tasko
task_id
real_activity
!dz.wasla.messenger/.InboxActivity
```

11 番が Wasla。`snapshots/11.jpg` を開くと、vault を作った直後の「Your link code」画面がそのまま写っていた。

```
DEVICE LINK CODE
2F46 DF90 5730
@t4k1 · vault v3
```

画面には「Wasla never stores it」（Wasla はこのコードを保存しない）と書いてあるが、OS が画面ごと保存していた、というのがこの問題の穴。

（10 番は Chrome で wasla.dz の配布ページ、12 番はメモアプリだった。）

### 6. 復号する

`vault_seed` とリンクコードがそろったので、2〜3 で読んだとおりに鍵を作って全件を復号する。

## スクリプトの要点

`pycryptodome` を使った。スクリプトの名前は `decrypt.py`。

```python
db, seed, code = sys.argv[1], bytes.fromhex(sys.argv[2]), sys.argv[3].replace('-','').replace(' ','').upper()
key = HKDF(seed, 32, ('wasla::vault::v3::dz|' + code).encode(), SHA256,
           context=b'wasla-local-message-key')          # salt = 接頭辞 + コード、info = context
for i, conv, snd, nonce, body in con.execute(
        'select _id,conversation_id,sender,nonce,body from messages order by conversation_id,sent_at'):
    c = ChaCha20_Poly1305.new(key=key, nonce=nonce)
    c.update(conv.encode())                              # 追加認証データ = conversation_id
    pt = c.decrypt_and_verify(body[:-16], body[-16:]).decode()   # 末尾 16 バイトがタグ
```

## 実行結果

```
$ python3 decrypt.py wasla.db 432a577f…b553a7 2F46-DF90-5730
…
7 c_sleepwell sleepwell : hada token ta3 l'demo. ma tdirhch f screenshot w ma t9olhch l7ad
8 c_sleepwell sleepwell : shellmates{w4sl4_s34l3d_bu7_n07_s3cr37}
9 c_sleepwell t4k1 : wslatni, nkhabih 🤐
…
```

33 件すべてで認証タグが通った。コードを 1 文字変える（末尾を `5731` にする）と、全件が `MAC check failed` になる。

7 件目は「これがデモ用のトークン。スクリーンショットに撮るな、誰にも言うな」という意味で、リンクコードのほうがスクリーンショット（画面の写し）から漏れた、というオチになっている。

## つまずいた点

- `classes.dex` を `strings` で見ると、アプリ独自のクラスは `WaslaStoreModule`・`WaslaStorePackage`・`InboxActivity`・`MainApplication` くらいしか無い。Java 側は保存の窓口だけと見て、中身は読まずに JavaScript 側（bundle）から先に当たった。結果としてそれで足りた。
- 逆コンパイル結果は `r7 = r8.bind(r9)(r7)` のような代入の列で、引数の順番を読み違えやすい。HKDF の salt と info を逆にしないよう、`hkdf(hash, ikm, salt, info, length)` の順に 1 つずつ対応を取った。合っているかは Poly1305 のタグが通るかで確かめられる。
- リンクコードは保存されていないので、設定ファイルと DB をいくら探しても出てこない。アプリのフォルダの外（`system_ce/`）を見る必要があった。

## 学び

- React Native のアプリは、まず `assets/index.android.bundle` を見る。Hermes バイトコードでも、関数名と文字列が残っていれば逆コンパイルして十分読める。
- 「アプリは保存しない」秘密でも、画面に出した時点で OS が残すことがある。Android の `system_ce/<ユーザー>/snapshots/` は端末の写しをもらったら必ず見る。作る側は、秘密を出す画面に `FLAG_SECURE`（画面の写しを禁じる指定）を付ける。
- 認証つきの暗号は、鍵の作り方の読みが合っているかをタグで確かめられるので、解析の答え合わせに使える。
