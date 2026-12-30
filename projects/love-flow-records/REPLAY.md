# Replay the records experiment

This snapshot contains the Love Flow engine from 05c86c5e0dc443248a389649a0e5e3f22b7bef84. The record syntax and transport bridge are local Studio changes. All paths below are relative to this extracted directory. Use Node 22+ and Python 3.11+. No server or account is needed to open Love-Flow-Records.html.

## What changed

1. The previous scalar planner rejected the record at line 7. See logs/before.txt and logs/runtime-before.js. The previous editor remains a separate build.
2. The new planner validates record shapes and translates each field expression to scalar operations with a source line map. Each worker reconstructs one record only after all its fields succeed. The work is inside runtime.js, including the syntax adapter and worker code. Numeric parsing, expression validation and arithmetic still run in Love. The scalar shared/flow package is unchanged.
3. Open **Build story** to try the incompatible field rename. The reader on line 11 still needs kg, so the editor blocks the draft before dispatch. Reusing the latest valid plan also keeps old consumers from seeing half a signal. Adding cost while keeping kg succeeds. The record remains one event even with three consumers.
4. The first independent test incorrectly omitted terminal state notifications. See logs/oracle-failure.txt. The oracle now expects xo.loaded whenever it changes, including when no service subscribes to that state. The engine still emits its original notifications. The tests also force a divide by zero in the second field after a provisional write and check that the next valid event resumes from unchanged state.
5. The first UI displayed truncated record values. The revised service cards show field names and values in rows. An inspector keeps all fields accessible when more than three are present. Select **+ Service**, choose load and use a field button to write a new subscriber into the draft.

## Reproduce

These commands regenerate the same assets and local evidence. Work in a copy to retain the originals.

```sh
node make.cjs
node bundle.cjs
node record-test.cjs
LOVE_TARGET=stock node record-test.cjs
node verify.cjs
python3 replay-records.py
node processes.cjs examples/freight.love crates=4 crates=9
node processes.cjs freight.json
node Love-Flow-Records-Processes.cjs
```

The final command starts an optional loopback server. Open the printed URL to use separate OS processes. The two builders write Love-Flow-Studio.html and Love-Flow-Processes.cjs. These are byte copies of the respective Records downloads under their original build names. The replay script compares the two target traces after removing process IDs and checks expected fields, readers, branch decisions, outputs, preserved state and the total independently in Python. It writes logs/fork-replay.json and logs/stock-replay.json.

For browser checks, set PLAYWRIGHT_CORE to a local playwright-core module directory, and CHROME to the browser executable. Run node record-browser.cjs. The test starts its own loopback server and loads both studio variants in separate browser contexts. It verifies the broken proposal is blocked, sends another event on the live branch, swaps implementations, checks the retained total and creates a new consumer from the visual editor.

## Rebuild the underlying engine

Use the isolated shared workspace and separate compiler caches and SDKs. COMPILERS contains the original compiler digests. Repeat with matching release flags for both.

```sh
cd shared
lovec build flow --release --target wasm32-unknown --emit cdylib -o ../bin/fork/flow.wasm
blood-stock build flow --release --target wasm32-unknown --emit cdylib -o ../bin/stock/flow.wasm
```

## Scope

Both prebuilt wasm32 products have SHA-256 a69e13e93cd0f4ae7d85b33c99822639eb71561d0578d5f2e0a3141020a8aab0. They are byte-identical. Both passed 128 generated inputs and 526 deliveries each, with five OS process roles per run. The regression suite also ran the scalar plans. This is a compatibility check of the same host adapter and engine behavior. There is no independent cross-platform timing result. The browser used Chrome on one heavily loaded Apple silicon Mac. Frame timing and process startup shown in the UI include host scheduling and startup delays. No changes here prove a speed or parity advantage over stock Blood.

Next, support record-valued external input forms and make an incompatible rename repairable through a checked visual mapping. Test the mapping against previously saved recordings before any release.
