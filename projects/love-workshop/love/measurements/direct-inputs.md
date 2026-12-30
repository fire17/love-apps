# Direct input checks

A formula is pure with respect to the inputs it declares. Equality must preserve the information used by consumers. If a custom value compares equal while its hidden fields affect a consumer, give those fields their own path or change the equality relation.

A dirty node has an upstream change that might matter. A required node has a new definition or at least one direct input whose value changed. Reading the target resolves dirty parents in dependency order. A formula runs only if required. Its output can make its own children required. An equal intermediate result terminates that part of the recomputation. A separate changed sibling can still require the same child. Redefinition always updates its edges, even when the answer stays equal.

This reduces invocations of user code. The implementation still walks the dirty subgraph and pays for equality checks. It does not make the cost of a changed input constant.

## What was measured

The native baseline is the suite implementation of [eafe001](https://github.com/fire17/Love/tree/eafe001798c27c49c1ca2d85831c06ed4b05c793/love), built before the station export was added. Both libraries were compiled with the same Love compiler and release options on one Mac. Each seeded graph has six source positions, up to 48 formulas, shuffled declaration order, one demanded output, 14 generated cases and two restoration cases in addition to Base. Paths can be shared, repeated, or unused. Invalid expectations are included.

| Seed | Designs | Observations | Baseline calls | Candidate calls | Calls avoided |
| --- | ---: | ---: | ---: | ---: | ---: |
| 431989 | 192 | 3,264 | 21,095 | 16,370 | 4,725 |
| 831553 | 384 | 6,528 | 43,920 | 34,193 | 9,727 |

Independent evaluation of the reachable graph recorded each formula's complete input tuple. The candidate's count had to match the number of tuples differing from the previous observation, including every demanded formula in Base. The candidate also had to preserve the old output, verdict, readiness, names and mock list. All checks passed for both development and release builds. Machine-readable results include a SHA-256 digest over concatenated compact JSON designs for each seed.

## Time measurements

[Protocol](suite-protocol.md) · All 48 pairs · [Summary and host load](suite-results.json)

The explored gallery ratio was 1.031 with a descriptive 95% interval of 0.900–1.393. The held-out ratio was 1.024 with interval 0.761–1.325. Ratios divide baseline time by candidate time within each pair. Both intervals include a tie. These trials establish a reduction in user formula calls for the measured graphs. They provide insufficient evidence for lower latency. They do not compare compilers or establish a platform-wide speed advantage.
