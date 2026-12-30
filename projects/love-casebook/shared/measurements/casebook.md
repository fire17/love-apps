# Recording and replay measurements

The experiment exercises [the case API](../canvas/casebook.md) on macOS 14.4 arm64. The same source directory was built with the two compilers from [the earlier Canvas comparison](canvas.md), using independent databases, release options and matching target paths. The complete Canvas package including replay now produces these SHA-256 values.

| Artifact | Stock Blood and Love |
| --- | --- |
| macOS arm64 library | `e2b2815bede260279b4d2bbebb7cb8e93f3c8b5a7e36e818dacaa46749cb4a43` |
| wasm32-unknown module | `a96ff2fd60f43092b8241b4c3726a8fb21d5d7b062af1f9d0532bc7328692c63` |

Four authored cases, a browser capture and 75 deterministic generated cases yielded 1,200,808 signed 32-bit trace words per build across both paths. A separate Python implementation compared every field of every action on each of the four builds, then also compared installation outcomes and the complete destination buffer. There were 40 approvals, 21 failed checks and 19 refusals for missing evidence. These fixtures exercise both event bindings and multiple releases. They include capped scores, tick rollover, manual input and the automatic guide.

For the four authored fixtures, both Wasm products and the separate simulator agreed at all 1,285 possible activation steps. This was an exhaustive scan of their recorded sequences, without assuming that passing points form a single interval.

| Case | Steps | Passing takeover steps |
| --- | ---: | --- |
| Missed ring | 274 | 1–158 |
| Extra points | 336 | 1–184 |
| Late repair | 401 | 1–176 |
| Two passing windows | 274 | 1–137 and 150–153 |

## Native replay

The harness replays each of the four cases as recorded and with the proposed rules, including failed proposals. One batch comprises 100 repetitions of these eight evaluations with preallocated buffers. Python measures elapsed time around the calls through ctypes and the loop, with parsing, rendering and output verification outside the interval. Every batch checks row counts and output digests. Six warmup pairs precede 24 measured pairs, alternating execution order. No timed trials were dropped. The kit contains all raw samples and input hashes.

The median was **23.56 µs** per trace under the Blood label and **25.86 µs** under the Love label. Love's labeled time was higher in this run. The libraries have identical bytes, so these measurements do not identify a compiler performance difference. They illustrate the danger of ranking identical code on a shared machine. No result for a different operating system or CPU follows from this experiment.
