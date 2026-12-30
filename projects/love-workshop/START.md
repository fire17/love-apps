# Love Workshop

Write it with love... Write it in Love.

## Start with a failure

Open **Love-Workshop.html** in a current browser with WebAssembly enabled. No server, signup or connection is required. Choose **Memory that forgets** and the third step, **Replace the mock**. Pick **Deletion**. The owner still reads Mira even though the authoritative record is empty. Follow the path back to the index in **Flow**. Step forward to **Make deletion final**. The last binding reads only the authoritative source. Choose **Code** to inspect the compiled rule's source. Each step includes the reason for the change.

**Try fixing it yourself.** Return to the third step, select `wiki.lookup`, keep the first input `facts.owner` and remove the fallback `index.owner`. Choose **Run changes**. The app forks a copy. All seven checks should pass. Use **Edit selected** to change the facts or the expected result for a World. A failing expectation stays visible. **Save file** keeps a portable JSON history. Browser storage for local files can be disabled or cleared.

## Build and change an application

1. Use **New design** to give your system a name, a desired outcome and a starting value. Explore the two generated cases. Add input paths, then connect formulas to paths and mark the observed output. Explain the change in the inspector. Revisions preserve your design steps. Forking copies local release state for isolated experiments.
2. **Add World** creates a named counterexample. Give it an expected result before changing the design. Unchecked overrides use the original Base values. A string mock can stand in for a missing producer. Its presence blocks release, even when every check passes.
3. In the final memory revision, select **Staging**, then **Stage**, **Review**, **Promote**. Open **Live inputs**, select **Deletion** and press **Apply**. The serving result becomes empty. Change the owner to a new name and apply again. **Beta** has its own state.
4. While the reader is serving, select `wiki.lookup` and change the binding from **First nonempty** to **Last nonempty**, keeping the one input. Run the checks and repeat the release steps. The live name should survive the change. Try a pin and a rollback. **Save commands** exports successful transitions for replay. Refused actions appear in the on-screen log. **Reset destination** clears only that local simulation. A browser history holds at most 128 commands and 1 MiB. It is replayed when you act. There is no background server.
5. **Build app** exports a standalone local application for the selected passing, mock-free revision. It starts from the design's inputs. Its controls run the real engine and compare against that World's expectation. **Love-Memory.html**, **Love-Checkout.html** and **Love-Release.html** were exported through that button.

The eight perspectives are different views of one design. They show the flow, intent, selected ability, generated pseudocode, formula activity, implementing source, WebAssembly host and caller-visible output. They do not synthesize arbitrary implementations. The current binding language uses strings and one observed output. Use synthetic facts. HTML includes all embedded data.

## Use the native checker

The included programs were built locally for macOS arm64. Other systems can use the HTML directly. Build native tools with the pinned fork and its matching standard library as described in [love/README.md](love/README.md). From this kit directory run

```sh
bin/love-rehearse < love/lab/designs/memory.json
```

Exit 0 means the final revision passed the suite with no remaining mocks. Historical failures appear alongside working versions. Exit 1 means the final draft needs work. Exit 2 means the checker could not process the file.

## Deploy your design to a local process

Open two terminals in the unpacked kit. Unix socket paths have a short length limit. The client tests use private temporary directories under /tmp to work even if the kit is deep in a folder tree. In the first, run the following and keep the printed path for the second terminal.

```sh
dir=$(mktemp -d /tmp/love.XXXXXXXX)
echo "$dir/service.sock"
bin/love-relay "$dir/service.sock"
```

Set `sock` to the path printed above in the second terminal. A fresh environment gives the first proposal ticket 1. Use the actual ticket returned by stage.

```sh
python3 live.py "$sock" staging stage love/lab/designs/memory.json
python3 live.py "$sock" staging review developer --ticket 1
python3 live.py "$sock" staging promote --ticket 1
python3 live.py "$sock" staging read
python3 live.py "$sock" staging put '[{"path":"facts.owner","value":""}]'
python3 live.py "$sock" staging stage love/lab/designs/memory.json --revision 3
python3 live.py "$sock" staging read
python3 live.py "$sock" staging stop
```

The third revision must be refused, and the final read must still be empty. To try your own replacement, stage your saved JSON, review its ticket and promote it. The browser and this process are independent. They share the same station code. Local review is a label. It is unsuitable for access control. Read [the contract and limits](love/lab/designs/README.md) before testing other designs.

## Rebuild and check the evidence

The kit includes the project source, compiler revision, gallery generator, page templates and test harnesses. The compiler itself is available in the original Mac distribution and the [Love fork](https://github.com/fire17/Love/tree/love). The WebAssembly module is built from the lab package. The included native library and WebAssembly module include the station export. The relay runs the same decision code in a Unix process. Compare the earlier suite engine with this version using `python3 -B verify-pruning.py bin/love-lab.dylib`. The earlier library is included for comparison only. The visual client and independent verification scripts are companion tools. No package install is needed to use the bundled HTML.

* Read `gallery.py` and the three JSON histories to follow each design decision. Run `python3 pack.py` to assemble the page from the checked-in histories, source excerpts, engine and browser code.
* With Node.js and Python 3, run `node drive.cjs`, `node station-compare.cjs` and `node audit.cjs`. The last command uses the native checker. The generated browser project is in `mine.json`.
* With the native binaries on macOS arm64 run `python3 -B service.py bin/love-relay`, `python3 -B client.py bin/love-relay`, `python3 -B histories.py`, `python3 -B generated.py` and `python3 -B worlds.py`. Replay the resulting transcripts with `node station-compare.cjs`. The generated data is synthetic and seeded.
* For browser automation, make `playwright-core` available to Node and set `CHROME` to a local Chrome executable. Run `node browser.cjs`, then `node offline.cjs` in a disposable copy. The scripts generate downloads in the working directory.
* Read `logs/` for recorded results. The tests measure specific behaviors. No all-platform compatibility or performance claim follows from their counts.
