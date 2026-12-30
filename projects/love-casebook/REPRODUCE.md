# Reproduce a release experiment

No installation is required to play the bundled HTML. For local validation use Node 22 or later and Python 3.11 or later from the unpacked directory. No npm dependencies are needed for the command-line or simulator tests.

```sh
node run.cjs cases/rings.love.json --scan
node run.cjs cases/windows.love.json --scan
python3 ranges.py
python3 oracle.py --wasm
node make.cjs worlds.json Love-Casebook.html
```

The second command intentionally returns 1 because step 140 falls outside both passing intervals. Exit 0 means a passing proposal, 1 is a failed or unsupported proposal and 2 indicates a malformed request. Add `--stock` to run the stock compiler's product or `--frames` for full trace arrays. The reported guard outcome uses a copy of the seed as its target. The browser rechecks real live settings before applying a profile.

## Edit a history

The portable JSON format is `love.case/1`. The seed is a frame plus the event binding. Actions are single integers for controls and ten-element arrays for releases. The proposed profile has the same ten fields. The one-based `from` number identifies the first action controlled by that profile. The four integers in a check specify the step, frame field, comparison and required value.

For example, [163,8,0,2] means the score at step 163 must equal two. Field 9 counts misses, 16 records a catch (2) or miss (3) and 25 reports a reaction. Comparison 0 means equal, 1 means at least and 2 means at most. See shared/canvas/casebook.md for the complete interface. The proposed and recorded histories share the seed and controls. Command timestamps come from order, independent of host speed.

Edit examples.cjs to generate your own recordings or adapt a JSON file directly. Running `node examples.cjs` replaces the four built-in fixtures. Save any edits under new names first. The physical.json fixture is a browser export with two releases. The UI test writes its own capture, so preserve the supplied one for comparison with the original counts.

## Compare products

Use `python3 oracle.py` to include both macOS arm64 dynamic libraries. The Python simulator uses independent logic for movement, events, assertions and adoption. The 80 cases include authored traces, one browser export and 75 generated variations with a fixed seed. ranges.py independently scans every activation point of the four named histories and checks both Wasm products.

Run `python3 casebench.py` on Apple arm64 to write fresh native timing data. Keep the supplied replay-results.json as a baseline. The prior raw microbenchmark in evidence.json measures a different task, the per-tick Wasm bridge. The Agent Wayz study in wayz.json is from the earlier live map. These benchmarks exclude the cost of displaying the Casebook interface.

Build both products from shared/ with the corresponding compiler on PATH. Use separate compiler stores and output directories, with identical flags and filenames. For example, for the fork run the following from shared/.

```sh
lovec test canvas
lovec build canvas --release --emit cdylib -o ../bin/fork/canvas.dylib
lovec build canvas --release --target wasm32-unknown --emit cdylib -o ../bin/fork/canvas.wasm
```

Repeat with stock Blood and bin/stock. See shared/measurements/casebook.md and REVISION. The browser host and scaffolding instructions are in AGENT.md. To test Casebook in Chrome use study.cjs. The Firefox and WebKit tests are in engines.cjs. These tests use Playwright Core and the local browsers described in AGENT.md. The core runner and the desktop diagnostics are separate so that an agent can validate a case without rendering it.
