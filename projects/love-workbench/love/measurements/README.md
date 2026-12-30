# Measurements from the first Love build

The [comparison design](protocol.md) and [runtime experiment](allocation.md) have different purposes. These runs exercise one graph. They cannot establish language-wide leadership.

## Native graph

Thirty balanced pairs per row. Each invocation creates the graph, applies 8,192 updates, drains the queue and reads the result. Every measured invocation returned 12,010,380. Time columns show medians in milliseconds. The ratio is the median of paired A/B times. Higher than one favors B. Intervals are the paired median bootstrap percentiles from the protocol. The two individual medians need not divide to the paired median.

| A vs B and raw samples | A ms | B ms | A/B | 95% interval |
| --- | ---: | ---: | ---: | ---: |
| Blood vs Love, original runtime | 12.482 | 13.929 | 0.857 | 0.734–1.186 |
| Old vs revised runtime, Love compiler | 15.586 | 5.315 | 3.246 | 2.312–4.334 |
| Blood vs Love, revised runtime | 4.798 | 4.581 | 0.948 | 0.798–1.439 |

The host was an Apple M3 Max, macOS 14.4, 16 cores and 64 GiB. LLVM was 20.1.8. The upstream minimum for the macOS target is 15. This machine was under heavy shared load with concurrent builds. Inspect [initial](initial-comparison.json), [runtime](runtime-comparison.json) and [revised](revised-comparison.json) summaries for observed load averages. These are exploratory results. A bootstrap interval describes the observed pairs and cannot control host load or other systematic error.

In the second row only, the columns named stock and love in the raw file mean the old and revised algorithms, respectively. Both binaries came from the same Love compiler. In the first and third rows they mean exactly Blood and Love with the same algorithm on both sides.

## What changed

The control is [Blood 347a5d8](https://github.com/anomalyco/blood/tree/347a5d8c46006fc84a95affff73a202f941c3ba5). The first raw comparison used [the first graph](https://github.com/fire17/Love/tree/df0130a5cd235ec7f44f5ffe9b286f6007a9bc77/love). Both compilers were built from source using the Blood 0.0.26 bootstrap in development mode. Generated programs used release mode. Each standard library came from the same inputs, sealed against the corresponding compiler. Disassembly from llvm-objdump 20 with raw bytes suppressed and the two filename header lines removed matched across 33,182 lines. Its SHA-256 was 7b532137da740c71171662f6254cd1865e7046b7de269c35c6b8bef23fa417a9. Both pairs of WebAssembly modules were byte-identical within their respective targets.

The algorithm comparison used [88edd02](https://github.com/fire17/Love/tree/88edd02f9a8fb369b2792e07fcc08f4ea2593553/love) and [91a725c](https://github.com/fire17/Love/tree/91a725c2854cbe196f89fac2e6ce388253e7fa81/love). The error fallback cleanup in the former produced identical original disassembly. The latter reuses traversal storage, avoids a duplicate check for singleton batches and moves callback results. The optimized Blood and Love disassemblies matched under the same comparison. Both versions of the algorithm are expressible in Blood.

The bootstrap profiler measured [180.6 KiB before](profile.txt) and [48.1 KiB after](optimized.txt) on the 64-update ordinary-method program. This is about 73.4% less cumulative allocation on this input. It trades some permanent node metadata for less temporary storage. This figure describes allocated bytes only. It does not establish an equivalent drop in peak resident memory, CPU time or energy.

## Targets

The original profile sweep records the target string found in the generated LLVM shards and the result of compiling them to object files using Clang. Each digest covers the concatenation of shards in alphabetical filename order. Twelve targets reached the object stage. The remaining eight require device or simulator SDKs for iOS, tvOS, watchOS and visionOS. An object file does not establish a usable application.

The original numerical check ran on native macOS arm64 and on both WebAssembly variants in Node. On macOS x86-64, the default build hit an unsupported AVX instruction under Rosetta. A separately compiled generic CPU build passed. Both Linux architectures passed inside QEMU with both musl and glibc. The original ARM64 musl program required ARMv8.2 with dot-product and large system extensions. It failed on a Cortex-A72 model and passed on the QEMU max model. The generic CPU build passed on Cortex-A72. Keep these failures in view when choosing deployment targets. Native Windows, Android and Apple mobile deployment remain unverified. Cross builds and emulated runs have no speed ranking here.

An additional Windows x64 test used generic CPU IR with the MinGW linker. Its linker warned about the MSVC directive section. The harness supplied Blood's own two named fallback symbols and the MinGW spelling of the stack helper. Wine 10 initially timed out during setup. The resulting program later exited successfully twice and a control command returned its intended exit code of 37. This is a compatibility experiment. It cannot establish native Windows support.

The revised graph was checked against 384 generated plans containing 10,364 parts. A separate evaluator checked the expected value, verdict, number of computed formulas, mock names and dependency lists. Native arm64 and WebAssembly reports matched. A distinct suite covers callback delivery, graph validation, reader replacement, environment isolation and recovery. The checked sample points are finite.

The observed median paired speed ratio for the runtime revision was 3.246. The two matched compiler intervals both include 1. These data support continuing the runtime work. They provide no evidence of a general speed advantage over Blood. The comparison excludes other programming languages, startup, energy, memory peaks, realistic request mixes, tail latencies, compiler throughput and production operation.
