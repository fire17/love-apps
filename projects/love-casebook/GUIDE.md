# Love Casebook

Open **Love-Casebook.html**. It works offline. Both panels replay the same controls in compiled Love. The left panel includes every recorded release. On the right a proposed set of rules takes over at the step you choose. The source game pauses while you inspect the recording.

## Find the last moment that works

The first experiment opens on the second ring. The guide keeps steering toward it, but an upgrade installed at step 36 switched to a slow glide. At step 163 the plane misses the ring. The recorded version passes one of three score checks. The proposed spring controller passes all three.

1. Select **Test every start**. The green intervals above the timeline show when the proposed controller can take over and still pass every listed check.
2. Choose **Try latest**. Step 158 passes. Change the start to 159 and leave the field. The next catch fails and **Apply to game** is blocked.
3. Select **Two passing windows**. The initial takeover at 140 fails. Test every start again. Steps 1–137 and 150–153 pass, with a gap between them. The simulator checks every start individually. An earlier replacement can produce a worse outcome than a later one.
4. Select **Try latest**, then **Apply to game**. The current plane keeps its position, velocity, score and clock. Only the tested rules and event binding change. Use History in Canvas to restore the previous settings.

The other recordings demonstrate a reaction that awards too many points and an Orbit correction applied after the first failure. To install their settings, first select the corresponding game in Canvas. The recorder requires a matching game kind.

## Capture a run of your own

Choose **Canvas** and steer the plane. Select **Compare**, change a rule or palette, then select **Use live**. Play for a few seconds. Select **Test run** in the bottom bar. On narrow screens the same action uses the route icon beside History.

The recorder preserves up to 900 recent transitions, including every steering input and rule swap. It rebuilds every retained state before opening a capture and refuses a mismatch. A release consumes one step without advancing the simulation clock. The two numbers can therefore differ. The orange line marks takeover, blue marks recorded releases, and colored points show proposed check outcomes.

The first checks preserve the recorded score and miss count at the chosen frame. Edit those expectations to specify the behavior you actually want. Use **Check this step** to add another. Choose a release step, steering, palette, motion or event rule. Select **Save test** to keep an editable file. Import it later through Casebook or the Canvas project folder. Changes live in memory until exported.

The guard requires all checks to pass and at least one check on a tick at or after takeover. It also tests 360 ticks on a copy of the current live state. An untested setting, a weak expectation or an unseen input can still hide a bug. The guard applies to Casebook. Ordinary Canvas experiments and XO Worlds have their own controls. This local simulator has no production side effects.

## Reproducible evidence

The development kit includes the Love source, four editable histories, an exported browser recording, a command-line runner, a separate Python simulator, benchmark scripts and raw results.

- All 52 selected Love tests passed, with no skips or refusals. Workspace check, lint and repository checks passed.
- Across 80 cases, both compilers’ native and Wasm products agreed with an independent simulator on all 1,200,808 trace values per build. It also checked every installation result and destination state.
- For the four examples, the simulator checked all 1,285 takeover points against both Wasm builds.
- Chrome 159, Firefox 162 and WebKit 26 exercised replay, the disjoint passing windows and applying a change. Chrome also covered editing, import, refusal, multiple releases and the 900-transition limit.
- On one Apple M3 Max, median native replay was 23.56 µs per trace under the Blood label and 25.86 µs under the Love label. The native libraries were byte-identical, as were the two Wasm modules. There is no demonstrated compiler advantage. No physical Windows, Linux or mobile hardware was tested.

The recorder and guard are written in Love. The visual interface, timeline capture and scheduling use browser JavaScript. Tests currently understand Canvas’s three game templates. General program recording, durable crash recovery and automatic resource accounting remain open.
