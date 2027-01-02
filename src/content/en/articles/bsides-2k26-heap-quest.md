---
title: "std::string over freed memory | BSides Algiers 2k26 Heap Quest writeup"
summary: "A use-after-free from C++ pass-by-value (glibc 2.39). I placed a Hero over a freed chest, overwrote the std::string pointer and length for arbitrary read and write, and wrote a ROP chain to the return address to get a shell."
comment: "A use-after-free from passing by value in C++ is something I could step on without noticing. The way rewriting a std::string leads to arbitrary read and write is beautiful."
---

A writeup of "Heap Quest", a pwn challenge from BSides Algiers 2k26 CTF. A use-after-free caused by C++ pass-by-value is turned into arbitrary read and write by overlapping a std::string.

> Recruit your heroes, collect your loot chests, and lead the party to glory.
> The appraiser only works on copies. Hope your chests follow the rule of three.

- Connection: `nc pwn-heapquest.challenges.bsides.shellmates.club 11406`
- Files: `chall` (x86-64 ELF, PIE enabled), `main.cpp`, `libc.so.6`, and other libraries
- Tags: rop, c++, largebin-attack, heap, pwn
- Flag: `shellmates{l4rg3b1n_gr3w_th3_p4rty_0n_4_h34p_qu3st}`
- When I submitted, 0 teams had solved it

The tags and the flag point to a largebin attack, but I solved it another way without one.

## First look

The libc is **glibc 2.39** (`Ubuntu GLIBC 2.39-0ubuntu8.9`). This version has tcache safe-linking and no longer has `__free_hook`.

The program has heroes (Hero) and chests (Chest).

```cpp
class Hero {
public:
    std::string name;
    int hp;
    virtual void attack() = 0;      // it has virtual functions, so a vptr sits at the start
    virtual ~Hero() {}
};
class Warrior : public Hero { ... };

class Chest {
public:
    char  *items = nullptr;
    size_t size  = 0;
    ~Chest() { delete[] items; }    // only a destructor
};

Chest chests[MAX_CHESTS];
```

Menu:

1. Recruit hero (`new Warrior(name)` and so on)
2. Rename hero (`h->name.assign(buf, len)`)
3. Show hero (`write(1, h->name.data(), h->name.size())`)
4. Attack
5. New chest (`new char[size]`, size 0x410–0x800)
6. Open chest (prints `size` bytes of contents)
7. Fill chest (reads `size` bytes into the contents)
8. Appraise chest
9. Drop chest
10. Leave party

## The hole

```cpp
void appraise(Chest c) {              // ← pass by value
    unsigned long gold = 0;
    for (size_t i = 0; i < c.size; i++)
        gold += (unsigned char)c.items[i];
    printf("The appraiser says this chest is worth %lu gold.\n", gold);
}                                     // ← c's destructor runs here

void appraise_chest() {
    ...
    appraise(chests[idx]);
}
```

`Chest` has a destructor (`delete[] items`) but no copy constructor. This breaks the C++ "rule of three" (if you write any of the destructor, copy constructor, or copy assignment, write all three).

Pass-by-value uses the compiler-generated copy, which copies the pointer as-is (a shallow copy). When the function returns, **the copy's destructor frees the same `items` as the original**. The original `chests[idx].items` still holds the freed address.

As a result, an appraised chest, even after being freed, can still be

- **read** with menu 6 (Open)
- **written** with menu 7 (Fill)

The line "The appraiser only works on copies" in the description is the answer itself.

## Approach

Chests are at least 0x410, so when freed they go into the unsorted bin, not the tcache. The next small `malloc` is carved from the start of this freed region.

Recruiting a hero runs `new Warrior` (a 0x40 chunk), so **the `Hero` lands on the start of a chest that we can still read and write**.

