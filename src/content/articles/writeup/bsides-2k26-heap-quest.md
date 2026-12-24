---
title: "解放済みの領域に重なる文字列を書き換える｜BSides Algiers 2k26 Heap Quest writeup"
slug: bsides-2k26-heap-quest
date: 2026-12-19
kind: writeup
field: security
summary: "C++ の値渡しで起きる解放後使用の問題（glibc 2.39）。解放済みの宝箱に Hero を重ね、std::string のポインターと長さを書き換えて任意の読み書きを作り、戻り番地に ROP を書いてシェルを取るまでの記録。"
comment: "C++ の値渡しで解放後使用が起きるの、気づかないうちに踏みそう。std::string の中身を書き換えて任意の読み書きにつなぐ流れがきれい。"
draft: true
status: "⏳ 2027/01/12 公開予定"
queue: 25
---

BSides Algiers 2k26 CTF の pwn の問題「Heap Quest」の writeup。C++ の値渡しが生む解放後使用を、std::string を重ねることで任意の読み書きに変える。

> Recruit your heroes, collect your loot chests, and lead the party to glory.
> The appraiser only works on copies. Hope your chests follow the rule of three.

- 接続先: `nc pwn-heapquest.challenges.bsides.shellmates.club 11406`
- 配布物: `chall`（x86-64 ELF、PIE あり）・`main.cpp`・`libc.so.6` ほかライブラリ一式
- タグ: rop, c++, largebin-attack, heap, pwn
- フラグ: `shellmates{l4rg3b1n_gr3w_th3_p4rty_0n_4_h34p_qu3st}`
- 提出した時点で、解いたチームは 0 だった

タグとフラグは largebin attack を指しているが、それを使わない別の道で解いた。

## 最初に見たもの

libc は **glibc 2.39**（`Ubuntu GLIBC 2.39-0ubuntu8.9`）。tcache の safe-linking があり、`__free_hook` はもう無い版。

登場するのは「勇者（Hero）」と「宝箱（Chest）」。

```cpp
class Hero {
public:
    std::string name;
    int hp;
    virtual void attack() = 0;      // 仮想関数があるので、先頭に vptr が入る
    virtual ~Hero() {}
};
class Warrior : public Hero { ... };

class Chest {
public:
    char  *items = nullptr;
    size_t size  = 0;
    ~Chest() { delete[] items; }    // デストラクターだけある
};

Chest chests[MAX_CHESTS];
```

メニュー:

1. Recruit hero（`new Warrior(名前)` など）
2. Rename hero（`h->name.assign(buf, len)`）
3. Show hero（`write(1, h->name.data(), h->name.size())`）
4. Attack
5. New chest（`new char[size]`、大きさは 0x410〜0x800）
6. Open chest（中身を `size` バイト出す）
7. Fill chest（中身に `size` バイト読む）
8. Appraise chest
9. Drop chest
10. Leave party

## 穴

```cpp
void appraise(Chest c) {              // ← 値渡し
    unsigned long gold = 0;
    for (size_t i = 0; i < c.size; i++)
        gold += (unsigned char)c.items[i];
    printf("The appraiser says this chest is worth %lu gold.\n", gold);
}                                     // ← ここで c のデストラクターが走る

void appraise_chest() {
    ...
    appraise(chests[idx]);
}
```

`Chest` にはデストラクター（`delete[] items`）があるのに、コピーコンストラクターが無い。C++ の「rule of three」（デストラクター・コピーコンストラクター・コピー代入のどれかを書くなら 3 つとも書け）に違反している。

値渡しでは、コンパイラが作るコピーが使われ、ポインターをそのまま写す（浅いコピー）。関数を抜けるとき、**コピーのデストラクターが元と同じ `items` を解放する**。元の `chests[idx].items` には解放済みの番地が残る。

その結果、鑑定（Appraise）した宝箱は、解放後も

- メニュー 6（Open）で**読める**
- メニュー 7（Fill）で**書ける**

問題文の「The appraiser only works on copies」がそのまま答え。

## 考え方

宝箱は 0x410 以上なので、解放すると tcache ではなく unsorted bin に入る。次に小さい `malloc` が来ると、この解放済みの領域の先頭から切り出される。

勇者を雇うと `new Warrior`（0x40 のチャンク）が走るので、**`Hero` が、まだ読み書きできる宝箱の先頭に重なる**。

`Hero` の中身（libstdc++ の `std::string` を含む）:

