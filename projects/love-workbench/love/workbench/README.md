# Love Workbench

One program can be an intention, a set of examples, an editable graph, and executable source. Workbench keeps these connected by making an explicit distinction between changing a contract and changing its implementation.

Start with the question “Which people should see a different answer?” A checked World gives permission for its observed answer to change. **All** original expectations must still pass. Internal nodes may change outside the selection, so this guarantee covers just the observed output. The experiment is bounded to deterministic string graphs.

## A reproducible repair

An old index remembers Mira after the authoritative owner has been cleared. Removing the fallback fixes three deletion cases at once. Selecting only one of those cases blocks the edit, even if the draft passes every test. The same change can be made by removing a wire, editing the second line below, or reviewing a proposal.

```blood
put xo.facts.owner("Mira")?
derive xo.wiki.lookup(["facts.owner"], lab.first)?
```

The exporter wraps the complete set of bindings in a native program using the Love graph and lab callbacks. Run with the Love compiler. Visual editing covers a subset of XO. The text parser accepts one binding per line, followed by `let _ = xo.drain(128)?` and `let answer = read xo.path`. Names use dotted ASCII identifiers. The editor rejects dollar signs in literal input values. A trailing ` // mock` marks an unfinished producer. Mocks prevent approval. Save experiment creates a portable copy of a structurally valid draft, including failing examples and mocks, while the active revision stays unchanged.

## Explore a missing fact

Suppose the very same empty owner and stale index are possible both before first sync and after deletion. The former should return Mira, the latter an empty name. No pure deterministic function of the two observed fields can meet that contract.

The editor identifies two such Worlds after resolving inherited values. A developer can introduce a boolean input like `history.deleted` in a separate revision. The selected Worlds receive true and all other Worlds receive false. Both old expectations stay in force. The program still fails until an implementation uses the new input. A real producer must eventually supply that fact.

## Inspect how the editor decides

[policy.blood](policy.blood) constructs the Plan that guards Apply. Inspection opens a copy of that same Plan on the relevant input combination. Seven negative tests and one positive test cover its three Boolean inputs. Changing all to any in the copy should break six tests. This experiment never replaces the running approval policy.

## Follow the implementation

- [origin.blood](origin.blood) builds a design from a promise and two examples.
- [edit.blood](edit.blood) handles selection, wiring, isolated proposals and fresh evaluation before approval. Search tries up to 32 edge removals or paired operator substitutions and returns the first acceptable draft.
- [contrast.blood](contrast.blood) finds conflicting requirements and introduces a missing fact.
- [source.blood](source.blood) parses supported XO bindings and produces source from a Plan. Text formatting is normalized.
- [bench.blood](bench.blood) and [view.blood](view.blood) compute and render the interactive editor. The portable browser shell owns browser events, file operations, presentation styles and the revision list.
- [The lab](../lab/workshop.blood) runs every World on the graph. Inspecting an intermediate value uses a separate disposable graph.

## Build and check

From the love workspace with the [fork compiler](../README.md#build-the-compiler) and its standard library on hand, run

```sh
lovec check .
lovec lint .
BLOOD_NO_VERDICT_CACHE=1 lovec test core lab workbench --timeout 480
lovec build workbench --release --target wasm32-unknown --emit cdylib -o desk.wasm
lovec build workbench --release --emit cdylib -o desk.dylib
```

Both targets expose `love_origin` and `love_workbench`. Pass UTF-8 JSON with the input pointer and length, output pointer and capacity. A nonzero return is the byte length of the response. Use the Session fields in [edit.blood](edit.blood), with op set to start for a new design. Subsequent actions supply the returned state plus op and arg. The inspection operation returns a Design and current World. This API assumes a local trusted session. It provides no remote authorization.

The example suite exercises the declared Worlds. It cannot establish correctness on every input, native and browser performance parity, or safety of arbitrary service replacement.
