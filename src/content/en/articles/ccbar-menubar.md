---
title: "I built an app that keeps Claude Code's 7-day limit in the menu bar"
summary: "I built ccbar, a small app that always shows how much of your Claude Code usage limit is left in the macOS menu bar. Here is why I made it and how it works."
comment: "Hitting the limit in the middle of something is the worst. Just having what's left always in view changed how I pace my work quite a bit."
---

## Why I built it

When you use Claude Code every day, you start to worry about the 7-day usage limit.

More than once, I hit the limit in the middle of a big task, and it stopped. I had to wait a few days to continue. The only way to check how much is left is to type `/usage`. Typing it again and again between tasks is a chore, and it always runs out right when I forget to check.

So I thought: **just put the remaining amount somewhere I can always see it.** I built a small app that shows it in the macOS menu bar.

[https://github.com/hina-kura49/ccbar](https://github.com/hina-kura49/ccbar)

## What it does

![ccbar demo](https://raw.githubusercontent.com/hina-kura49/ccbar/main/docs/demo.gif)

- It shows how much of the 7-day limit you have used in the menu bar, like `7d 59%`.
- Click it to see when the limit resets and how long until then.
- When the limit resets, it tells you with a macOS notification.

## How I use it

- **Thursday night, deciding whether to start a big task.** If I see `7d 86%` and a reset on Saturday morning, I can move that task to Saturday.
- **Planning work that takes several days.** One look each morning tells me whether my current pace will last.
- **The moment it resets.** A notification arrives, so I don't need to keep typing `/usage`.

## How it works: it just takes values from the status line

Claude Code has a **status line** feature that shows any information you like at the bottom of the screen. Claude Code passes its state as JSON to a command you configure. On Pro / Max plans, that JSON includes the usage limit values.

ccbar just takes these values and hands them to the menu bar app. So by default, it:

- Does not call any API.
- Does not read your login credentials (tokens).

Setup is just a few lines in `~/.claude/settings.json`.

```json
{
  "statusLine": {
    "type": "command",
    "command": "/Applications/CCBar.app/Contents/MacOS/ccbar-cli tap"
  }
}
```

On first launch, a guide appears. If you click "Connect automatically", it adds this setting for you (it keeps a copy of the original file, so you can revert).

## Inside: two programs with one file between them

ccbar is made of two programs with different roles.

| Program | Language | When it runs | What it does |
| --- | --- | --- | --- |
| `ccbar-cli` | Rust | Every time Claude Code draws the status line | Takes the values and writes them to a file |
| `CCBar.app` | Swift | Stays in the menu bar | Reads the file every 30 seconds and shows it |

The two are connected by a single file, `~/Library/Caches/ccbar/state.json`. They have no way to talk to each other directly. The app can keep showing the last value even when Claude Code is not running, and values keep being saved even when the app is closed.

### The receiving side: `ccbar-cli tap`

Claude Code starts the status line command and passes JSON on standard input. `tap` reads only these two values from it.

```json
{
  "rate_limits": {
    "seven_day": { "used_percentage": 59.0, "resets_at": 1766800000 }
  }
}
```

`used_percentage` is how much you have used, and `resets_at` is the reset time (Unix seconds). It does not read anything else, such as the conversation or the working folder.

The status line is redrawn often, so `tap` gets called many times. I added a few measures for this.

- **Skip writes.** If the value is the same as last time and less than 60 seconds have passed since the last write, it does not touch the file.
- **Keep the old value when there is none.** Sometimes the input has no `seven_day`. In that case it does not overwrite and keeps the last value it received.
- **Never show a half-written file.** It writes to a temporary file and then renames it. The app never sees a half-written file when it reads.
- **Limit the input size.** It reads at most 256 KB from standard input.

The storage folder is created with permissions only you can open (0700), and the file with 0600. If the folder has been swapped for a symbolic link, it stops writing.

### The display side: `ccbar-cli show`

Every 30 seconds, the app calls `ccbar-cli show` and uses the first line of the output as the menu bar text. Building the display text and deciding on notifications happen on the Rust side. The Swift side only "calls and shows". The decision logic is in functions with no input or output, so I can test it just by passing a time and values.

The reset notification is shown once, only when all of these are true:

- The reset time has passed, and it was less than 10 minutes ago
- Usage before the reset was 50% or more (in a week where you barely used it, a notice means little, so it stays quiet)
- It has not already notified about this same reset

The second rule has an exception. If 3 hours or more passed between the last value received and the reset, usage may have grown in that time. So it notifies even if usage was below 50%.

### Working with an existing status line

You can set only one status line command. If you already show your own status line and install ccbar, your display would be replaced as is.

So ccbar checks the current setting before changing it.

1. If no status line is set, it adds `ccbar-cli tap`.
2. If another status line is set, it does not replace it on its own. It continues only if you choose "Keep it and connect".
3. If you keep it, it saves the original setting to `statusline-previous.json` and changes the command to `ccbar-cli tap --keep`. Other fields, such as padding, stay as they were.

After saving the values, `tap --keep` runs the saved original command with the same input and returns its output unchanged. Your terminal display looks the same as before you installed ccbar.

I took the same care when changing the settings file. Before changing it, ccbar makes a copy named `settings.json.ccbar-backup`. It writes the new content to a temporary file, renames it, and keeps the original file's permissions. If the settings file cannot be read as JSON, it stops without touching it. If you choose "Disconnect", it restores the original status line it saved.

### Optional "live usage"

The status line only reports what you used in the terminal. For people who also want to see usage from cloud sessions, there is a separate path that runs only when you turn it on.

When it is on, it asks for the usage of the whole account once every 5 minutes. To do this, it reads the access token that Claude Code keeps in the Keychain. I drew two lines here.

- **Never refresh the token.** Refreshing makes the old token invalid, and Claude Code could get logged out. If the token has expired, it pauses until Claude Code refreshes it.
- **Never put the token in command arguments.** Other processes on the same Mac can see arguments. The token is passed on standard input.

It is off by default, and this path does not run at all.

## Notes

- It is for people who use Claude Code in the terminal. The status line only works in terminal Claude Code, so it does not support people who only use cloud sessions right now.
- If you turn on the optional "live usage", it also counts cloud session usage. But this is not an officially published mechanism, so it may stop working without notice.

## How to install

Open the [latest DMG](https://github.com/hina-kura49/ccbar/releases/latest/download/CCBar-macos-universal.dmg), drag CCBar to Applications, and launch it. It runs on macOS 13 or later, on both Apple silicon and Intel. The steps, with pictures, are also on the [guide page](https://hina-kura49.github.io/ccbar/guide.html).

It is free and open source (MIT). If you find a bug or want a feature, please let me know in a GitHub issue.
