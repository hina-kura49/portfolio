---
title: "One file, four languages | BSides Algiers 2k26 Polyglot writeup"
summary: "A challenge that runs the same file with python3, node, ruby, and bash, and expects a different fixed output from each. I used how each language reads the file differently to build a 9-line polyglot."
comment: "Making four languages do different things at the same time is just plain fun as a puzzle. I like hunting down each little difference in how they read the code."
---

A writeup of "Polyglot", a misc challenge from BSides Algiers 2k26 CTF. You write one file (a polyglot) that runs correctly in four languages at once.

> You put "polyglot programmer" on your CV.
> Time to prove it.

- Connection: Start a team server with "Start Instance" on the challenge page. `ncat --ssl-verify <random name>-misc-polyglot.instances.bsides.shellmates.club 443`
- Files: `server.py`
- Tags: misc, polyglot
- Flag: `shellmates{0n3_f1l3_f0ur_t0ngu3s_r34l_p0lygl0t}`

## First look

The key parts of `server.py`:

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

- The server shows a random 16-character `token` and accepts one base64-encoded file (up to 4096 bytes).
- It runs **the same single file** with python3, node, ruby, and bash in turn, passing `token` on stdin.
- Each output must be reversed, uppercase, repeated twice, and the character count, respectively. If all four pass, you get the flag.
- It runs as `nobody`, `stderr` is discarded, the working folder is `/tmp`, and the time limit is 3 seconds. Output is compared after trimming leading and trailing whitespace.

## Analysis

This is not about exploiting a hole. You write one file (a polyglot) that is correct in four languages at once.

The trick is that each language differs in "how far it reads".

| Language | How it reads | Useful property |
|---|---|---|
| python3 | Parses the whole file | `"""…"""` makes multiple lines a string. Everything after `#` is a comment |
| node | Parses the whole file | Everything after `//`, and `/* … */`, are comments |
| ruby | Stops reading at a line that is only `__END__` | `"#{expr}"` runs the expression inside the string |
| bash | Reads and runs one line at a time | `"$(command)"` runs the command inside the string |

The hard ones are python3 and node, which read the whole file. For ruby and bash, you just finish the job in the first half and keep them from reading the rest.

## Solution

The finished file (9 lines):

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

### Line 1: `__END__=0;`

This passes as "a variable assignment" in all four languages. It is set up so that `__END__` on line 4 is not an undefined name in python3 and node. In ruby, `__END__=0` is not "a line that is only `__END__`", so it does not stop here.

### Line 2 (bash's job)

To python3, node, and ruby, this is just a string sitting there, and it does nothing.

bash runs the `$( … )` inside double quotes. What it does inside:

1. `read t` reads `token`.
2. It writes the line `echo <length> && kill -9 <own pid>` to `/tmp/p<pid>`.
3. It makes that file executable and prints the file name.

The output of `$( … )` (the file name) becomes the value of the whole line, so bash runs that file as a command. The length then goes to the real stdout, and bash kills itself. It stops itself so it does not read the following lines (which are broken from bash's point of view).

### Line 3 (ruby's job)

ruby runs what is inside `"#{ … }"`. It reads `token`, repeats it twice, and prints it. To the other languages, it is just a string.

### Line 4: `__END__`

ruby stops reading here. For python3 and node, it is a line that just names the variable set to 0 on line 1.

### Lines 5-9 (node's and python3's jobs)

- node: `1 // 1 ; """` is "`1`, then a comment". Line 6 prints `token` in uppercase. From `/*` on line 7 to `*/` on line 9 is a comment.
- python3: `1 // 1 ;` is a division, and from `"""` to the `"""` on line 7 is a string. Line 8 prints `token` reversed. Line 9 is a comment because of `#`.

### Sending

Connect over TLS, and when `file (base64):` appears, send the base64-encoded file on one line.

## Script highlights and output

Local check (`echo abc123xyz | <language> poly2`):

```
python3: zyx321cba
node: ABC123XYZ
ruby: abc123xyzabc123xyz
bash: 9
```

Server response:

```
  [v] python3  9ldhch6ustp7eite
  [v] node     ETIE7PTSU6HCHDL9
  [v] ruby     etie7ptsu6hchdl9etie7ptsu6hchdl9
  [v] bash     16

[+] Everyone understood you: shellmates{0n3_f1l3_f0ur_t0ngu3s_r34l_p0lygl0t}
```

- `poly2`: the file that passed (the 9 lines above)
- `poly`: the first attempt (the version where only bash failed)
- `99_send.py`: connects over TLS, sends the base64, and prints the response (arguments are the host name and the file)

## Pitfalls and takeaways

- **On the first attempt, only bash failed** (`expected '16', got ''`). Output inside `$( … )` is captured by bash and does not go out. So at first I tried to write directly to `/proc/$$/fd/1` (the parent's stdout). My local Mac has no `/proc`, so I tested with stderr instead and thought it worked. On the server, that descriptor is a pipe opened by another user (the server itself), so it seems `nobody` could not open it.
- As a fix, I changed it to "write the command that produces the output to a small file, make that file's name the result of `$( … )`, and let bash run it". This way the output goes to the real stdout.
- Where local and remote environments differ (`/proc`, the running user, writable locations), testing with a local substitute is not real verification.
- Using `\;` on line 2 makes python3 warn about an "unknown escape", so I joined with `'&&'` instead.
- Rather than searching for one line that satisfies all four at once, it is easier to build by splitting into "languages that read the whole file (python3, node)" and "languages that can stop partway (ruby, bash)".
