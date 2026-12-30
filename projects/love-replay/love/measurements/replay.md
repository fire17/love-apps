# Replay code generation comparison

**Result on one Apple M3 Max running macOS 14.4** — the matched lab libraries produced by stock Blood and the Love fork were byte-identical for macOS arm64. The two corresponding WebAssembly modules were also byte-identical. Timing these matched native libraries measures noise on the same machine code. This test provides no evidence of a speed advantage for either compiler.

The first attempt to build the whole Love workspace with stock Blood stopped at contextual XO syntax in the demo and probe. For the common-language comparison, both compilers built the very same isolated workspace with core, memory and lab. No application logic was translated. Neither the source editor nor compiler throughput is in this comparison. The two builds used separate fresh compiler databases, matching standard library stores, the same target options and the same file names in distinct directories.

| SHA-256 | Value |
| --- | --- |
| Stock compiler | `531ecb9f3ac63330142e367e641e82d8ad5b1a044aca01cb620725816a6f95a4` |
| Love compiler | `5f62ba310a4e49ebab870f44f096b080061da279bbc34dd94edeb8a6813d82a9` |
| Both native libraries | `d85f927747146e65b9e58df9a5d849d9c47977c126bb760201dc9b67fa57961a` |
| Both WebAssembly modules | `15fee78b1c8f77675cec51ca6c49a64813adc27547cc87afdc0ce51d265c480f` |
| Input corpus | `33f2ef518d62d9f8a106f8022b400653a918942d03d85ec224922d30dc8c7749` |
| Native responses | `034132a2b10d943239b08d4ff23e0163386122cb05f15017471cfc30013ea635` |

## What ran

A pass calls love_timeline on all four revisions of [Private by default](../lab/timelines/privacy.json) and love_stations on three complete release histories. It includes JSON loading in the library, evaluation, output serialization, Python foreign function calls and copying each reply. The requests are pre-encoded. The test checks complete replies before measuring and after every timed group. The two native libraries were loaded at different addresses. Their outputs also matched both WebAssembly builds.

The 20 raw pairs retain every run. The harness warmed each library twice, shuffled ten stock-first and ten Love-first pairs with seed 70991, then ran three complete passes per timed group. CSV times are for groups in nanoseconds. Median per pass was 0.768 ms for stock and 0.783 ms for Love. The paired Love/stock duration ratio had median 1.013, quartiles 0.979 and 1.082 and range 0.712–1.454. Load was high, near 68 for the one-minute average. Differences in a single short run should never be treated as a compiler win. There was no physical test on another OS or architecture.

The separate Love Replay kit includes the exact inputs, programs, raw results, verification scripts and native libraries. A follow-up should vary implementation and hardware under fixed acceptance criteria, and separate shadow evaluation costs from compiler costs. A service that also checks a second implementation does additional work.
