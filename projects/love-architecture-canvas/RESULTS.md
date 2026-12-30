# Local evidence

The runtime source is [revision 8bb1b1f](https://github.com/fire17/Love/commit/8bb1b1ffe9e8f39e322cb578a3a7a658fcb45555). The workbench exported the checked base program, which compiled and ran on macOS arm64. All three browsers exercised the visual and textual repair, a mock, a custom project, adding an input, a World, a local release and a refused regression.

The independent model agreed on all 1,192 transitions per build and seven release decisions per build across the two native and two Wasm products. Stock Blood and Love produced byte-identical libraries for each target. Median batch time per request on this busy machine was 84.916 µs for Blood and 81.454 µs for Love. Identical executable bytes make this a measurement of variation on one host. There is no demonstrated compiler speed advantage.

Six trials per app in Chrome. Same five-node shape and two drag gestures. Median callback FPS, main-thread task ms/s and JS heap MiB were 56.6, 251.5, 6.1 for Agent Wayz and 57.0, 111.1, 6.8 for Love. Wayz displays a synthetic session. Love displays an XO graph. Use this as an interaction comparison only.

These samples cannot establish full language parity, cross-platform performance, product quality or zero overhead. The next experiment is to attach the running game's real frame fields to the same graph projection and replay a guarded edit without resetting the game.

See REPLAY.md in the kit for commands, limitations, development failures, fixtures and the measurement protocol.
