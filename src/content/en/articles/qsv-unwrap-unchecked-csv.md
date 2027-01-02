---
title: "Undefined behavior in qsv on a CSV with a short row (GHSA-7qmm-8x89-3xwr)"
summary: "The stats and frequency commands in qsv, a CSV tool, hit undefined behavior when rows have different lengths. An unwrap_unchecked assumed every row could be read. The latest version had already fixed it when I reported it. Fixed in 24.0.0."
comment: "I looked at an old version, reported it, and it had been fixed long ago. Thanks to the maintainer for publishing it anyway. Check the latest version first. That one's a note to myself."
---

qsv is a CSV analysis and processing tool written in Rust. If you gave `qsv stats` or `qsv frequency` a CSV whose rows had different lengths, it ran into undefined behavior (a state where the compiler guarantees nothing).

- Affected: versions before 24.0.0
- Fixed in: 24.0.0 (2026-10-05)
- Severity: Medium
- Weakness: CWE-758 (reliance on undefined behavior)
- Advisory: [GHSA-7qmm-8x89-3xwr](https://github.com/dathere/qsv/security/advisories/GHSA-7qmm-8x89-3xwr)
- CVE ID: not assigned yet (as of 2027-01-02)

The developer had found and fixed this before my report arrived. The advisory was published so that people on older versions would know to upgrade.

## Cause: assuming every row can be read

`stats` takes the CSV one row at a time. This is the code in 16.1.0.

```rust
for row in it {
    // safety: we know the row is Ok because we're using an iterator
    // Note that `stats` assumes a valid CSV, so we don't check for CSV errors
    // in this performance-critical path
    let row_result: csv::ByteRecord = unsafe { row.unwrap_unchecked() };
```

`row` is a `Result`, which holds either a row that was read or an error. `unwrap_unchecked()` takes the value out on the assumption that it succeeded. If it holds an error, the behavior is undefined.

The comment says the row is known to be `Ok` because it comes from an iterator. But an iterator only guarantees that there is a next item. Whether that item is `Ok` depends on the file.

In qsv, `flexible`, the setting that allows rows of different lengths, is `false` by default. In that case the `csv` crate returns `Err(UnequalLengths)` for a row that does not match the header. **No special option is needed: a CSV with one uneven row breaks the assumption.**

`frequency` had the same pattern in two places.

## Reproduction: running the same loop under Miri

I could not build all of qsv 16.1.0 on my machine. Instead, I took out only the loop in question and used the same `csv` crate.

```rust
let mut rdr = csv::ReaderBuilder::new()
    .flexible(false)
    .from_reader(&b"a,b,c\n1,2\n"[..]);
for row in rdr.byte_records() {
    let _rec: csv::ByteRecord = unsafe { row.unwrap_unchecked() };
}
```

The header has three columns and the next row has two. First, a test without `unsafe` confirmed that this row really is an `Err`. Then I ran the code above in Miri, a tool that detects undefined behavior.

```
error: Undefined Behavior: entering unreachable code
```

For what happens in the real program, see [issue #4611](https://github.com/dathere/qsv/issues/4611) by the developer. According to the issue, in the released binaries `stats` died with SIGTRAP and `frequency` with SIGSEGV, both without printing any message.

## Impact: analyzing a CSV from someone else

Uneven CSV files are common. They come from spreadsheet exports and manual edits, without any bad intent.

If qsv is part of a larger pipeline, the contents of a file are enough to stop it. Crashes are all that has been confirmed. I have not confirmed code execution or data leaks.

If you cannot upgrade right away, the advisory suggests making the rows equal first.

```sh
qsv fixlengths input.csv -o fixed.csv
```

## The fix: stop at the first error and show it

Since 24.0.0, both commands stop at the first read error and report it ([#4614](https://github.com/dathere/qsv/pull/4614)).

## Timeline

Dates are in Japan time.

| Date | Event |
|---|---|
| 2026-02-16 | 16.1.0 released, the version I looked at |
| 2026-09-16 | The developer found the bug and opened issue #4611 |
| 2026-10-05 | 24.0.0 released with the fix |
| 2026-11-13 | I reported the problem in 16.1.0 |
| 2026-11-23 | The maintainer published the advisory |

My first report went by email to the address in SECURITY.md and bounced. I sent it again through GitHub's private channel, and the maintainer retired the old address.

## Lessons

- Look at the latest code and the existing issues before reporting. I had only checked the copy of 16.1.0 on my machine. Opening the latest version would have shown that it was already fixed.
- A "safety" comment next to `unsafe` is a good place to start. Take the reason it gives and look for input that breaks it.
- `unwrap_unchecked` is only justified when success has been checked right before it. The contents of an outside file do not give you that.
