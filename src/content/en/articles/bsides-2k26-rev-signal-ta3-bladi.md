---
title: "Reversing Hermes to decrypt | BSides Algiers 2k26 SignalTa3Bladi writeup"
summary: "A challenge to read a messaging app's encrypted messages from an Android device image. A record of decompiling Hermes bytecode to read how the key is made, then recovering a link code that is never stored from a screen snapshot and decrypting."
comment: "The linking code that's never supposed to be saved was left in a screen capture. However strong the crypto is, things leak around it."
---

A writeup of "SignalTa3Bladi", a reverse challenge from BSides Algiers 2k26 CTF. A secret the app never stores leaks from a screen snapshot left by the OS.

> Some top-notch CTF participants managed to swipe t4k1's phone, and now they're coming for his flag.
> Good thing he's on Signal. Well… Signal ta3 bladi. 🇩🇿 Prove him wrong.

- Connection: none
- Files: `signalta3bladi-phone.zip` (a copy of the Android device's `data/` tree, 631 files)
- Tags: reverse, android, react-native, hermes, forensics, chacha20-poly1305, hkdf
- Flag: `shellmates{w4sl4_s34l3d_bu7_n07_s3cr37}`

## First look

In the zip listing, the things that stood out besides the stock apps were these.

```
data/app/~~…/dz.wasla.messenger-…/base.apk                      ← the messaging app "Wasla"
data/user/0/dz.wasla.messenger/databases/wasla.db               ← message DB
data/user/0/dz.wasla.messenger/shared_prefs/wasla_identity.xml  ← app settings
data/user/0/org.fossify.notes/databases/notes.db                ← notes app
data/system_ce/0/snapshots/10.jpg 11.jpg 12.jpg                 ← screen snapshots of recent apps
data/system_ce/0/recent_tasks/10_task.xml 11_task.xml 12_task.xml
```

`wasla.db` is not encrypted and opens directly with `sqlite3`. Only the message bodies are ciphertext.

```sql
CREATE TABLE messages (_id INTEGER PRIMARY KEY AUTOINCREMENT, conversation_id TEXT NOT NULL …,
    sender TEXT NOT NULL, sent_at INTEGER NOT NULL, status INTEGER NOT NULL DEFAULT 2,
    nonce BLOB NOT NULL, body BLOB NOT NULL);
INSERT INTO messages VALUES(1,'c_sleepwell','sleepwell',1797521213137,2,
    x'17585ee42e97c71b6c2b49c7', x'29fca74afd0ceb19eee4…');
```

- `nonce` is 12 bytes, and `body` varies in length. There are 33 messages across 6 conversations.
- `wasla_identity.xml` has `vault_seed` (64 hex digits = 32 bytes) and `vault_version` = 3.

```xml
<string name="vault_seed">432a577f2e4322f4f5f79ebe14ae92692ffabc3229108e5957d9469c29b553a7</string>
<long name="vault_version" value="3" />
```

The notes app's `notes.db` had the following line in plaintext. It tells us the flag is likely in the conversation with sleepwell.

```
- demo token -> sleepwell sends it on Wasla, NOT sms
```

## First thoughts

- The key material (`vault_seed`) is stored on the device in plaintext. All that is left is to read from the app "how the bodies are decrypted".
- The APK contains `lib/*/libhermesvm.so` and `assets/index.android.bundle`. So it is built with React Native, and the real logic is on the JavaScript side, not Java.
- `file` says the bundle is `Hermes JavaScript bytecode, version 98`. Hermes is a JavaScript engine for React Native that ships JavaScript precompiled to bytecode (an intermediate instruction sequence). It can't be read as is, so we decompile it.

## Solution

### 1. Decompile the bundle and find the decryption code

I used `hermes-dec` (a tool that turns Hermes bytecode back into JavaScript-like code).

```
$ pip install hermes-dec
$ hbc-decompiler apk/assets/index.android.bundle work/bundle.js
$ grep -n -E 'openVault|vault_seed' work/bundle.js
184499:        r6 = function(a0, a1) { // Original name: openVault, environment: r3
184513:                r6 = r7.vault_seed;
```

The original function names are kept, so searching for `vault_seed` leads straight to `openVault`.

### 2. Read `openVault` (how the key is made)

It is hard to read, but following it from the top, it does the following (excerpt).

```js
r8 = r9.bind(r10)(r6, r8);            // remove '-' from a1 (the link code)
r13 = r6.bind(r8)();                  // uppercase it
r17 = r8.bind(r2)(r7);                // hexToBytes(vault_seed)
r7 = 'wasla::vault::v3::dz|';
r7 = r7 + r13;
r16 = r12.bind(r2)(r7);               // utf8ToBytes('wasla::vault::v3::dz|' + code)
r15 = r12.bind(r2)(r4);               // utf8ToBytes('wasla-local-message-key')
r14 = 32;
r8 = r20[r11](r19, r18, r17, r16, r15, r14);   // hkdf(sha256, seed, salt, info, 32)
```

So the key is 32 bytes made with HKDF (a standard procedure for deriving a key from a short secret).

| Argument | Value |
|---|---|
| Hash | SHA-256 |
| Input secret (ikm) | `vault_seed` decoded from hex, 32 bytes |
| salt | `"wasla::vault::v3::dz|"` + link code (no hyphens, uppercase) |
| info | `"wasla-local-message-key"` |
| Length | 32 |

`'wasla-local-message-key'` is stored in a variable outside the function (`_closure0_slot4`), and it can be found a few lines below `openVault`.

### 3. Read `open` (decrypting the body)

The `open` returned by `openVault` is the function that decrypts one message at a time.

```js
r11 = r13.bind(r5)(r11);              // utf8ToBytes(conversation_id)
r9 = r8.chacha20poly1305;
r9 = r9.bind(r5)(r8, r12, r11);       // chacha20poly1305(key, nonce, associated data)
r12 = r8.bind(r9)(r10);               // .decrypt(body)
```

- The cipher is ChaCha20-Poly1305 (a scheme that does encryption and tamper detection at once).
- The nonce is the DB's `nonce` column, and the associated data (a value that is not encrypted but is covered by tamper detection) is the `conversation_id` string.
- The last 16 bytes of `body` are the authentication tag (the convention for this style of API). With a wrong key the tag does not match and decryption fails, so a hit or miss is clear.

### 4. The missing piece is the "link code"

The link code that goes into the salt is made in `createVault` with `randomHex(6)` (6 bytes = 12 hex digits), split with `-` every 4 digits, and shown on screen. `saveIdentity` is given only three things: `vault_seed`, `vault_version` and `vault_created_at`. The code is not stored. Indeed, it is in neither `wasla_identity.xml` nor the DB.

It is 48 bits, so brute force is not realistic. I searched for anywhere on the device it might be left.

### 5. It was in a screen snapshot of recent apps

When you switch apps, Android saves the screen as an image for the "recent apps" list at `data/system_ce/0/snapshots/<task id>.jpg`. Which app each image belongs to is written in `recent_tasks/<task id>_task.xml`.

```
$ strings recent_tasks/11_task.xml | head -4
tasko
task_id
real_activity
!dz.wasla.messenger/.InboxActivity
```

Task 11 is Wasla. Opening `snapshots/11.jpg` showed the "Your link code" screen right after the vault was created.

```
DEVICE LINK CODE
2F46 DF90 5730
@t4k1 · vault v3
```

The screen says "Wasla never stores it", but the OS saved the whole screen. That is the hole in this challenge.

(Task 10 was Chrome on the wasla.dz download page, and task 12 was the notes app.)

### 6. Decrypt

With `vault_seed` and the link code in hand, build the key as read in steps 2–3 and decrypt every message.

## Key parts of the script

I used `pycryptodome`. The script is named `decrypt.py`.

```python
db, seed, code = sys.argv[1], bytes.fromhex(sys.argv[2]), sys.argv[3].replace('-','').replace(' ','').upper()
key = HKDF(seed, 32, ('wasla::vault::v3::dz|' + code).encode(), SHA256,
           context=b'wasla-local-message-key')          # salt = prefix + code, info = context
for i, conv, snd, nonce, body in con.execute(
        'select _id,conversation_id,sender,nonce,body from messages order by conversation_id,sent_at'):
    c = ChaCha20_Poly1305.new(key=key, nonce=nonce)
    c.update(conv.encode())                              # associated data = conversation_id
    pt = c.decrypt_and_verify(body[:-16], body[-16:]).decode()   # last 16 bytes are the tag
```

## Output

```
$ python3 decrypt.py wasla.db 432a577f…b553a7 2F46-DF90-5730
…
7 c_sleepwell sleepwell : hada token ta3 l'demo. ma tdirhch f screenshot w ma t9olhch l7ad
8 c_sleepwell sleepwell : shellmates{w4sl4_s34l3d_bu7_n07_s3cr37}
9 c_sleepwell t4k1 : wslatni, nkhabih 🤐
…
```

The authentication tag passed for all 33 messages. Changing one character of the code (making the end `5731`) makes every message fail with `MAC check failed`.

Message 7 means "This is the demo token. Don't take a screenshot of it, and don't tell anyone." The punchline is that the link code leaked from a screenshot (a screen snapshot) instead.

## Where I got stuck

- Running `strings` on `classes.dex` showed only a few app-specific classes: `WaslaStoreModule`, `WaslaStorePackage`, `InboxActivity` and `MainApplication`. I judged that the Java side was only the storage interface, skipped reading it, and went to the JavaScript side (the bundle) first. In the end that was enough.
- The decompiled output is a series of assignments like `r7 = r8.bind(r9)(r7)`, and it is easy to misread the argument order. To avoid swapping the HKDF salt and info, I matched them one by one to the order `hkdf(hash, ikm, salt, info, length)`. Whether it is right can be checked by whether the Poly1305 tag passes.
- The link code is not stored, so no amount of searching the settings file and DB will find it. I had to look outside the app's folder (`system_ce/`).

## Takeaways

- For a React Native app, look at `assets/index.android.bundle` first. Even as Hermes bytecode, if function names and strings remain, it can be decompiled and read well enough.
- Even a secret that "the app never stores" may be kept by the OS once it is shown on screen. When you get a device image, always check Android's `system_ce/<user>/snapshots/`. As a developer, set `FLAG_SECURE` (a flag that forbids screen snapshots) on screens that show secrets.
- With authenticated encryption, the tag tells you whether your reading of the key derivation is right, so you can use it to check your analysis.
