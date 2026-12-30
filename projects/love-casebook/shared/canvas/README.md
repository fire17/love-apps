# Love Canvas

This package runs three small worlds in the Love fork. Paper Run flies a plane through rings, Club Rally returns a ball, and Orbit moves a satellite between paths. A host can render the same game state, duplicate a frame into an isolated simulation and replace rules between ticks. The companion browser kit includes a separate visual editor for the existing XO Workshop format.

## Run

From the Love workspace with the fork compiler on PATH, run `lovec test canvas`. For a browser build use the following command.

```sh
lovec build canvas --release --target wasm32-unknown --emit cdylib -o canvas.wasm
```

The exports take a pointer to signed 32-bit words and an element count. Allocate 84 bytes per frame at 16-byte alignment. WebAssembly uses little endian. Start with this example for Paper Run.

```text
[0, 0, 1810, 0, 4360, 1200, -1, 37, 0, 0, -1, 1800,
 6, 77, 49, 385, 0, -100, 0, 0, 1]
```

| Index | Meaning |
| --- | --- |
| 0 | Game 0 to 2 in the order above |
| 1 | Tick at 60 steps per simulated second |
| 2–3 | Player position and velocity in tenths of a logical pixel or the equivalent orbital scale |
| 4–7 | Target position, direction and vertical velocity |
| 8–9 | Points and misses |
| 10–11 | Requested position, with −1 for the guide, then resolved input |
| 12–15 | Response 1–65, momentum 0–98, speed 20–100 and reach 100–600 |
| 16–17 | Current contact event and most recent contact tick |
| 18–20 | Palette 0–2, steering 0 for spring or 1 for glide, and points per catch 1–10 |

Call `love_input`, `love_motion` and `love_contact` in order. Zero means invalid state. The contact code is 1 for travel, 2 for a catch, 3 for a miss. After contact, an optional `love_react` binding can write speed, reach or reward for the next encounter. Its arguments after the frame are the triggering contact, destination index and new value. Render once per displayed frame. Stop scheduling work when paused or hidden.

`love_route` packs the observed stages into a bit mask. Bits 0 through 5 stand for pilot, guide, movement, contact, catch and presentation. Pass the host's presentation acknowledgement separately. A miss does not count as a catch. `love_evidence` reports 0 for a planned stage, 1 for waiting and 2 when all selected stages have run. This is coverage within a version. It cannot establish that a request has been satisfied.

`love_install` needs distinct live, candidate and scratch buffers. It rejects invalid states or incompatible games and runs a 360-step probe before copying only indices 12–15 and 18–20. Caller ownership of all three buffers must be exclusive for the operation. The probe holds the current input fixed and does not run optional host callbacks. It establishes bounded frame validity, without any guarantee about external services or the quality of play. Restoration swaps rules, leaving the current score and tick in place.

[Measurement notes](../measurements/canvas.md) describe what was compared. The portable browser shell, artwork and test harness ship separately from the language sources.

Use [Casebook](casebook.md) to replay a recorded release, verify a candidate against explicit checks and keep the live state on a refusal.
