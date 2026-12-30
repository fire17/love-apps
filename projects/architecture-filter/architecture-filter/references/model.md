# Offline model

Save UTF-8 JSON locally. IDs are short nonempty strings. Use unique topics in display order. The viewer has Hebrew navigation and handles bidirectional content. Write the report in the requested language.

```json
{"id":"s1","title":"Queue","scope":"One owner email, two excerpts","topics":["Delivery"],
 "sources":[{"id":"P1","message":"M1","role":"user","text":"Keep orders visible offline."},{"id":"P2","message":"M1","role":"user","text":"Use SQLite."}],
 "claims":[{"id":"W1","topic":"Delivery","title":"See orders offline","side":"what","kind":"request","why":"The desired behavior is named.","refs":["P1"],"phase":"now","state":"active","role":"user","level":4},
 {"id":"H1","topic":"Delivery","title":"Use SQLite","side":"how","kind":"choice","why":"A storage technology is specified.","refs":["P2"],"links":["W1"],"phase":"now","state":"active","role":"user","level":4}]}
```

- A source role is user, agent or context. Preserve the actual speaker separately in speaker for multiple people. Every excerpt needs a claim or a disposition string explaining its exclusion. Multiple roles cannot be merged in one row. A level 0 analyst claim can cite either speaker. Keep hypotheses outside the primary count. Agent rows cite visible agent text only. Use state active, superseded or withdrawn. Use phase now, gated or later. Specify the actual gate and the meaning of each score in why. Topic and kind are human labels. A claim may link to other claims.
- Optional flow is the complete UTF-8 Love Flow program as a JSON string, including tests. Model the system under discussion. Declare system, request/input pairs, optional state xo.field, purpose lines, process blocks, mock or service NAME on TOPIC, then when/let/set/emit steps, and test INPUT NUMBER -> SIGNAL NUMBER. Use one operation per line. Start from interfaces. Mark missing services as mocks. Provide normal, fault and recovery checks. No real effects. Flow uses bounded integer arithmetic. Paths are possibilities, traces are observations. For a generic simulation each declared input can be run with a chosen number. Optional demo is reserved for the bundled viewer’s versioned record protocol. Omit it for other systems.
- When asked to simulate the filter itself use the source under assets as reference, never put conversation data in this skill. Explain assumptions, which stage is a mock, what is implemented, and why a simulation cannot prove production resilience.

Run with Node.js, using absolute paths as appropriate.

```sh
node scripts/build.cjs input.json out
```

Omit out for checks only. The report includes all provided excerpts. Keep it local. Inspect the highlighted refs, empty filters, phone layout, export and tests. The engine and browser adapter are bundled. To rebuild after a Love update use a matching lovec and its BLOOD_STD_STORE from assets/love, run lovec check filter, lovec lint filter and lovec build filter --target wasm32-unknown --release --emit cdylib -o ../filter.wasm. Check old fixtures, fault injection and exact counts before replacing a working engine.

For an architecture overview, add graph with nodes and edges arrays. Each node has a short id, title, status, note, refs (claim IDs) and nonnegative integer col and row for a grid. An edge has from and to node IDs, label, note and refs. Describe the dependency, distinguish inferred wiring, and link to the relevant source claims. Reserve separate rows for parallel lanes. The host derives a readable pseudo-code list. A running system requires separate evidence.

If a quality goal also appears to constrain implementation, classify the observable effect as what and any distinct dependency rule as how. For revisions keep withdrawn rows, reference the correction, and add links to their replacements. Link adopted choices to the earlier agent proposal, with separate speaker evidence.
