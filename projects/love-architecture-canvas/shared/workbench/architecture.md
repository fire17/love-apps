# Architecture canvas

An architecture is a runnable `lab.Design`. Its contract is a vision, a plan with one output, and a collection of named input overlays with expected answers. Use `lovec test core lab workbench` from the Love workspace to exercise the runtime, editable source and transition projection.

## Read a transition

Build the workbench package as a dynamic library for the host or for wasm32-unknown. The `love_map` and `love_release_map` exports take UTF-8 JSON in a byte slice followed by a mutable response buffer. The return value is the number of bytes written. Zero means no usable response. The host must reject a zero, an oversized response or a JSON error. Keep designs under 64 KiB each and requests under 256 KiB.

For `love_map`, pass a design, a previous World name, a current name and an optional override as a code string. All four keys must be present. The empty previous name starts cold. Use `"Base"` for initial values. An empty code string uses the supplied plan. A nonempty string is parsed as a complete XO listing within the design. The result contains the parsed plan, canonical bindings, evidence for every World and the picture for the requested transition. A passing mock-free design also yields a runnable program for its base inputs.

The picture contains the result, expected answer, number of formulas run and one station per part in declaration order. A warm station has a value, which may be the empty string. A write is an actual source update. A change compares the final value against the prior cache. A formula can run and produce an equal answer. In that case downstream formulas whose inputs remain equal need no work.

For example, remove a primary owner while an index still holds that same name. A first-nonempty lookup recomputes and returns the index entry. A view reading only this lookup and an unchanged permission stays cached. The output can fail a deletion requirement even though the cache is correct. Removing the stale fallback changes the lookup and the view together.

The implementation reconstructs the selected pair on a fresh graph. It reads the declared output, inspects cache entries without demanding idle formulas and checks its derived station count against the graph computation counter. Suite evidence replays the list in order, so per-World counts there can differ from an arbitrary transition. These counters exclude rebuilding the graph, parsing, checking the suite, serializing and displaying it.

## Protect the live contract

Send `active` and `draft` designs to `love_release_map`. It checks the name, vision, original input paths and defaults, output and expected result, and every original World including fact order and explicit overrides. Additional inputs and Worlds are permitted. All cases must pass, all mocks must be replaced and the source must round-trip. Only a successful reply returns the replacement design. Keep Live untouched on every failure.

The host owns selection, storage and installation. The call does not deploy a service, preserve arbitrary process state or prove general correctness. The reversible language here covers string inputs, mocks and eight fixed rules. See [the Workbench guide](README.md) for editing and review semantics. The game recorder has its own frame and replay model.
