# Rebuild and verify

The architecture engine is in the Love fork at commit 8bb1b1ffe9e8f39e322cb578a3a7a658fcb45555. The companion browser host and project files live in this kit. Open Love-Architecture-Canvas.html directly. For command line replay use Node 22 or later and Python 3.11 or later from the unpacked folder. Standard libraries suffice for the engine and the independent checker.

## Recreate a change

```sh
node project.cjs memory.json --from Base --world Deletion
node project.cjs memory.json --repair experiment.json
node project.cjs experiment.json --from Base --world Deletion --release
node project.cjs experiment.json --stock --from Base --world Deletion --release
node make.cjs
python3 oracle.py --wasm
```

The first command deliberately exits 1. Three stored expectations fail. The second writes only to a new file. It uses Love's suggestion search to generate a candidate and keeps the original graph in Live. The next two commands validate the proposed change without installing it. Compare the reports with original.report.json and proposed.report.json. Open experiment.json in the browser using the folder button. The equivalent project is bundled as proposed.love.json.

The CLI accepts a design, a Workshop history or an Architecture project. A Workshop uses its first revision by default. Pass `--revision 2` for its second version. An Architecture file uses its draft. The `--source` option takes editable XO bindings as shown by Source, excluding the program wrapper. Exit 0 means a ready design or successful proposal, 1 means incomplete evidence, and 2 means invalid input or refused operation. The program field of a ready report is a source file. To run the exported example use Love from the native folder.

```sh
cd native
lovec build --dev paper.main -o ../bin/paper
../bin/paper
```

It prints the JSON string "Mira" for Base. For each actual World use the graph harness. The native example is the checked base program and has no browser dependency.

## Rebuild both engines

From shared, use independent compiler databases and the corresponding standard libraries. The following pairs reproduce the build options. Substitute the paths to your own toolchain. Use the same source and the same libraries throughout a pair. The two input compiler digests are listed in COMPILERS. The four library digests are in logs/digests. Paths and toolchain versions may affect binary identity on another host.

```sh
cd shared
lovec test core lab workbench
lovec build workbench --release --emit cdylib -o ../bin/fork/workbench.dylib
lovec build workbench --release --target wasm32-unknown --emit cdylib -o ../bin/fork/workbench.wasm
blood-stock build workbench --release --emit cdylib -o ../bin/stock/workbench.dylib
blood-stock build workbench --release --target wasm32-unknown --emit cdylib -o ../bin/stock/workbench.wasm
cd ..
node make.cjs
python3 oracle.py
python3 measure.py
```

The included libraries target macOS arm64. On another platform run `python3 oracle.py --wasm` until a native build and loader are available. The Python checker independently evaluates each node and every expected answer. It compares all ten project revisions across five examples plus 60 seeded graphs with shuffled declarations. Each graph includes every previous and next World pair plus all cold starts. It checks seven release decisions on each build as well.

The timing protocol uses 16 paired rounds. Each round shuffles all 472 authored transitions once for both sides, reversing tool order on alternate rounds. Requests are serialized before timing. The wall clock includes a Python loop, native ABI calls, graph and suite evaluation, report encoding and copying output bytes. Equality is checked before and after timing. No sample is discarded. paired.json holds every batch duration in nanoseconds, compiler product digests, initial and final host load. A rerun replaces this file. The measured native binaries are byte-identical, so noise between labels cannot demonstrate faster code.

## Test interactions

Set PLAYWRIGHT_CORE to an absolute path to the Playwright Core package. Set CHROME to the browser executable if needed. Use installed browsers. The test here used Playwright Core 1.66.1 for Chrome and Firefox and 1.54.2 for the compatible WebKit build on macOS 14.4.

```sh
node smoke.cjs
ENGINE=firefox node smoke.cjs
ENGINE=webkit node smoke.cjs
node preview.cjs
```

All three tests reject HTTP requests. Chrome also exercises drag placement, persistence, import and export, a narrow viewport and playback. The narrow viewport is not a hardware mobile test.

For the separate Agent Wayz interaction study, supply a local checkout of the revision recorded in wayz.json with its development tools, and Python Playwright with Chrome installed. Run `python3 compare.py /path/to/agentwayz`. It creates a temporary home with a synthetic five-place trace, starts a loopback server and checks two actual map drags on each app. There are six trials per app with alternating order. A midpoint position test rejects a gesture if it did not move the map. The raw frame intervals, JavaScript heap estimates and Chrome task durations are in wayz.json. Only pan responsiveness on these two views is compared. A session viewer and a graph editor do different work.

## What changed during development

* The first station implementation tried to infer recomputation from dirty descendants. Removing a primary value while preserving the fallback exposed an unchanged intermediate. The final version uses direct value changes and asserts that the count agrees with the graph. See the equal-intermediate test in shared/workbench/atlas_tests.blood and the before and after reports.
* A top-level browser function collided with a reserved window property. The first screen was blank. The assembled application now has its own scope. All three browser tests require actual rendering and user interactions.
* An early narrow layout placed controls over the intent and scaled the three columns too small. The narrow layout now moves editing tools below the graph, reduces horizontal spacing and stacks the compared graphs. See small.png.
* The full Love workspace passed 57 selected tests with verdict caching disabled, plus check and lint. The repository ratchet passed and the strict gate completed with an existing warning about two stale Python allowlist entries. The included shared workspace is narrower and omits the separate game package.
