# Love Flow for tool authors

Use the language reference to write a plan and [the four bundled examples](stock.love) to test bindings. This kit has two entry points. Preview runs in a fresh environment. The supervised runtime maintains a live environment until the host exits.

## Preview in a browser or Node

Copy [preview.mjs](preview.mjs) and [flow.wasm](flow.wasm) into the consuming tool's bundle. Supply the trusted WebAssembly bytes directly. The local monitor server serves its own web UI and examples only. It does not expose these library files.

```js
import { createPreview } from './preview.mjs'
import { readFile } from 'node:fs/promises'

const preview = await createPreview(await readFile('./flow.wasm'))
const draft = await readFile('./mock.love', 'utf8')
const sample = preview(draft, { name: 'add', value: 8 })
if (!sample.ok) throw Error(sample.message)
console.log(sample.plan.routes, sample.trace, sample.frame)
const candidate = await readFile('./stock.love', 'utf8')
const checked = preview(candidate, { action: 'check' })
if (!checked.ok) throw Error(checked.message)
```

In a browser, pass an ArrayBuffer or Uint8Array from the build system in place of the Node file reads. The module imports nothing. Each call creates a new instance from a shared compiled module. Consider a Web Worker for large previews. A standalone check knows only the candidate. The live supervisor also checks the running contract, current view and pending incident.

## Control a live environment

[Start the local host](HOST.md) or start `./engine` directly. Keep one process open for the whole experiment. The engine expects UTF-8 JSON, one object per line, with all seven fields. The HTTP adapter accepts the same fields at `POST /command` and supplies defaults for omitted fields. Include its exact local Origin and a new `X-Love-Request` identifier per mutation. Reuse the same identifier when retrying that mutation. After an uncertain response inspect before continuing.

```json
{"action":"inspect","source":"","name":"","value":0,"generation":0,"owner":"","incident":0}
```

| Action | Supply | Effect |
| --- | --- | --- |
| inspect | No other fields | Current release, states, view frame, incident and last input trace |
| simulate | source, name, value | Prefer mock bindings, run from defaults without changing live state |
| check | source | Require implementations and preserved tests, run isolated checks and validate views |
| swap | source, generation | Repeat checks, retain existing state, publish code and frame together |
| send | name, value, generation | Run one external input with bounded event waves |
| rollback | generation | Restore the previous code if its view can render the current state |
| claim | owner, incident, generation | Take an unclaimed open incident |
| resolve | owner, incident, generation | Probe the exact failure privately before closing, preserving live state |

The owner follows the Flow dotted identifier syntax. An owner is a label with no authorization guarantees. In automatic mode a local responder additionally supplies `name="recovered"` on resolve. This atomically checks that the original input recovered and there has been no additional fault on this ticket. An unhandled input is never silently reapplied during resolution.

### Reading a report

- Read `ok` for the command result, `accepted` for an in-memory journal mutation and `message` for context. A failed send can record an incident. An invalid draft can return the active plan for context. Check `source` and `ok` before adopting a preview.
- `generation` increments on a release change, including automatic fallback. Reject a stale generation and re-inspect. `revision` counts committed external inputs. A successful retry counts once. `tests` counts passed declared examples on check or swap. `canRollback` indicates a saved release. It still needs a valid frame when selected.
- `plan.requests` and `plan.purposes` are authored intent. `plan.routes` is the set of possible paths. `trace` is ordered evidence of an actual attempt. The fields are wave, process, service, topic, value, kind and source line. A zero line denotes scheduler metadata. The monitor displays a result after the command finishes.
- `traceCommitted` applies to the most recent send or its inspection. On retry, discard every effect before the retry marker. If the retry fails, discard both attempts. Read `traceError` even when the inspect command succeeds. A committed input with no subscribers may have an empty trace. Check and simulation traces never commit.
- `states` and `frame` are arrays of name/value pairs. Use the frame of declared views for the active screen. It can change at a code swap even when the revision stays constant. A provisional emission in a trace may have been discarded.
- `healed` refers to the current send. The first unresolved incident retains `incident`, `fault`, `incidentInput`, `incidentStates`, `incidentSource`, `open`, `owner` and `incidentRecovered`. Additional faults appear in their own command reports. Save those reports if separate histories are required. On close the saved input, checkpoint and source are cleared. A successful probe does not prove the mathematical result is correct. Add an expected-output test.
- `GET /changes?after=N` wakes on a journal change or a 12-second timeout without invoking the engine. Use the last `X-Love-Records` header value for N. Read inspect when notified. This is a coalescing notification, not a durable event log.

## Scope and reproducibility

The Flow engine handles bounded integer events and pure operations. A process name identifies a logical group in this scheduler. All groups share one native worker. The local host can restore a failed worker from a bounded in-memory journal. The mechanism cannot undo external payments, file writes or arbitrary native calls. It does not survive the loss of the host process.

From the parent outputs folder, the local Mac toolchain can rebuild both artifacts into a private temporary directory.

```sh
sdk="$PWD/Love Lens"
out="$(mktemp -d)"
export BLOOD_CC=/opt/homebrew/opt/llvm@20/bin/clang
export BLOOD_STD_STORE="$sdk/std-store"
export BLOOD_DB="$out/db"
export PATH="/opt/homebrew/opt/lld@20/bin:$PATH"
cd Love/love
"$sdk/lovec" check flow supervisor
"$sdk/lovec" lint flow supervisor
BLOOD_NO_VERDICT_CACHE=1 "$sdk/lovec" test flow core dispatch checkout lab workbench supervisor --timeout 480
"$sdk/lovec" build supervisor.main --offline --release -o "$out/engine"
"$sdk/lovec" build flow --offline --release --target wasm32-unknown --emit cdylib -o "$out/flow.wasm"
```

From the runtime directory, run `python3 -B host_tests.py`, `python3 -B care_tests.py` and `node preview-tests.mjs`. With matching local Playwright engines, run `node browser-smoke.cjs` for Chromium, then set `ENGINE=firefox` or `ENGINE=webkit` for the other engines. All hosts opened by these tests are disposable. The standalone tests require Node 20+ and the native host requires Python 3.9+.
