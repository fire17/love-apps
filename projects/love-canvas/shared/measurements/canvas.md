# Canvas simulation measurements

Stock Blood and Love emitted byte-identical WebAssembly modules and byte-identical native libraries on one Apple M3 Max. This is evidence of matching code generation for a shared package. The measured differences cannot demonstrate a compiler speed advantage.

The build used the same isolated `canvas` workspace, release options, matching standard library stores, separate databases, and the same output file names in different directories. Both compilers accept the complete package including tests. The native target was macOS arm64. The browser target was wasm32-unknown.

| SHA-256 | Digest |
| --- | --- |
| Stock Blood | `531ecb9f3ac63330142e367e641e82d8ad5b1a044aca01cb620725816a6f95a4` |
| Love | `5f62ba310a4e49ebab870f44f096b080061da279bbc34dd94edeb8a6813d82a9` |
| Each native library | `7c77f5c0e573b651cfa3cf3a67e8386fdaf47ef2ceb42a1981f102f98b0398d7` |
| Each Wasm module | `1522e65897aacd4cbb12c4fe178949527b5da2637d4adaea9df2c7a7a242940c` |

## Behavior

Three example worlds and 96 further variants seeded with 2027 exercised steering parameters, contact settings and reactions. All four builds agreed on every word of the final state after 720 ticks per world. Both native builds refused truncated candidate frames without modifying live state. The two compilers share much of their implementation, so agreement cannot exclude a common bug.

## Time and instrumentation

The runner used Node v26.5.0. Each batch processed 36,000 guide and manual inputs through the Wasm boundary, motion, contact and event routing. All six permutations of the three modes ran once in warmup and three more times for measurement. The harness checked all final states and accumulated route values. No timed trials were discarded. The figures are medians in nanoseconds per step. Neither drawing nor a graphical host is in this workload.

| Game | Blood | Love | Love with stage timers |
| --- | ---: | ---: | ---: |
| Paper Run | 366.0 | 409.7 | 855.6 |
| Club Rally | 360.1 | 348.1 | 788.8 |
| Orbit | 471.7 | 425.3 | 925.0 |

Stage timers sample multiple boundaries, record totals and retain a bounded time series. Their cost is real. The untimed variants still perform validation, event routing and the common host work. These measurements do not isolate the baseline cost of instrumentation across the language. Both this run and an earlier run during another workload are preserved in the companion kit. Run the harness again on the target host before using any numbers for decisions.