Layout of `Hero` (including libstdc++'s `std::string`):

| Offset | Contents |
|---|---|
| +0x00 | vptr (points to the virtual function table) |
| +0x08 | string pointer |
| +0x10 | string length |
| +0x18 | capacity (for short strings, the string itself is stored from here) |
| +0x28 | hp |

Through the chest's read and write, we can freely overwrite this `std::string`'s pointer, length, and capacity.

- Set the pointer to the address to read and the length to the length to read, then **Show hero** → read any address
- Set the pointer to the address to write, the length to 0, and the capacity to something large, then **Rename hero** → `assign` decides the capacity is enough and writes straight to that address → write any address

We never touch heap metadata, so we do not run into the checks in new glibc (safe-linking, unsorted bin checks, and so on).

## Exploitation

1. **Place two chests.** Create chest 0 at 0x500 and chest 1 at 0x420. Chest 1 is a wall so that chest 0 does not merge with the top of the heap when freed.

2. **Appraise chest 0.** The region is freed and goes into the unsorted bin. The pointer stays.

3. **Recruit a Warrior with a short name (`AAAA`).** The `Hero` is created at the start of chest 0 (offset 0). The short name keeps the string inside the `Hero` so no extra allocation happens.

4. **Get the PIE base.** Open chest 0 and read the first 8 bytes (the vptr). The `Warrior` table is at `0x5c08`, and the vptr points to `+0x10` of it, so base = vptr − `0x5c18`.

5. **Get the libc base.** Fill chest 0 with `vptr | address of puts in the GOT | 8 | 0x1000` and Show hero. `puts` in the GOT is at base + `0x5fa8`. libc base = value − `0x87cc0`.

6. **Get a stack address.** Use the same trick to read libc's `environ` (libc + `0x20bd58`). It points to the environment variable table, which gives an address near the top of the stack.

7. **Find where the return address is stored.** Read 0x400 bytes starting at `environ − 0x400`, and look for a value equal to "base + `0x2d80`". `0x2d80` is the address right after `main` calls `show_hero`.

   ```
   2d7b: callq show_hero
   2d80: jmp   ...
   ```

   We are reading from inside `show_hero`, so its return address is on the stack. `rename_hero` is called from the same `switch` in `main`, so **the return address is stored at the same address**. Because we search instead of hard-coding an offset, this does not depend on how many environment variables the server has.

8. **Write the ROP chain.** Fill chest 0 with `vptr | address of the slot | 0 | 0x1000`, then Rename hero with the next 32 bytes as the name.

   ```python
   chain = p64(libc + pop_rdi + 1)   # ret (16-byte alignment)
         + p64(libc + pop_rdi)       # pop rdi; ret
         + p64(libc + binsh)         # "/bin/sh"
         + p64(libc + 0x58750)       # system
   ```

   I found the offsets of `pop rdi; ret` (`5f c3`) and `/bin/sh` by searching the bytes of the provided `libc.so.6`.

9. **`rename_hero` returns.** The `ret` steps into the ROP chain and a shell starts. `cat flag*`.

## Output

```
hero @ chest+0x0 pie=0x5602ccd53000 strptr=0x5602ccd6c2e8
libc=0x7fadad60b000
environ=0x7f40a057fa98
ret slot=0x7f40a057f938
[+] Renamed.
uid=1001(ctf) gid=1001(ctf) groups=1001(ctf),1000(ubuntu)
shellmates{l4rg3b1n_gr3w_th3_p4rty_0n_4_h34p_qu3st}
```

It worked on the first connection to the real server.

## Takeaways

- C++ pass-by-value implicitly runs a copy and a destructor. If a class holding a raw pointer has only a destructor, you get a double free or a use-after-free.
- With a use-after-free, overlapping a different kind of object in the same place is powerful. Here I overlapped a `std::string`, so writing a pointer and a length was enough for arbitrary read and write.
- The path from `environ` to a stack address, and from the stack to the return address slot, is common in new glibc where `__free_hook` is gone.
- The intended solution seems to be a largebin attack (which is why chest sizes are limited to 0x410 and up), but I did not try it.
