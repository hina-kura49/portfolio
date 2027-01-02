---
title: "Three memory-safety bugs in bincode-next 3.1.1, found with Miri"
summary: "I reported three ways to reach undefined behavior in the Rust serialization crate bincode-next 3.1.1 from code without any unsafe: out-of-bounds pointer arithmetic, an out-of-bounds read, and uninitialized memory handed to callers. Fixed in 3.1.2."
comment: "Unsafe code written for speed usually assumes the other side keeps a promise. Sometimes nobody wrote that promise down. Also, fixed in under a day. Impressive."
---

bincode-next is a crate that converts Rust values to bytes and back. Version 3.1.1 had three problems that led to undefined behavior (a state where the compiler guarantees nothing) even when the caller wrote no `unsafe` at all.

- Affected: bincode-next 3.1.1
- Fixed in: 3.1.2 (2026-11-13)
- CVE IDs: not assigned yet (as of 2027-01-02)

| Advisory | Problem | Reachable from input alone? | Severity |
|---|---|---|---|
| [GHSA-ch5h-p749-f3m6](https://github.com/Apich-Organization/bincode/security/advisories/GHSA-ch5h-p749-f3m6) | Out-of-bounds pointer arithmetic (x86_64 only) | Yes | Medium |
| [GHSA-92qw-4j26-qrgp](https://github.com/Apich-Organization/bincode/security/advisories/GHSA-92qw-4j26-qrgp) | Out-of-bounds read | Needs input and a custom `Reader` | High |
| [GHSA-mgmj-p8px-8486](https://github.com/Apich-Organization/bincode/security/advisories/GHSA-mgmj-p8px-8486) | Uninitialized memory handed to the caller | Needs a custom `Reader` or `io::Read` | High |

## If safe code can reach it, the crate has to fix it

Code without `unsafe` is not supposed to cause undefined behavior in Rust. That promise holds only if libraries that use `unsafe` inside stay sound however safe code calls them. When safe code can reach undefined behavior, the library needs the fix, not the caller.

I used Miri to confirm each case. Miri interprets a Rust program step by step and detects out-of-bounds access and reads of uninitialized values. It finds problems that look harmless in a normal run.

## 1. A prefetch hint points past the allocation

The code that reads a `Vec` of integers asks the CPU to load upcoming data into the cache early. This is called a prefetch. The x86_64 version computed a position 64 bytes ahead without looking at how much data was left.

```rust
if j % 8 == 0 {
    core::arch::x86_64::_mm_prefetch(
        reader.slice.as_ptr().add(64).cast::<i8>(),
        // ...
```

A prefetch does not read the memory, so this looks harmless. In Rust, however, computing a pointer with `add` beyond the allocation (past the position right after its end) is already undefined behavior.

Ten bytes of input are enough.

```rust
let bytes: Vec<u8> = vec![1, 0, 0, 0, 0, 0, 0, 0, 0, 0];
let (v, _): (Vec<u64>, usize) =
    bincode_next::borrow_decode_from_slice(&bytes, config::standard()).unwrap();
```

```
error: Undefined Behavior: in-bounds pointer arithmetic failed: attempting to offset
pointer by 64 bytes, but got alloc39789+0x1 which is only 9 bytes from the end of the allocation
```

The aarch64 version in the same macro checks `reader.slice.len() > 64`. Only the x86_64 version lacked it. Running the test as is on an Apple silicon Mac reports nothing, so I ran Miri with `--target x86_64-unknown-linux-gnu`.

I have not seen real memory corruption from this. It is probably harmless on today's CPUs and compilers.

## 2. The length of the returned slice is not checked

`Reader` is a trait for the source of the data, and callers can implement it themselves. Its `peek_read(n)` method shows the next n bytes without consuming them.

The code that reads variable-length integers assumed that the returned slice always had n bytes.

```rust
if let Some(bytes) = read.peek_read(9) {
    let b = unsafe { *bytes.as_ptr() };
    // ... for some marker bytes, reads the next 8 bytes with read_unaligned
```

The 3.1.1 documentation for `peek_read` does not say that it must return exactly n bytes. Returning whatever is left near the end of the data is a natural implementation.

```rust
fn peek_read(&mut self, n: usize) -> Option<&[u8]> {
    let end = (self.pos + n).min(self.buf.len());
    Some(&self.buf[self.pos..end])
}
```

Give this `Reader` a single byte, `253`, which means "an 8-byte integer follows". The crate then reads 8 bytes outside a 1-byte allocation.

```
error: Undefined Behavior: memory access failed: attempting to access 8 bytes,
but got alloc43175+0x1 which is at or beyond the end of the allocation of size 1 byte
```

The tests for this problem also crashed with SIGSEGV when run without Miri. The value read is returned as the decoded result, so under some conditions nearby memory could leak.

The readers that ship with bincode-next return `None` when there is not enough data, so they are not affected. The problem needs a custom `Reader` that returns a short slice. I did not check whether any published crate has one.

## 3. Uninitialized memory is handed to the caller

To read a `Vec<u8>`, `String` or `[u8; N]`, version 3.1.1 allocated memory and passed it, still uninitialized, to the caller's `Reader::read` as `&mut [u8]`.

If the caller looks at the buffer first, it reads uninitialized memory.

```rust
fn read(&mut self, bytes: &mut [u8]) -> Result<(), DecodeError> {
    for b in bytes.iter() {          // looks at the contents before writing
        if *b == 0xAA { self.observed += 1; }
    }
    // then fills every byte correctly
```

```
error: Undefined Behavior: reading memory at alloc43152[0x0..0x1], but memory is uninitialized
```

This implementation keeps the promise to fill the whole buffer. The standard library's documentation for `io::Read` also makes the caller of `read` responsible for initializing the buffer.

The original bincode 2.0.1 filled the buffer with zeros using `vec![0u8; len]` before passing it on. It appears that bincode-next dropped this step and introduced the bug.

Data sent by an attacker cannot reach this problem on its own.

## The fix: stop trusting the caller's implementation

Version 3.1.2 changed the following.

- **First bug**: the x86_64 code now also checks `reader.slice.len() > 64`.
- **Second bug**: the length is checked before use, as in `read.peek_read(9).filter(|b| b.len() >= 9)`.
- **Third bug**: the reads go through a new function, `read_uninit`. It copies the data that `peek_read` shows, or fills the buffer with zeros before handing it to the caller. The documentation for `Reader::read` now says that the buffer is initialized.

## Timeline

Times are in Japan time.

| Time | Event |
|---|---|
| 2026-11-13 1:03 | Reported by email to the address in SECURITY.md |
| 2026-11-13 15:31 | Maintainers replied that they had confirmed all three |
| 2026-11-14 0:20 | Advisories published along with 3.1.2 |

It took less than a day from report to publication.

## Lessons

- `unsafe` code cannot rely on a safe trait being implemented in a certain way. Callers do not know about a promise that is not documented, and the compiler will not stop them from breaking it. The length check belongs on the receiving side.
- When the same routine is written separately for each CPU, compare the versions side by side. The first bug came from a check that one version had and the other did not.
- A clean run on your own CPU says nothing about code for another one. Miri can switch the target.
