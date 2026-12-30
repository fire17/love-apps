# Record a failing release and test a replacement

A case has a 24-word seed, a list of actions, a set of expectations, one proposed ten-word profile and a starting action. The first 21 seed words are the [live frame](README.md). Append the current contact binding as trigger, destination and value. A profile contains seven rule values for indices 12–15 and 18–20 followed by those same three binding words. Use trigger 0 for disabled, 2 for a catch or 3 for a miss. Allowed destinations are speed (14), reach (15) and reward (20). Even a disabled binding must have a valid destination and value.

## Two timelines

A pilot action stores the actual requested vertical position from 0 to 3600. A guide action stores −1 so a replacement can resolve its own target. A release stores −2 followed by a complete profile. It changes settings without advancing time. This makes two releases between input ticks distinguishable.

The recorded path replays every release. In the proposed path, install the draft just before the numbered action and keep it through the end of the clip. Subsequent recorded releases remain in the timeline marked as superseded. A release never triggers the previous contact again. Each actual tick executes input, motion, contact and any matching rule in that order. A reward change on a catch applies to the next catch.

## ABI

All arguments are disjoint signed 32-bit slices passed by pointer and element count. A case accepts up to 900 actions and 64 checks. All buffers belong to the caller.

- `love_rehearse(seed, tape, draft, tests, rows)` returns the number of rows including the initial state. Zero invalidates the entire report. Pass an empty draft to get the recorded path or pass a one-based starting action followed by the ten-word profile. Provide at least 28 output words for every action plus an initial row.
- Each row contains 24 state words, an operation (0 initial, 1 tick, 2 release, 3 superseded), a flag for an applied reaction, the number of passing checks and the number of failing checks. Position zero in a tape of actions refers only to the initial row.
- Each check is four consecutive words. They identify a one-based action, a field from 0 to 25, a comparison (0 equal, 1 at least, 2 at most) and the expected integer. `love_assertion` exposes the same predicate for inspection.
- `love_commit_case(live, seed, tape, draft, tests, rows)` repeats the proposed run, requires all checks to pass and requires at least one checked tick at or after takeover. It also probes 360 ticks including reactions on a copy of the current live state holding the present control fixed. It returns 0 for invalid data, 2 for a failed check, 3 for insufficient evidence and 1 only when settings and the binding are installed. On refusal the live buffer stays unchanged. Rows are disposable scratch space. Only the same game kind may be targeted.
- The guard applies the original proposed settings. It never copies a historical position, score or settings modified by a later reaction. Give the function exclusive access to its buffers.

## Reproduction

Run `lovec test canvas` from the parent workspace. The companion browser kit has four editable examples, a portable Node runner, cross-compiler native and Wasm tests and an independent simulator. The first example fails at action 163. An exhaustive scan checks 274 possible takeover points. The last passing one is 158. In another profile, actions 1–137 and 150–153 pass the same checks. Testing a single cutoff misses the second interval.

Passing these tests gives evidence about the recorded inputs and specified checks only. The caller owns the acceptance criteria and can choose weak ones. The test guard is local to this interface. It does not impose release authorization on other callers, certify a production deployment, or reverse external effects.
