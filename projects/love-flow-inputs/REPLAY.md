# Verify Flow Studio with structured inputs

Run from this extracted directory. The prebuilt HTML opens offline. For the checks, use Node 22+ and Python 3.11+. Work on a copy to preserve the supplied evidence.

## Reproduce

```sh
node make.cjs
node bundle.cjs
node check-inputs.cjs
LOVE_TARGET=stock node check-inputs.cjs
node record-test.cjs
node verify.cjs
node processes.cjs examples/print.love 'job={sets:2, pages:5}'
node audit.cjs print-session.json
python3 replay-inputs.py
```

The two builders use the original working names Love-Flow-Studio.html and Love-Flow-Processes.cjs. Compare them to the Inputs downloads. The kit includes runtime, interface, scheduler, worker code and the shared Flow package. COMPILERS identifies the original compiler builds. The underlying fork revision is 05c86c5e0dc443248a389649a0e5e3f22b7bef84.

To repeat the UI test, set PLAYWRIGHT_CORE to the installed playwright-core module directory and CHROME to a Chrome executable. Run node check-ui.cjs. The script opens a temporary loopback server, tests both variants in fresh contexts, drives the actual form and release controls, saves each recording, clears state and imports the recording through the file chooser. No network services are needed.

## Failure and repair history

1. The previous planner treated job as a scalar and rejected value.pages. See logs/before and logs/runtime-before.js. The new adapter recognizes structured literals, binds the worker's fields and rejects shape or integer errors before any dispatch. The shared Flow runtime evaluates formulas.
2. A test harness expected a diagnostic on the service declaration. The first invalid read is on the following line. The corrected assertion checks line 12. See logs/line-test.txt and examples/print-rename.love.
3. The visual mapper keeps the renamed producer field and supplies the missing total as an alias. This only works for a flat emitted record with an identifiable producer. Removing a whole event, changing required external input fields or migrating persistent state needs a different design.
4. The alternate implementation in examples/print-regression.love counts an extra sheet on every even set count. All four declared tests use three sets. Rehearsal catches input two because it uses two sets. The review control blocks promotion until an author explicitly accepts changed behavior. The supplied recording uses the compatible version.
5. The initial browser test assigned a file directly before activating the app's import handler. The revised test uses the real Open a file control and verifies both the exported and restored state. The test also checks that the page stays within the viewport at 390 CSS pixels. This is browser emulation on a Mac.
6. The independent Python oracle checks every input, ticket, causal parent, output and state across five transitions including the initial zero. It compares both full process traces after excluding PIDs. The JS audit recomputes each recorded review and verifies that a changed review count fails. It checks consistency, not identity or permission. Older recordings without review metadata can still use processes.cjs.

## Results and limits

- Each toolchain ran 96 generated record inputs through four process roles and 328 deliveries. The replacement took effect after input 48. Both finished at 448. See logs/inputs-fork and logs/inputs-stock.
- The earlier record regression ran 128 inputs and 526 deliveries. The scalar regression also passed. See logs/old-records and logs/old-scalar.
- Both browser variants rejected a missing numeric field, exposed the hidden regression, installed the compatible change, preserved 28, advanced to 32 and restored the four-action recording. See logs/final-ui, logs/audit and logs/replay.
- Both Wasm files are identical. Their SHA-256 is a69e13e93cd0f4ae7d85b33c99822639eb71561d0578d5f2e0a3141020a8aab0. These runs establish behavior for this sample and these cases. They cannot show a speed advantage. The heavily loaded host was unsuitable for comparative timing. No portable performance claim follows.
- Rehearsing a long history costs extra work proportional to the number and complexity of events. The current UI reports the count and the first divergence. Investigating each affected event and turning it into a new test remains a follow-up.

To regenerate the Wasm artifacts, use the matching standard stores and isolated compiler caches in the shared workspace. Reproduce the original release flags for both compilers.

```sh
cd shared
lovec build flow --release --target wasm32-unknown --emit cdylib -o ../bin/fork/flow.wasm
blood-stock build flow --release --target wasm32-unknown --emit cdylib -o ../bin/stock/flow.wasm
```
