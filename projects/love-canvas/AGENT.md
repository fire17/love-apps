# Build another game

Node 22 or later is sufficient for the supplied generator. Run these commands from the unpacked kit.

```sh
node new.cjs "Night Flight" flight night
node make.cjs night/project.love.json night/index.html
```

The first command creates a fresh directory with an editable project and standalone app. Choose flight, rally or orbit for the second argument. The second command rebuilds after edits. Open the HTML locally. A single object creates a one-game library and an array creates up to 64 entries. Run `node make.cjs` to rebuild the original library. Every project must pass validation, two matching 720-tick runs and a replacement probe.

**Project fields**

- `title` and `tag` supply the library name and goal. `kind` selects flight (0), rally (1) or orbit (2). `roles` names the motion, contact and score stations.
- `rules` orders response, momentum, speed, reach, palette, steering and reward. See shared/canvas/README.md for bounds and frame layout.
- `hook` holds trigger, destination index and value. Use [3,15,530] to widen reach after a miss or [2,20,4] to raise the award after a catch. Trigger zero disables it.
- Each entry in `goals` has a request and a stage mask. Add 1 for manual input, 2 for guide, 4 for movement, 8 for contact, 16 for a catch and 32 for rendering. Use 64 alone for planned work.
- For an XO project, edit memory.json or export through XO Source. The Workshop engine uses a separate format. To change the default architecture, replace memory.json with another valid Workshop file, keep a Deletion World at index four or update the initial worldNo in xo.js, and run the builder.

**Extend the implementation**

Change the kernel in shared/canvas and add matching tests. The current extension interface uses fixed integer slots. For an additional game mechanic, update bounds and the kind dispatch, add a drawing function in art.js, and test both the input path and state preservation. A genuinely different topology can use the XO editor. It supports input, mock, first, last, visible, same, choose, present, all and any. The game core and XO editor have distinct interfaces.

From shared, using the Love compiler on PATH, run the following.

```sh
lovec test canvas
lovec build canvas --release --target wasm32-unknown --emit cdylib -o ../bin/fork/canvas.wasm
```

The same source can be built with stock Blood into bin/stock. For native comparisons on macOS omit the target option and use canvas.dylib. The XO browser module is bin/lab.wasm. Rebuild it in the love workspace of [the pinned fork](https://github.com/fire17/Love/tree/cef7280ef768505cfff919d27fcb385afc53483a/love) with `lovec build lab --release --target wasm32-unknown --emit cdylib -o lab.wasm`. Use the supplied binary to recreate the delivered file exactly.

**Verify**

- `python3 native.py` checks the two macOS native libraries and both Wasm modules. `node bench.cjs` writes a new evidence.json. Keep a copy of the original first. concurrent.json retains the earlier run while other work was active.
- The browser checks use Playwright Core. Set PLAYWRIGHT_CORE to the absolute path to that package, and CHROME to the browser executable. Run `node verify.cjs` and `node check-xo.cjs`. Each uses a fresh, offline context. They write screenshots and temporary exports into the working directory. engines.cjs exercises Firefox and WebKit when installed. Set ENGINE=firefox or ENGINE=webkit to run them separately. The newer Playwright protocol was incompatible with the frozen WebKit build on macOS 14. The successful WebKit run used Playwright Core 1.54.2 with build 2191 and an HTTP/HTTPS block. The smoke test uses visible controls and leaves the page security policy intact.
- compare.py accepts a local Agent Wayz checkout as its argument. Use `uvx --with playwright python compare.py /path/to/agentwayz` with Chrome installed. It runs a local server under a temporary home, uses synthetic stations and records the trials in wayz.json. The raw trial file includes the reference revision. No chat history is required.
- Measurements embedded by the builder belong to the original corpus and host. They do not certify generated variants. Update the benchmark corpus and results together before reporting a new comparison.

Space Grotesk is embedded under the license in assets/package/LICENSE. The Love and Blood sources carry the license in LICENSE.
