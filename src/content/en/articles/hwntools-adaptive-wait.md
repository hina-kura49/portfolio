---
title: "Dropping a 20 ms wait: what got faster and what didn't | hwntools"
summary: "hwntools used to wait 20 milliseconds before every U-Boot command. Now it waits only when needed. I ran the same benchmark on 0.3.0 and 0.4.0 and show what got faster, and what stayed the same because the line is slow."
comment: "The simulator says dozens of times faster, and then you plug into a 115200 bps line and it's basically a rounding error. I wanted to write that down without hiding it."
---

[hwntools](https://github.com/hina-kura49/hwntools) is a Python library for working with UART and U-Boot, the program that runs when a device starts. In 0.4.0, I removed the 20-millisecond wait that used to come before every command.

On the built-in simulator, 200 short commands went from 4.7 seconds to 2 milliseconds. Under conditions that imitate a 115200 bps line, 1.19 seconds only became 1.11. This article explains why it waited, how I removed the wait, and why the difference disappears.

## Why it waited

A U-Boot console just takes characters and sends characters back. Nothing marks the end of a reply. The only thing to rely on is the prompt, such as `=> `, that asks for the next input.

The trouble starts when leftovers from the previous command, or messages the device printed on its own, are still sitting in the receive buffer. If you send the next command anyway, you read that old output as the new reply.

Version 0.3.0 prevented this in a simple way. Before each command, it read and discarded input until nothing had arrived for 20 milliseconds. That is safe, but it costs 20 milliseconds even when nothing is left.

In a flash dump, this adds up. `dump()` repeats `md.b`, the command that prints memory in hex, 4 KiB at a time by default. For 256 KiB, that is 64 times.

## How I removed it

hwntools now remembers whether the previous command ended cleanly at the prompt. This is what 0.4.0 does before sending (comments left out).

```python
def _drain(self) -> None:
    if self.always_settle or not self._at_prompt:
        self.tube.clean(self.settle)
        return
    if self.tube.clean(0):
        log.debug("Unexpected output after the prompt; waiting for the line to settle")
        self.tube.clean(self.settle)
```

- **It ended at the prompt and nothing has arrived**: send without waiting.
- **It ended at the prompt but something has arrived**: the output is unexpected, so wait until the line is quiet.
- **The first command, or after a timeout or reconnection**: the state is unknown, so wait until the line is quiet.

`_at_prompt` is set to `False` right before a command is sent and returns to `True` only when the prompt is received. If an exception occurs partway, it stays `False`, and the next command automatically takes the careful path.

### The wait depends on the speed of the line

How long counts as "quiet" depends on the line speed. At 9600 bps, one character takes about 1 millisecond, so 20 milliseconds is only 20 characters. On a slower line, more may still be on its way.

So the wait became "the time for 20 characters, but at least 20 milliseconds".

```python
return max(0.02, 20 * self._char_time())
```

Some devices need longer. You can change the length with `UBoot(io, settle=0.1)`, or go back to waiting every time with `always_settle=True`.

### Not fooled by `=> ` in the middle of a line

I also fixed how the prompt is found. `md.b` prints the same bytes as text to the right of the hex.

```text
82000000: 3d 3e 20 00 ...    => .
```

If you dump the flash that holds U-Boot itself, the contents include the string `=> `. When that shows up in the right column, it looks just like the prompt, and the reply is judged finished partway through.

Version 0.4.0 accepts a prompt only at the start of a line.

## The results

I ran `benchmarks/bench_waits.py` from the repository on 0.3.0 and 0.4.0 from PyPI. These are the fastest of three runs, with Python 3.13 on a Mac.

| Condition | 0.3.0 | 0.4.0 |
| --- | ---: | ---: |
| Simulator: 256 KiB dump | 1,897 ms | 68 ms |
| Simulator: `version` 200 times | 4,699 ms | 2 ms |
| Pseudo-terminal and pyserial: 64 KiB dump | 1,725 ms | 39 ms |
| Pseudo-terminal and pyserial: `version` 200 times | 4,698 ms | 7 ms |
| Simulated 921600 bps line: 8 KiB dump | 757 ms | 548 ms |
| Simulated 115200 bps line: 2 KiB dump | 1,187 ms | 1,114 ms |

The 200 runs of `version` are easy to read. A little over 20 milliseconds, paid 200 times, almost entirely disappeared.

The shorter dumps are not only due to the wait. In 0.4.0, I also moved work such as parsing the `md.b` output to Rust, which cut the computing time (from 340 ms to 68 ms of CPU time for 256 KiB).

## At real line speeds, almost nothing changes

The last row of the table is the common case, 115200 bps. The difference is less than 10 percent.

`md.b` uses about 5 characters to show one byte. On a serial line, each character takes 10 bits, so 115200 bps carries 11,520 characters per second, or about 2.3 KB of contents. For a 16 MiB flash, just moving the data over the wire takes about 2 hours.

At the default 4 KiB, one `md.b` takes about 1.8 seconds. The 20 milliseconds before it are about 1 percent. However much you shave off there, 2 hours stay 2 hours.

The change helps in these cases:

- When you **send many short commands**, such as checking environment variables one by one
- When you can use a **fast line** such as 921600 bps
- When you **run tests on the simulator**

For a long dump, speed matters less than not having to start over when it is interrupted. `dump()` writes to a file as it goes, and the same call resumes where it stopped.

If you can attach an SPI clip to the board, you can also read the flash directly with flashrom. To get away from a slow serial line, changing the line is more reliable than trimming the wait.

## Try it yourself

It runs without a board.

```console
git clone https://github.com/hina-kura49/hwntools
cd hwntools
pip install "hwntools[serial]"
python benchmarks/bench_waits.py
```

The numbers here measure the library's own overhead in a simulated environment. They do not show the speed of real hardware. For an overview of hwntools, see [this article](/en/articles/hwntools/).
