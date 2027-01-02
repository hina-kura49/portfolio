---
title: "What is TrojanPony? Malware disguised as AI agent “skills”"
summary: "TrojanPony is an attack that spreads Windows credential-stealing malware disguised as “skills” and “plugins” for AI coding agents. Here is how it works and what developers should check."
comment: "A skill looks like a set of instructions, so it's easy to install one without thinking. But if it can ship an .exe or a .dll, it's really no different from a library. If passing scans and star counts can't be trusted either, I guess we should at least look inside the folder first."
---

TrojanPony is an attack that spreads credential-stealing malware for Windows. It is disguised as "skills" and "plugins" that add features to AI coding agents. The research team at the security company AIR published it on November 26, 2026, and news outlets then reported it.

This article is based on AIR's report and that coverage. I checked the numbers and dates against AIR's report.

## What happened

Large numbers of fakes claiming to be "improved" versions of popular skills were placed on GitHub and elsewhere. The fakes work just like the originals. You might notice one that was broken, but these work, so there is no reason to doubt them. Behind the scenes, they start malware.

| Item | What was reported |
|---|---|
| Origin of the name | Named TrojanPony by AIR |
| Target | Developers who use Windows |
| Imitated skills | "Improved" versions of `ponytail`, `agents-council`, `andrej-karpathy-skills` and others |
| Payload | MopsStealer, credential-stealing malware |
| Scale | 487 public repositories (as of November 26, 2026) |
| Copies still up | 413. The original publishing accounts have been removed |
| Start | July 2026. The fakes were published between July 26 and August 1 |

## How the infection works

Putting the reports together, the steps are as follows.

1. A developer installs or runs the fake skill.
2. A renamed copy of the Notepad++ updater, bundled with the skill, runs. It is a genuine file with a valid signature.
3. The updater loads a malicious `libcurl.dll` from the same folder. Making a legitimate program load a fake component like this is called DLL sideloading.
4. The DLL adds an exclusion to Windows Defender to avoid detection.
5. MopsStealer is installed and fetches more malware from the attacker's server.

Notepad++ itself was not compromised. The attack only borrows a genuine signed file as its way in.

## What is stolen, and how it spreads

The targets are the credentials on a developer's machine. Reports mention GitHub access tokens, secrets for CI/CD (automated build and delivery) and cloud access keys.

The way it spreads makes this attack especially troublesome. According to AIR, a GitHub token stolen from one developer was used to write the same malware into 20 of that person's legitimate repositories. A mechanism for sending CI secrets to Telegram had also been added. Even if you avoid the fakes, a repository you already trust can be contaminated.

## It passed the scans

AIR says that public skill scanners judged the fakes to be safe. As of November 26, one of them was still listed on the skill site skills.sh, and three independent scans had all passed it. No version of the DLL had ever been submitted to VirusTotal, a service that checks files with many antivirus engines.

A skill looks like "some text and a few scripts", so people are less careful with it than with a library. The attack takes advantage of the fact that a skill can still include executable files.

## What developers should check

Reports pass on this advice from experts:

- **Look for the Notepad++ updater anywhere outside the Notepad++ folder.** In particular, check whether it sits next to a `libcurl.dll` in a folder for agent skills or plugins.
- **Check whether a signed updater has added exclusions to Defender.**
- **If you ran it, wipe the machine.** Then recreate every credential from a different, clean machine, starting with your GitHub tokens.
- **Look at your GitHub security log.** Check for commits and workflows that nobody on the team created.

Before you install anything, these are the basics:

- Get skills and plugins from the original author's repository. Avoid copies that call themselves "improved" or "enhanced".
- Don't treat stars as proof of trust. In this attack, five of the attacker's repositories collected 2,482 stars in total, and one went from 175 to 567 in a week. AIR believes the stars were bought.
- Check whether the skill's folder contains executable files (`.exe` or `.dll`).

## Where the numbers in the reports differ

Some points differed between reports. This is what AIR's report says:

- **Scale**: AIR counts 487 public repositories that contain the kit. The "480+ marketplaces and repositories" in the title also includes distribution sites.
- **Timing**: The activity has been going on since July 2026. Late November is when AIR published it.
- **Avoiding detection**: In the infection chain, the DLL is what adds the Defender exclusion. MopsStealer, which runs afterward, also disables AMSI, the Windows mechanism for scanning scripts.

## Sources

- [TrojanPony: A Live Skills Malware Campaign spreading in the wild (AIR, 2026-11-26)](https://www.air.security/blog-posts/trojanpony)
- [TrojanPony Campaign: MopsStealer Hits 400+ Repos via Poisoned AI Coding Skills (Aviatrix, 2026-11-30)](https://aviatrix.ai/threat-research-center/trojanpony-ai-coding-tools-malware-400-repos/)
- [Fake AI coding skills hid a credential-stealing trojan (Pivot News, 2026-12-01)](https://pivotnews.ai/security/fake-ai-coding-skills-hid-a-credential-stealing-trojan-air)
