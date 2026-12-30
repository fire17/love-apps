# Verification and reproduction

Run these commands from the extracted directory. The CLI needs Node 22 or later. The independent oracle uses the Python 3.11+ standard library. Browser interaction tests need Playwright Core and local browsers. Keep a copy of the results first since repeat runs of the study scripts write fresh measurements and captures.

```sh
node processes.cjs examples/dispatch.love order=3 order=8
node processes.cjs capture.json
LOVE_TARGET=stock node processes.cjs capture.json
node verify.cjs
python3 oracle.py --wasm
node make.cjs
node bundle.cjs
```

The first command runs tests and sends new orders through child processes. The CLI starts at the declared defaults. The browser also sends one demonstration input when a fresh system opens. The recording already includes that demonstration input.

The recorded browser session sends 3, 8, 3, installs a delivery subscriber and sends 3 again. The final value of sales is 108. Each run starts fresh processes and reports their IDs. Every delivery trace is checked against an in-process execution, and the recording's final state must match. PIDs vary. The CLI returns 1 for a failed initial test and 2 for malformed input, runtime failure or a refused replacement.

## Language source

The Love fork revision is 05c86c5e0dc443248a389649a0e5e3f22b7bef84. The shared folder contains the exact Flow package in an isolated workspace. The main Love workspace includes the additional packages exercised by the 61-test gate. Native libraries here target macOS arm64. WebAssembly builds target wasm32-unknown. Configure the toolchains with matching standard stores and separate databases. The original input compiler digests are recorded in COMPILERS. Repeat with matching flags on the same host.

```sh
cd shared
lovec test flow
lovec build flow --release --emit cdylib -o ../bin/fork/flow.dylib
lovec build flow --release --target wasm32-unknown --emit cdylib -o ../bin/fork/flow.wasm
blood-stock build flow --release --emit cdylib -o ../bin/stock/flow.dylib
blood-stock build flow --release --target wasm32-unknown --emit cdylib -o ../bin/stock/flow.wasm
cd ..
python3 oracle.py --measure
node make.cjs
node bundle.cjs
```

Use --wasm on other hosts until a corresponding native loader and build are available. The native test verifies all seven parsed plans and 768 generated receipts against both Wasm builds. The Python model independently computes all expected values, guard decisions, order of effects and truncation semantics. It does not independently parse the pseudocode.

The native timing loop uses 16 paired batches with alternating compiler order and a seeded shared shuffle of all 768 messages. It measures a Python loop, ABI calls, service interpretation, encoding and response copy. Prepare inputs before timing and compare every result after timing. No samples are discarded. pairs.json records all samples. The native libraries are byte-identical to each other, and the Wasm modules are byte-identical to each other. Timing differences between these identical products are variation on one machine.

## Browser and process checks

Set PLAYWRIGHT_CORE to the absolute directory containing your Playwright Core package. The original tests used 1.66.1 with Chrome and Firefox, and 1.54.2 with a compatible WebKit build on macOS 14.4. Use CHROME to set the browser executable. Use PLAYWRIGHT_BROWSERS_PATH for the matched builds.

```sh
node study.cjs
ENGINE=firefox node study.cjs
ENGINE=webkit node study.cjs
node preview.cjs
node host-test.cjs
```

The offline tests block HTTP requests. Each asserts that the example actually starts four workers. The separate loopback test starts a temporary server, rejects a POST without a session token, confirms four live worker PIDs, adds a fifth worker by editing the map, promotes the revision and checks the final state. The browser initiates loopback requests only in process mode. The host listens on an ephemeral loopback port with same-origin and per-session request checks. Use only trusted local files and test inputs. This is a development tool without remote authentication or durable state.

## Failures preserved

- The overpermissive guard passed the first positive checks while it charged and flagged the same order. The independent sales check exposes the extra 96. See examples/broken.love and examples/dispatch.love.
- A worker script URL was initially revoked immediately. WebKit silently used local execution while the screen appeared correct. Compare logs/webkit-before with logs/webkit-final. The page now retains the URL until worker termination and the tests check the actual count.
- verify.cjs simulates a late arithmetic fault, conflicting writes and cyclic feedback and checks rollback. It tests repeated input and equal state suppression and compares 120 ordered inputs with independent charge calculations. The strict repository check passed with its pre-existing stale Python allowlist warning.
