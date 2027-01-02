---
title: "I built hwntools, pwntools for hardware"
summary: "hwntools is a library for working with UART, U-Boot, SPI flash and JTAG, and for examining the firmware you extract, all from one Python file."
comment: "UART, SPI, JTAG: a different tool every time, and it was getting tedious. I thought it would be so much easier if I could write it all in one file, like pwntools for CTFs."
---

hwntools is "pwntools for hardware". From one Python file, you can work with a UART console (the serial port inside a device), U-Boot (the program that runs at startup), a Linux shell, JTAG and SPI flash, and then examine the firmware you extracted. It is published under the MIT License.

[hina-kura49/hwntools on GitHub](https://github.com/hina-kura49/hwntools)

## Why I built it

When you examine hardware, the tools change at every stage. UART needs a terminal program, SPI flash needs flashrom, and JTAG needs OpenOCD. After extraction come binwalk and unblob. Each has its own usage and output format.

The steps between them are manual. You power-cycle the device, stop U-Boot, log the output of `md.b`, turn it back into a binary, unpack it and search inside. Then you do it all again for the next device.

CTF players have [pwntools](https://github.com/Gallopsled/pwntools). Whether the target is a process or across the network, you write the same `recvuntil` and `sendline`, and the steps you took remain as a script. I wanted the same for hardware, so I built hwntools.

## What it does

The README divides the first day with a device into four stages.

- **Connect**: Find the console and its speed (baud rate). `autobaud()`, `serial()`
- **Get in**: Stop autoboot and boot into a root shell once. `ub.interrupt()`, `ub.inject_bootargs()`
- **Dump the flash**: Read it through U-Boot, an SPI clip or JTAG. `ub.dump()`, `Flashrom().read()`, `OpenOCD`
- **Examine it**: Unpack it and look for credentials and weak boot settings. `hwn fw analyze`

![hwn fw analyze unpacking firmware and listing what it found](https://raw.githubusercontent.com/hina-kura49/hwntools/main/docs/assets/demo.gif)

Other features:

- **Feels like pwntools**: `recvuntil`, `sendline`, `interactive`, `log.progress`, `p32`, `flat`, `cyclic`, `xor`, `hexdump` and others keep the same names wherever the meaning carries over. It does not depend on pwntools itself.
- **Built-in simulator**: Even without a board, you can run the same calls against the simulator that comes with it.
- **`hwn learn`**: A course inside the terminal with a virtual router as the target. It has nine short lessons, including reading UART, finding the baud rate, stopping U-Boot, dumping the flash, examining the firmware, getting a shell, JTAG and a final CTF. It needs no device and no network.
- **Rust tools included**: fwsift, bootlint, baudhound and mcpwarden come prebuilt (0.4.0 and later).

## How to use it

```console
pip install hwntools              # or: uv pip install hwntools
pip install "hwntools[serial]"    # + pyserial, for real serial ports
pipx install "hwntools[serial]"   # just the hwn command, in its own environment
```

It runs on Python 3.10 or later on Linux, macOS and Windows. It uses `flashrom`, `openocd`, `unblob` and `binwalk` if they are installed.

This example stops U-Boot and dumps the SPI flash over the serial console.

```python
from hwntools import *

ub = UBoot(serial("/dev/ttyUSB0", 115200)); ub.interrupt()    # now power-cycle the target
ub.run("sf probe; sf read 0x82000000 0x0 0x1000000")          # flash -> RAM
ub.dump(0x82000000, 0x1000000, out="flash.bin")               # RAM -> file, resumable
```

If you don't have a device yet, start with the course.

```console
pip install hwntools && hwn learn
```

![The list of lessons in hwn learn, lesson 1, and the message for passing it](https://raw.githubusercontent.com/hina-kura49/hwntools/main/docs/assets/learn.gif)

The full guide is in the [documentation](https://hina-kura49.github.io/hwntools).

## How it works

- **The core does not depend on other Python packages.** You add pyserial with `hwntools[serial]` only when you use a real serial port.
- **Less waiting before commands (0.4.0).** It no longer waits 20 milliseconds every time. I measured the difference in [a separate article](/en/articles/hwntools-adaptive-wait/).
- **Dumps can be resumed.** If `ub.dump()` stops partway, the same call picks it up again.
- **It waits for an unplugged adapter (0.4.0).** With `serial(..., reconnect=True, reconnect_timeout=60)`, it waits for a USB serial adapter to come back. It finds the same adapter again by USB VID, PID and serial number, and reopens it with the same settings. `UBoot.dump()` continues from the last chunk it finished.
- **Write it on the simulator first (0.4.0).** `FakeUBoot` answers `sf probe` and `sf read`. You can write and test "copy the SPI flash to RAM, then dump the RAM" before the board arrives.
- **Writes have a guard.** Writing to flash or to the U-Boot environment raises `SafetyError` unless you pass `force=True`.

## Limits and what comes next

- Automatic baud rate detection, OpenOCD, SPI flash and the connection to the Rust tools are still experimental. I have only tested them on simulated devices, so reports from real hardware are welcome in [Issues](https://github.com/hina-kura49/hwntools/issues).
- Use it only on devices that you own or have permission to test.
- Before wiring anything, check the signal voltage of the device (1.8 V, 3.3 V or 5 V).
- Read [Safety and legal](https://hina-kura49.github.io/hwntools/safety/) in the documentation before you start.
- If you find a vulnerability in hwntools itself, please report it privately as described in `SECURITY.md`.
