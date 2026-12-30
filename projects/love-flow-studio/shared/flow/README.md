# Flow

Flow is an executable pseudocode subset for designing event-driven systems. This package compiles text into a small service plan and interprets deliveries. The scheduler can send those deliveries to separate workers or processes using the same compiled library.

```text
system Meter
input sample = 2
state xo.total = 0

process Collector
  service count on sample
    when value > 0
    let delta = value * 2
    set xo.total = xo.total + delta

process Display
  service panel on xo.total
    emit reading = value

test sample 3 -> reading 6
```

## Contract

Declare inputs and state before processes. Each service belongs to the most recent process. A service subscribes to one input, state path or emitted topic. Multiple services can subscribe to the same topic. A mock has the same syntax as a service and represents a provisional implementation. Indentation is for humans. Blank lines and lines starting with # or // are ignored.

Each invocation sees its incoming integer as `value`, the state snapshot and any earlier locals. Write one operation per line. Separate tokens with spaces. Dotted names use ASCII letters, digits and underscores. A segment cannot start with a digit. An expression has up to 31 terms including operators. Multiplication, division and remainder bind more tightly than addition and subtraction, followed by comparisons. Operators at a given level associate left. Split larger expressions with `let`. Values and intermediate results must remain within ±1,000,000,000. Integer division truncates toward zero.

A false `when` stops the rest of the service. Earlier effects stay in the receipt. A `set` updates that invocation's view of state and produces an event only on change. A write of the current value is recorded as `same`. An `emit` always publishes. A fault produces no receipt. No side effect is externally visible at this boundary.

The host starts every test at the declared initial state with the named input and compares either the final state field or the last matching emission. A missing emission fails the test. Tests, including expected answers, are part of the release contract.

## Host responsibilities

A message wave delivers all queued events to matching subscribers against the same snapshot. Collect all responses before committing this wave. Apply receipts in incoming event order and then service declaration order. Publish the next wave from the ordered effects. Different invocations writing the same state in a wave cause a conflict, even if both values agree. On any fault discard the entire root input, including earlier provisional writes. The reference scheduler bounds an input to 64 waves, 256 deliveries and 512 messages per wave.

For a running replacement, retain old state and input declarations, initials and all earlier tests. Refuse mocks, absent checks and failing suites. Stage new states at their defaults. Swap between completed inputs. A finite replay covers only the tested stimuli and local pure operations. External effects need their own transaction and recovery protocols.

## Library surface

Build from the Love workspace with `lovec test flow` and `lovec build flow --release --target wasm32-unknown --emit cdylib -o flow.wasm`. For a native library omit the target and choose a platform-appropriate output name. The exported functions take input and mutable output byte slices and return a byte count. Zero rejects a malformed or oversized buffer. Treat any returned JSON fault as an error.

- `love_plan` accepts UTF-8 pseudocode, up to 32 KiB. The JSON plan includes input defaults, state, services, source lines and checks.
- `love_deliver` accepts JSON containing a compiled service, a vector of state signals and an event signal. The reply lists ordered effects and the guard status. The host must supply the service from a validated plan.

An application can contain up to 64 services, 64 state paths, 32 inputs and 32 tests. The editor supports up to 16 named process groups. Flow is separate from the general compiler grammar and the XO graph editor. Its present payload is one bounded integer per event.
