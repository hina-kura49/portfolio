---
title: "Decrypting GPP cpassword | BSides Algiers 2k26 Policies writeup"
summary: "A forensics challenge where a cpassword left in Windows Group Policy Preferences (GPP) is decrypted with the publicly known AES-256 key, and the recovered password opens a zip."
comment: "The cpassword key is public, so if you know that, it's over in seconds. A classic case of old settings being dangerous just by still being there."
---

A writeup of "Policies", a forensics challenge from BSides Algiers 2k26 CTF. The key for a cpassword left in Group Policy settings is public, so anyone can turn it back into the original password.

> Policies ... , hmm

- Connection: none (the files alone are enough)
- Files: `Policies.zip` (3718 bytes)
- Tags: windows
- Flag: `shellmates{QU1CK_D0P4M1N3_B3F0R3_R34L1TY_H1T}`

## First look

Opening `Policies.zip` gives four files.

```
Policies/README.txt
Policies/handover.zip
Policies/SYSVOL/shellmates.local/Policies/{B8F73A60-47EF-4DB4-B9F8-D37F3C542E81}/GPT.INI
Policies/SYSVOL/shellmates.local/Policies/{B8F73A60-47EF-4DB4-B9F8-D37F3C542E81}/Machine/Preferences/Groups/Groups.xml
```

Contents of `README.txt`:

```
An old workstation deployment bundle turned up during the archive migration.
The handover note says the archive password matched the archive service account
when this policy snapshot was taken. Recover the handover.
```

`handover.zip` holds a single `flag.txt` (126 bytes) and is password protected.

`Groups.xml` has settings for the account `archive_svc`, with an attribute called `cpassword`.

```xml
<User ... name="archive_svc" ...>
  <Properties action="U" ... description="Legacy archive handover account"
    cpassword="p0W3Om4YaoyoZ6NlfNGsVZAxeYn2fu+XpZ9Y1TwA5PP4+WeWULt7Qg6GZqt7HLLRM/4TBjgPoM1y86jqB4pG5RlVDJveCw1+laMNXE3xaEk"
    ... userName="archive_svc"/>
</User>
```

## First thoughts

- `SYSVOL` is where a Windows domain stores the settings (Group Policy) pushed to every machine.
- `Groups.xml` is part of Group Policy Preferences (GPP), which creates or changes local accounts on machines.
- `cpassword` is that account's password, encrypted with AES-256 and encoded in Base64. But **the encryption key is the same everywhere, and Microsoft published it in its documentation**. So anyone who can read a `cpassword` can recover the original password (the issue known as MS14-025).
- The README says "the zip password matched the archive service account's password at that time". So recovering `cpassword` opens `handover.zip`.

## Solution

1. Take the `cpassword` value from `Groups.xml`.
2. Base64 works in groups of 4 characters, so pad the end with `=` until the length is a multiple of 4 (the value is 107 characters, so one `=`).
3. Decrypt with AES-256-CBC using the public key.
   - Key (hex): `4e9906e8fcb66cc9faf49310620ffee8f496e806cc057990209b09a433b66c1b`
   - IV: 16 zero bytes
4. The result is UTF-16LE (2 bytes per character), so convert it to UTF-8.
5. Use the resulting string as the password for `handover.zip`.

## Script highlights and output

```sh
C='p0W3Om4Y...xaEk='
echo "$C" | openssl enc -d -aes-256-cbc -A -a \
  -K 4e9906e8fcb66cc9faf49310620ffee8f496e806cc057990209b09a433b66c1b \
  -iv 00000000000000000000000000000000 | iconv -f utf-16le -t utf-8
```

Output:

```
6VocjlW5DAldrgK8h6JyuD-jw_tlsOvK
```

Extract with this as the password.

```
$ 7z x -p'6VocjlW5DAldrgK8h6JyuD-jw_tlsOvK' handover.zip
$ cat flag.txt
Congrats, this was just a quick warmup, now you will start the real challenges

shellmates{QU1CK_D0P4M1N3_B3F0R3_R34L1TY_H1T}
```

## Pitfalls and lessons

- My environment did not have Python's `cryptography`, so I decrypted with just the `openssl` command. If you pass `-K` and `-iv` directly in hex, it decrypts with no key derivation.
- `-A` in `openssl` means "read the Base64 as one line". Without it, it cannot read a long single line of Base64 and returns an empty result.
- `cpassword` looks safe because it is encrypted, but the key is public, so it is as good as plaintext. Any domain user can read SYSVOL, so it is a common target in real environments too.
- `flag.txt` was plain ASCII, with no tricks like invisible characters.
