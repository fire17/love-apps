# Reproduce Love Replay

The HTML embeds Love's two WebAssembly modules. Run it offline. The native libraries and relay in this bundle are macOS arm64 builds. The cross-target checks compare native code with WebAssembly on that host. No other physical operating system is represented.

The source checkpoint is [fca0646](https://github.com/fire17/Love/tree/fca0646aa9c0655a0ba4c3780dbf34323f4f7979/love). The workspace lives under love. The lab timeline engine, station state machine and editor rendering are in Love. The browser host contains JavaScript, HTML and CSS. Browser tests use Playwright. Python runs independent checks, packaging and a local socket client.

## Verify a clean copy

On the original platform with Python 3 and Node.js installed, run these from the extracted directory.

```sh
shasum -a 256 -c SHA256SUMS.txt
python3 pack.py
python3 verify.py
python3 regression.py bin/love-relay
python3 pair.py --verify
```

The manifest covers the shipped files. Re-running the checks may rewrite example histories or diagnostic logs. Work in a fresh copy. Use a full path to playwright-core in PLAYWRIGHT_CORE and set CHROME to the Chrome binary if the Mac default is unavailable. Then run `node browser.cjs`. It launches a fresh offline context at four widths, downloads the edited history and replays the release controls. The physical phone experience remains untested.

## Evidence

- logs/test, logs/check and logs/lint cover the Love workspace. logs/ratchet and logs/kaizen cover the repository checks.
- logs/v1.json through logs/v4.json preserve the complete timelines. logs/expanded.json shows v4 failing six output assertions after the previously missing event becomes a test.
- logs/verify covers 150 seeded histories of 12 frames with three output checks each. The reference implementation calculates expected values separately. Its 838 intentional differences count mismatched application outputs in the bad candidate, all correctly detected by the evaluator. Ten malformed cases are rejected. Test inputs include blank values, multiline text and multiple writing systems.
- The browser exported session.commands.json and recovery.commands.json. The second export uses an independent environment when replayed by verify.py. The extra unseen.commands.json covers the pinned case, a failed activation, automatic recovery and stale approval. Logs include native Unix socket replies and a comparison with WebAssembly. All data is synthetic.
- logs/comparison and logs/pairs.csv record matched application builds. Four seeded revisions and three exact release tapes were replayed on each. Both native library files matched byte for byte. The two WebAssembly modules also matched. The small timing difference gives no evidence of a faster compiler or runtime. The original whole-workspace stock attempt failed on Love-only XO syntax, recorded in logs/full-workspace. The actual comparison uses only the unchanged common packages in shared. See [measurement notes](love/measurements/replay.md).

## Build with lovec

Build lovec and its matching standard library from the fork as described in love/README.md. Provide the native toolchain, wasm-ld and the appropriate standard library store. The compiler binaries are external dependencies.

```sh
cd love
lovec check .
lovec lint .
BLOOD_NO_VERDICT_CACHE=1 lovec test core lab workbench --timeout 480
lovec build lab --release --emit cdylib -o "$PWD/../bin/lab.dylib"
lovec build lab --release --target wasm32-unknown --emit cdylib -o "$PWD/../bin/lab.wasm"
lovec build workbench --release --target wasm32-unknown --emit cdylib -o "$PWD/../bin/workbench.wasm"
lovec build --release relay.main -o "$PWD/../bin/love-relay"
cd ..
python3 pack.py
```

To reproduce the two isolated builds, place the matching stock and fork compilers on PATH as blood-stock and lovec. Set LOVE_BUILD to a writable directory containing the corresponding standard library stores at sdk/std-store and sdk/love/std-store. Use a new cache parent. Run `bash twins` followed by `python3 pair.py --verify`. For new timings use `python3 pair.py` in a copy because this replaces logs/pairs.csv. Preserve the original results for comparison.

## Use the native relay directly

Use a private, short, empty directory under /tmp on macOS. Run the following in a single shell with the kit as the working directory. Wait for ready before sending commands.

```sh
room="$(mktemp -d /tmp/lovetest.XXXXXX)"
sock="$room/replay.sock"
bin/love-relay "$sock" &
```

```sh
python3 live.py "$sock" trial stage_checked privacy.json --revision 1
python3 live.py "$sock" trial review owner --ticket 1
python3 live.py "$sock" trial promote --ticket 1
python3 live.py "$sock" trial stage privacy.json --revision 4
python3 live.py "$sock" trial review owner --ticket 2
python3 live.py "$sock" trial promote --ticket 2
python3 live.py "$sock" trial put '[{"path":"index.owner","value":""},{"path":"facts.owner","value":"Ada"}]'
python3 live.py "$sock" trial observe search.preview
python3 live.py "$sock" trial recovery
python3 live.py "$sock" trial stop
```

Expect generation 3, preview Ada, and recovery path search.preview. Pinning before the divergent write instead refuses that write and keeps the same generation. Commands are local and lack a durable request ledger. Do not automatically repeat an uncertain write. Read the [protocol and boundaries](love/lab/timelines/README.md) before experimenting.