| オフセット | 中身 |
|---|---|
| +0x00 | vptr（仮想関数の表を指す） |
| +0x08 | 文字列のポインター |
| +0x10 | 文字列の長さ |
| +0x18 | 容量（短い文字列のときは、ここからが文字列の置き場） |
| +0x28 | hp |

宝箱の読み書きで、この `std::string` の「ポインター・長さ・容量」を好きに書き換えられる。

- ポインターを読みたい番地に、長さを読みたい長さにして **Show hero** → 任意の番地が読める
- ポインターを書きたい番地に、長さを 0、容量を大きくして **Rename hero** → `assign` は「容量が足りている」と判断して、その番地へそのまま書く → 任意の番地に書ける

ヒープの管理情報には一切触らないので、新しい glibc の検査（safe-linking、unsorted bin の検査など）とぶつからない。

## 攻め方

1. **宝箱を 2 つ置く。** 宝箱 0 を 0x500、宝箱 1 を 0x420 で作る。宝箱 1 は、宝箱 0 を解放したときにヒープの末尾（top）と合体しないための壁。

2. **宝箱 0 を鑑定する。** 領域が解放されて unsorted bin に入る。ポインターは残る。

3. **Warrior を短い名前（`AAAA`）で雇う。** `Hero` が宝箱 0 の先頭（オフセット 0）に作られる。短い名前にするのは、文字列が `Hero` の中に収まり、余計な確保が起きないようにするため。

4. **PIE の土台を得る。** 宝箱 0 を Open して先頭 8 バイト（vptr）を読む。`Warrior` の表は `0x5c08` にあり、vptr はその `+0x10` を指すので、土台 = vptr − `0x5c18`。

5. **libc の土台を得る。** 宝箱 0 に `vptr | GOT の puts の番地 | 8 | 0x1000` を Fill して Show hero。GOT の `puts` は土台 + `0x5fa8`。libc の土台 = 値 − `0x87cc0`。

6. **スタックの番地を得る。** 同じ手で libc の `environ`（libc + `0x20bd58`）を読む。環境変数の表を指していて、スタックの上のほうの番地が分かる。

7. **戻り番地の置き場を探す。** `environ − 0x400` から 0x400 バイトを読み、値が「土台 + `0x2d80`」の場所を探す。`0x2d80` は `main` が `show_hero` を呼んだ直後の番地。

   ```
   2d7b: callq show_hero
   2d80: jmp   ...
   ```

   いま読んでいるのは `show_hero` の中からなので、その戻り番地がスタックに載っている。`rename_hero` も `main` の同じ場所の `switch` から呼ばれるので、**戻り番地の置き場は同じ番地**になる。オフセットを決め打ちせずに探すので、サーバーの環境変数の量に左右されない。

8. **ROP を書く。** 宝箱 0 に `vptr | 置き場の番地 | 0 | 0x1000` を Fill し、Rename hero で次の 32 バイトを名前として送る。

   ```python
   chain = p64(libc + pop_rdi + 1)   # ret（16 バイト境界の調整）
         + p64(libc + pop_rdi)       # pop rdi; ret
         + p64(libc + binsh)         # "/bin/sh"
         + p64(libc + 0x58750)       # system
   ```

   `pop rdi; ret`（`5f c3`）と `/bin/sh` の位置は、配られた `libc.so.6` をバイト列として検索して求めた。

9. **`rename_hero` が戻る。** `ret` が ROP を踏み、シェルが立つ。`cat flag*`。

## 実行結果

```
hero @ chest+0x0 pie=0x5602ccd53000 strptr=0x5602ccd6c2e8
libc=0x7fadad60b000
environ=0x7f40a057fa98
ret slot=0x7f40a057f938
[+] Renamed.
uid=1001(ctf) gid=1001(ctf) groups=1001(ctf),1000(ubuntu)
shellmates{l4rg3b1n_gr3w_th3_p4rty_0n_4_h34p_qu3st}
```

本番への接続 1 回目で通った。

## 学び

- C++ の値渡しは、コピーとデストラクターを暗黙に走らせる。生のポインターを持つクラスにデストラクターだけ書くと、二重解放か解放後使用になる。
- 解放後使用で「別の種類の物」を同じ場所に重ねると、強い。今回は `std::string` を重ねたので、ポインターと長さを書くだけで任意の読み書きになった。
- `environ` からスタックの番地、スタックから戻り番地の置き場、という流れは、`__free_hook` が無くなった新しい glibc でよく使う。
- 想定解は largebin attack（宝箱の大きさが 0x410 以上に限られているのは、そのため）と思われるが、試していない。
