# Love Architecture Canvas

Open **Love-Architecture-Canvas.html** in a desktop browser. Everything needed to draw and run the examples is embedded. The project name opens the library. Use the folder to export your work, import a design, fork a draft or open the XO editor.

## Make one deletion stick

1. Open **Memory that forgets**. The starting graph fails three of nine Worlds. In **Deletion**, Facts Owner is empty, yet the screen still says Mira. Select **Wiki Lookup**. Its first-nonempty rule falls back to Index Owner, a stale copy.
2. Choose **Base** then **Deletion**. Only one formula recomputes. The lookup returns the same name and the screen keeps its cached value. Open **View Owner** to inspect that distinction.
3. Pick **Find a repair**. On a narrow screen use **Review** to find it. Love searches the draft, tests each proposed edit against all saved answers and stops at its first passing change. Compare the two source lines and three affected answers. **Stage and compare** leaves Live in place. The orange rings mark changed bindings.
4. Make the same edit yourself if you like. Undo the proposal. Open **Wiki Lookup → Edit module**. Remove the second input and choose **Apply to draft**. Or edit the list in **Source** to include just `"facts.owner"`. **History → Revise wiki.lookup** stages the saved version.
5. In **Compare**, move from **Correction** to **Deletion**. Both graphs receive the chosen World from their own contracts. Live still returns Mira. Draft returns an empty string. Try **Simulate** in Draft. The panel reevaluates as you type and never writes to Live. Choose **Make a World** to specify the expected outcome independently.
6. Choose **Review → Apply to Live**. All existing inputs and Worlds must be preserved. Live changes locally while the chosen World stays open. Try staging the original under **History**. Review blocks the regression. Use **Stage live version** to return to the accepted design.

## Draw a project

Open the project menu and choose **New architecture**. It starts with a signal, a view, an initial answer and a second example. Pick **Intent** to link a request to one or more modules. Leave a request unlinked if its implementation is planned. These links are annotations. They do not prove the requirement.

Use **+** on the map to add a signal, mock or formula. Give each module a unique dotted path such as `postal.fallback`. Connect from a module using its small plus, or use the link tool and select a source and a receiver. Open a receiver to edit the order, disconnect inputs or choose the output. Drag modules to rearrange the graph. Drag the ground to pan. Scroll or pinch to zoom. **Flow** fits both maps. **Values** shows paths and cache status. In Compare the two views share the camera and layout.

The lower track holds input scenarios called Worlds. Select one to run it. Select it again to edit it. Play moves through all Worlds. **+** on this track adds a World. Empty and inherited values differ. A checked override with no text explicitly clears an input. Space toggles playback, the arrow keys step, and 0 fits when the map has keyboard focus outside a control.

Use **History** to name a draft. Undo and Redo apply to draft design edits, including staged revisions. Request links, layout and Live are separate. Keep a project JSON copy. Browser storage for local files can be unavailable or cleared. An imported project contains its own starting state. Treat files as editable examples, never as authenticated release records.

## What runs

The Love workbench compiled to WebAssembly creates the starting design, parses XO, runs the graph, checks all Worlds, searches up to 32 single edits and verifies proposals. JavaScript handles the DOM, geometry, gestures, browser storage and interaction. A project contains one output and a directed acyclic graph of strings. Up to 128 modules, 16 inputs per module, 64 named Worlds plus Base and 64 KiB per design are supported. Use ASCII identifiers and literal strings without interpolation for source round trips.

First and last choose a nonempty input. The access gate returns its second input only when the first is `allow`. Choice uses the second or third according to whether the first is `true`. Equal compares two strings. Has value tests a single string. All and any check exact `true` values. Mocks block release, even when disconnected.

The top timing includes the Love engine, World suites and host JSON for Draft and any Live design. Select it to sample browser frame callbacks for ten seconds. JavaScript heap is shown when the browser exposes it. Sampling adds work. Frame callbacks are not GPU presentation or full system utilization. No frame sampler runs before you enable it. Playback and sampling stop when the page is hidden.

The maps are reproducible local graph runs. Release replaces a design in this project. It does not deploy to a production machine, transfer arbitrary process state or integrate every Love program. The existing game runner has a separate event recorder. The next integration should let that recorder open a real game in this same editor while keeping its state and release checks intact.
