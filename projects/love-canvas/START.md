# Love Canvas

*Write it with love… Write it in Love.*

Open **Love-Canvas.html** locally. The games, diagrams, editor, typeface, and Love modules are embedded. There is no installation or account. Changes live in the current tab. Export a project before closing it.

## First flight

1. Hold and drag in Paper Run, or focus the game and use the arrow keys. Release to return steering to the guide. The colored routes show which input, movement, contact and score events ran. Select **Flight** and open its Love source.
2. Choose **Compare**. Both games start at the same tick. Try **Glide** and **Twilight** on the right. Keep **Shared controls** for equal inputs or stress the draft using **High & low**. **Resync** restarts the draft from the current live position.
3. Choose **Rules**. Name a motion profile, adjust reach and set a catch to change the next reward to four. Run the simulation. **Use live** applies the new rule set between ticks after a 360-step state check. Position, score and tick survive. Use **History** to restore an earlier rule set at the current position.
4. In **Live**, drag the bottom ruler backward. Choose **Branch here** to try an alternate future. Use the project name at top left to return to the original game. The ruler holds up to 900 recent transitions per open run. Changing games preserves the latest state and installed versions but resets that ruler.
5. Open **Vision**. Add a request and leave the stages empty for a planned capability. Select the request again to bind it. Observed means its selected stages ran at least once during the current version. The stages may have run at different times. Correctness requires a separate test.

The top-left library also contains Club Rally, Orbit, and **XO architecture**. A new game starts as a copy of a template. The top-right folder opens a source editor and file import/export. The supplied Night Flight file demonstrates a miss widening the next ring.

## Reproduce a real architecture change

Open **XO architecture**, then **Compare**. In the Deletion World, the graph on the left still outputs Mira because the stale index feeds the lookup. The proposed graph returns an empty result. Select **Vision** to see every expected and actual value.

To build the fix yourself, choose **Copy live**. Select the draft’s `wiki.lookup` and remove the `index.owner` input. Choose **Simulate**. Passing Worlds rise from 6/9 to 9/9. Add a mock to see activation blocked, then remove it. Try connecting `view.owner` to the lookup and see the cycle rejected. **Use live** accepts a passing draft only with the same input contract, vision, output, expected values and Worlds, without mocks. The chosen World remains selected. Export both graphs through **Source**.

The memory graph runs on changes. Each request builds a local XO graph with the compiled Love lab. The suite reuses one graph across its Worlds. The visual inspection separately computes intermediate values in graphs of up to 24 parts. Larger graphs show operation names at derived intermediate nodes. XO imports accept Workshop files with up to 24 revisions and initially compare the first two. This is a local design simulation. It does not deploy services. For temporal tests, unseen input recovery and release environments, see the separate Replay tool.

## What runs where

Love runs the simulation, contact and scoring, event reaction, route evidence, state probe, rule replacement, XO evaluation and World checks. The browser host supplies the editor, drawing, map, playback history, input, storage in memory and measurement. The game station layout is specific to the three templates. XO graphs are generated from their connections. Arbitrary Love binaries have no automatic adapter yet. A motion profile selects a compiled operation and parameters. New executable operations require a rebuild.

Pause or hide the page to stop the game animation loop. The FPS readout measures browser callback frequency, distinct from the target 60 Hz simulation. Catch-up is bounded to 150 ms per frame. Detailed timing is opt-in, and the measurement panel refreshes while open. The heap figure is approximate where available. The page cannot measure total host CPU, GPU load, energy or all browser allocation. No zero-overhead claim is warranted.

## Evidence

- 48 selected Love tests passed. The workspace passed check, lint, compiler lint comparison and strict repository checks. The repository checker also noted an existing stale allowlist.
- Three examples and 96 seeded variants matched final state across both compilers, native and Wasm, after 720 ticks per world. The native libraries were byte-identical. The Wasm modules were also byte-identical. No speed advantage over Blood is established.
- On one Apple M3 Max, the six-trial map comparison recorded 58.5 median animation callbacks/s in each tool. Median main-thread task time was 143 ms/s in Love Canvas and 211 ms/s in Agent Wayz. Median JS heap readings were 4.5 MiB and 6.7 MiB respectively. The comparison used one 1440 × 900 Chrome viewport and a shared six-stop scenario. The Wayz session was synthetic. Love ran Paper Run. The apps have different renderers and workloads. These exploratory results are specific to the live map before the XO library entry was added. They cannot rank product quality or language speed.
- Offline Chrome tests covered three games, timeline branching, input, source and file round trips, rule changes, rejected swaps and the XO repair. The game tests covered widths from 320 to 1440 px. Firefox 162.0.1 and WebKit 26.0 smoke tests covered play, pause, palette swap, preserved time, XO activation and scoring. WebKit ran from a local file with HTTP and HTTPS requests blocked. Physical Windows, Linux and mobile devices remain unverified.

The kit includes the raw measurements, tests, builds and source. See **AGENT.md** for creation and reproduction.
