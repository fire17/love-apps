# From a vision to a running graph

These files contain synthetic designs in chronological order. Each revision keeps its motivation, complete graph and expected answers. To inspect a design, start at the first revision and follow one failing World to the end. The failing revisions are intentionally executable.

| History | What the first design missed | Failing checks by revision |
| --- | --- | --- |
| [Memory that forgets](memory.json) | A stale search result can silently undo a deletion. | 6 → 5 → 1 → 0 |
| [Checkout](checkout.json) | A retry can lose a receipt, or show it to the wrong person. | 4 → 2 → 0 |
| [Release decision](release.json) | Passing a test on one host cannot establish performance on every platform. | 3 → 1 → 0 |

The release example uses hypothetical evidence flags. Its Base returns `Hold`. A synthetic case returning `Publish` cannot establish a performance claim.

## Rehearse a book

From the Love workspace with a matching compiler and standard library, run

```sh
lovec build --release audit.main -o /tmp/love-rehearse
/tmp/love-rehearse < lab/designs/memory.json
```

The [checker](../../audit/main.blood) returns a JSON array in chronological order. The exit status is 0 for a ready last revision, 1 for unresolved mocks or failing cases in the last revision, and 2 for invalid data or I/O failure. A malformed earlier revision invalidates the book. A valid earlier experiment can fail its own expectations. Supply UTF-8 on standard input, at most 10 MiB.

A book has `format` equal to `love.workshop/1`, a string `title` and 1–100 `revisions`. Every revision has a `title`, a `note`, and a `design`. Each Design should fit in 64 KiB of compact JSON. A Design contains

* A nonblank `vision` describing the intended behavior.
* A [Plan](../README.md) named `plan` with parts, an output path and the expected Base result.
* A `worlds` array of 1–64 additional cases. Each contains a distinct `name`, an array of `facts` and an `expected` string. Each fact pairs a unique input `path` with a string `value`. An empty string can model deletion. Omitting an input restores the Base value. The name `Base` is reserved.

The engine compiles one graph per suite. It applies only changed inputs and demands one output per case. Each result includes the number of formulas computed since the last observation. The case order can affect that count. It must never change the result for a given World. Every case must pass and all mocks must be replaced for readiness. A mock in an unused branch still blocks release.

## Serve the design

Use a private directory on a Unix host. Run one worker in the foreground with a short socket path.

```sh
lovec build --release relay.main -o /tmp/love-relay
work=$(mktemp -d)
echo "$work/host.sock"
/tmp/love-relay "$work/host.sock"
```

The [relay](../../relay/main.blood) accepts one request per connection. Each Workshop message begins with a literal `@`, followed by one UTF-8 JSON object and a newline. The object has string fields `env`, `op`, `arg` and an unsigned integer `ticket`. For example, after the first promotion send

```text
@{"env":"staging","op":"read","arg":"","ticket":0}
@{"env":"staging","op":"put","arg":"[{\"path\":\"facts.owner\",\"value\":\"\"}]","ticket":0}
```

A reply includes `ok`, `answer`, the last proposal `ticket`, active `generation`, data `revision` and cumulative `computed` count for this generation. Always check `ok`. A dropped response leaves the outcome uncertain. The browser replay export accepts an array of the same command objects, without the wire prefix.

| Operation | Argument | Ticket field |
| --- | --- | --- |
| stage | Compact JSON of a single Design as a string | 0 |
| review | Nonblank local reviewer label | Stage ticket |
| promote | Empty string | Stage ticket |
| put | JSON array of input facts as a string | 0 |
| read | Empty string | 0 |
| pin or unpin | Empty string | 0 |
| rollback | Empty string | Current generation |

Choose a destination name up to 64 bytes. Its first successful stage creates an isolated slot. A failed stage leaves any existing proposal intact. A successful new stage invalidates the previous approval. The first installed suite becomes that slot's baseline. Replacements must keep the same input path set and output path. They must pass their own suite, the original suite and the active suite with the corresponding Base inputs restored. The [station](../live.blood) rechecks these conditions on promotion, installs current input values into a private graph and compares the output to the incumbent. A difference blocks the swap. Only then can the prepared graph replace the serving graph. A successful swap retains one prior design for rollback under the same checks. Live data survives both directions. A pin blocks changes of generation.

This is a single-owner in-memory service with a bounded protocol. The event loop serializes evaluation, including preparation. Expensive rehearsals can delay other clients. Requests have a two-second deadline and a 128 KiB frame limit. The relay permits peers with the same OS user identity. Review labels do not authenticate a human. Use synthetic data. State, review records and replies are volatile. There is no multi-host consensus or retry ledger. Matching these examples and the live output is a finite check. It cannot guarantee future equivalence or cover arbitrary side effects.
