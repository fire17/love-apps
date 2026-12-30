# Love Replay

A World asks about one output in an independent scenario. A timeline describes a stream of atomic writes and tests several outputs on one live graph. The two checks complement each other.

Open [Private by default](privacy.json) to see four revisions under the same seven steps. Each passes the nine original Worlds. The second revision hides a revoked owner on the main card and still discloses it through the search preview. The third revision guards both paths. The fourth passes every recorded step but depends on a nonempty index. Sending a previously unseen empty index after promotion exercises live recovery.

## Reproduce the check

Run these commands from the love workspace with the fork compiler. For compiler setup see [Love](../../README.md).

```sh
lovec check .
lovec lint .
BLOOD_NO_VERDICT_CACHE=1 lovec test core lab workbench --timeout 480
lovec build lab --release --target wasm32-unknown --emit cdylib -o lab.wasm
lovec build workbench --release --target wasm32-unknown --emit cdylib -o workbench.wasm
lovec build --release relay.main -o love-relay
```

The executable [timeline tests](../timeline_tests.blood) also exercise two paths the recorded examples miss. After approval, live inputs can change before activation. A difference in just one extra output vetoes the swap, including a rollback. After activation the current implementation can disagree with the first approved version on a new input. In a checked environment the original version then serves the same batch before the caller receives a result.

## Contract format

The history in privacy.json has format `love.timeline/1`. Its revisions contain ordinary Workshop designs and its timeline is shared. Submit one Trial by combining a single revision's design with the timeline. All edits to wires and source leave the timeline unchanged.

- Declare 1–16 unique ports, including the primary output. Each has a path and kind. A predicate produced by present, same, all or any has kind bool with literal string values true or false. All other producers have kind text. These are checked representations over the existing string graph.
- Declare 1–64 frames with distinct names. Each has writes and expected arrays of path/value facts. The first frame sets every input. Following frames retain omitted values. An empty writes array samples the current graph. Duplicate writes and writes to non-inputs fail.
- Every frame asserts every port exactly once. Order is immaterial. A missing output or invalid type is an error. A logical mismatch is a recorded result. Readiness also requires the original World suite and the absence of mocks.
- Each design and timeline has a 64 KiB limit. Encoded Trial requests are bounded at 128 KiB. The report is bounded at 1 MiB. The socket framing limit includes JSON escapes, so large Trials may require fewer frames. Local APIs operate on trusted data.

## Running service

Use the [station protocol](../designs/README.md). An empty environment accepts `stage_checked` with the serialized Trial in arg. This establishes the first candidate and fixes the timeline. Only this design may start that environment. All later candidates use `stage` with just the design. Replacing the timeline in place is refused. A new contract needs a new environment. Ordinary environments created with stage keep their original single-output behavior.

Review and promotion still require the current ticket. A candidate must pass the retained timeline, its own suite and retained World contracts. Activation and rollback compare every declared port with current data. Read a declared value with `observe` and a port path. Undeclared paths are refused. `recovery` returns the first divergent path after automatic recovery, or an empty string. An explicit installation clears that marker.

A checked slot retains the first approved graph and runs a replacement on the same inputs. It compares all registered outputs before responding. If any answer differs, the trusted graph already has the new data. It supplies the answer, the generation advances and any pending proposal, approval and rollback target are cleared. A pinned replacement must preserve its generation, so it checks isolated copies first and refuses a divergent batch without changing either live graph. The slot owner serializes operations. This is intended for equivalent pure implementations. Intentional behavior changes require a new contract and a separate environment. There is extra work and memory while both implementations run. The existing computed field counts the serving graph only.

This prevents a replacement from returning an answer different from the reference on observed paths. The baseline can itself be wrong. Unregistered paths, side effects, process crashes and durable or distributed recovery are outside this protocol. The relay is local and in memory.

## Browser and native entry points

[Timeline evaluation](../timeline.blood) supplies love_timeline, love_from_worlds and the underlying typed functions. love_from_worlds imports one design by expanding independent Worlds into complete writes. [The editor](../../workbench/timeline.blood) exports love_monitor for opening a trial or editing its code or edges. [Live stations](../live.blood) expose love_stations for a bounded tape of up to 128 commands. Browser replay uses the same station decisions as the native relay. Host callers pass an input pointer and byte count, followed by an output pointer and byte capacity. Responses use UTF-8 JSON. A zero byte count indicates a failed or oversized frame.
