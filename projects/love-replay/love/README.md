# Love

*Write it with love... - Write it in Love.*

This is a working experimental fork of Blood. The first language extension introduces contextual operations over a typed, live XO graph. The first application changes a memory reader while it is serving. Sources keep the `.blood` extension during self-hosting. The compiler built from this tree is named `lovec` in the commands below. Upstream diagnostics and tools still use Blood's names.

## Make a design executable

Start with [three editable histories](lab/designs/README.md). The memory design first resurrects a deleted value, then fixes it. The same World suite runs in the native checker, a WebAssembly client and a [live local service](lab/designs/README.md#serve-the-design). The current design language has string inputs, ten binding forms and one observed output. You can change internal wiring while the live service retains its data.

Explore [Love Workbench](workbench/README.md) to edit the same design through Worlds, wiring and source, and to inspect the rule behind Apply.

Try [Love Replay](lab/timelines/README.md) to test multiple outputs across time, detect a disclosure missed by the original Worlds and recover when a replacement disagrees after activation.

## Build the compiler

Start at the repository root on a supported Blood development host with the [0.0.26 bootstrap](https://github.com/anomalyco/blood/releases/tag/v0.0.26) and a working Clang toolchain. The reference upstream revision is [347a5d8](https://github.com/anomalyco/blood/tree/347a5d8c46006fc84a95affff73a202f941c3ba5). Use an empty output folder for the standard library. Keep it beside the compiler. The bootstrap and development compilers may require different standard library formats.

```sh
mkdir -p target/love
blood load --stage-only .
blood test compiler/syntax/parse_xo_tests.blood compiler/syntax/parse_contextual_kw_tests.blood
blood build --dev blood.drive.main -o "$PWD/target/love/lovec"
BLOOD_STD_STORE=0 "$PWD/target/love/lovec" build --std-store "$PWD/target/love/std-store"
export PATH="$PWD/target/love:$PATH"
export BLOOD_STD_STORE="$PWD/target/love/std-store"
cd love
lovec test core lab workbench --timeout 480
lovec run studio.main
```

The [native example](demo/main.blood) has real syntax in the compiler. The receiver is the local variable `xo`. Each dotted suffix here is a statically spelled path that lowers to a string argument on the receiver. The existing typed call machinery checks the methods, function signatures, moves and error propagation. Dynamic paths use the corresponding ordinary method.

```blood
let xo = love.Graph.new<i64>()
bind xo.order.quote(quote)
derive xo.cart.total(["cart.qty"], bill)?
let link = watch xo.cart.total -> xo.order.quote?
put xo.cart.qty(2)?
let _ = xo.drain(16)?
let first = read xo.screen.total
bind xo.order.quote(revised)
put xo.cart.qty(3)?
let _ = xo.drain(16)?
let next = read xo.screen.total
xo.cancel(link)
```

The first display result is 14. The replacement adds one to the next quote and the display becomes 22. There is no subscription rewiring. The program also prints the topology as JSON. Use `on xo.buttons.buy -> xo.order.submit?` and `emit xo.buttons.buy(value)?` for occurrences, including two equal submissions.

## Runtime contracts

- A graph holds one chosen payload type. Use a record, enum, JSON value or scalar. A name and its descendants have independent values. An absent read allocates no node. Paths currently use flat string keys. A typed hierarchical schema and renamed identities remain open.
- A write submits work. A single owner applies it on `step`. All authored paths in a batch are validated before publication. A change handler receives the previous and current value, its revision and root cause. The next turn sees callback output. Watchers receive future changes. Occurrences do not coalesce. Equal state assignments have no change notification.
- Links refer to handler slots. Rebinding affects work dispatched after the change. Use link handles only on the graph that issued them. Cancel is idempotent. Applications own link lifetimes. Capture-free functions are pure here. A formula reads its explicitly declared dependencies, and a cycle is rejected before replacing an existing definition. The [direct input check](measurements/direct-inputs.md) skips downstream formulas when their resolved inputs remain equal. Formula behavior must depend only on those values under their equality relation.
- A passive `peek` never forces a dirty value. A `read` does. `inspect` returns value-free descriptors and applies a caller-provided path filter to nodes and neighboring links. A UI can draw these descriptors without evaluating formulas. The filter is a presentation control. Authorization belongs at the data owner.
- The mailbox admits at most 1,024 outstanding batches. A budget refusal leaves remaining work queued. Feedback can be resumed or cancelled. Batch size, graph growth, CPU cost of user functions and cancellation of a running callback are outside this bound.
- `Release`, `Environment` and `World` are typed runtime values. A proposed reader faces examples and a destination-supplied live check. A review ticket is local to its destination. The gate runs again at activation and on each read. A newly invalid reader fails closed. Pinning blocks change, and rollback revalidates the prior reader against current facts. An environment has one owner. The application authenticates reviewers. The release origin is a trusted author declaration.
- [OrderBook](core/orders.blood) supports a one-unit checkout example with stable intent identity and a writer generation. Its test serializes and recovers a JSON checkpoint after the first dispatch. Real storage must supply atomic persistence, and a remote provider must support reconciliation. No financial service is connected.

## Simulate before coding

The [Studio engine](lab/README.md) builds a typed graph from a JSON plan. It can stand in for a missing service, validate connections, evaluate one requested outcome, and replay deployment histories in WebAssembly. The native relay and the replay engine use the same [reader definitions](memory/memory.blood).

## Try a running change

Build this local, synthetic example on a Unix host. Use a fresh private directory for its socket. The host commits requests sequentially. It polls for readiness on nonblocking descriptors, limits the original protocol to 16 KiB and the separate Workshop protocol to 128 KiB and uses a two-second per-connection deadline. A poll batch admits 15 peers alongside the listener. Each ready peer does at most one read or write before the next poll. The host sleeps without a timer when no clients are connected. A full batch applies backpressure to new clients.

```sh
lovec build --dev relay.main -o ./target-relay
dir=$(mktemp -d)
./target-relay "$dir/love.sock" &
```

From the same shell, send one line per connection with a Unix-socket client. For example, using a version of `nc` that supports Unix sockets, run the following.

```sh
printf '%s\n' '{"op":"ask","arg":"project.owner","ticket":0}' | nc -U "$dir/love.sock"
```

Each request has exactly the three fields above. Change their values in the following order. Use the ticket returned by stage for review and promotion.

| Operation | Argument | Ticket | Observation |
|---|---|---|---|
| ask | project.owner | 0 | Unknown |
| stage | frozen | 0 | First candidate |
| review | developer | 1 | Reviewer recorded |
| correct | Noor | 0 | Owner changes on the active reader |
| promote | empty string | 1 | Rejected because the candidate still returns Mira |
| stage | linked | 0 | Second candidate |
| review | developer | 2 | Reviewer recorded |
| promote | empty string | 2 | Generation advances |
| ask | project.owner | 0 | Noor |
| inspect | empty string | 0 | Current graph metadata |
| forget | empty string | 0 | Owner erased from the example's current data |
| rollback | empty string | 0 | Previous reader on the new data |
| ask | owner | 0 | Unknown |
| stop | empty string | 0 | Worker exits |

The worker accepts local peers of the same OS user. It holds one in-memory example reader and up to eight named Workshop destinations. Anyone with that user identity and access to the socket can review or stop it. Do not route untrusted or production data here. Neither delivery nor the review log survives process death. A dropped acknowledgment leaves the outcome uncertain. This example has no retry ledger for socket commands.

## What still has to be earned

The working scope is a compiler extension, a typed graph, executable examples and local reader transitions. Arbitrary native code replacement, full graph-to-source editing, durable cross-process subscriptions, distributed cutover, authenticated deployment control and comprehensive platform coverage require further work. The [measurements](measurements/README.md) include the original control, the runtime revision and the results of giving that revision to both compilers. No general performance lead is claimed.
