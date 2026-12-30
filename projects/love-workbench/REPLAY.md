# Reproduce the Workbench checks

**Start with START.md.** The HTML works without a server. The executable files and dynamic library under bin are for macOS arm64. This kit includes the Love workspace and its application sources. Build the fork compiler separately at the revision recorded in REVISION.txt if needed. The compiler and the browser test runner are external development dependencies.

## Check the shipped files

From this directory run

```sh
shasum -a 256 -c SHA256SUMS.txt
python3 verify.py
```

On the original architecture this checks the saved histories using the native executable and compares the approved simulation to the compiled programs. On other operating systems verify.py checks the saved results and source equality only. A new build of the native files is required to claim native results there. The three history files capture independent experiments.

| File | Pass counts by revision | Final decision |
| --- | --- | --- |
| history.love.json | 6/9, 9/9 | Ready |
| distinction.love.json | 3/4, 3/4, 4/4 | Ready |
| experiment.love.json | 2/2, 3/3, 3/3 | Refused due to future.owner |

Run `bin/love-rehearse < experiment.love.json` to inspect the mock refusal. Exit code 1 is expected. The other two files return 0.

## Build and test

In a working copy of this kit with lovec on PATH, its matching standard library configured and wasm-ld available, run

```sh
cd love
lovec check .
lovec lint .
BLOOD_NO_VERDICT_CACHE=1 lovec test core lab workbench --timeout 480
lovec build workbench --release --target wasm32-unknown --emit cdylib -o "$PWD/../bin/desk.wasm"
lovec build workbench --release --emit cdylib -o "$PWD/../bin/desk.dylib"
lovec build lab --release --target wasm32-unknown --emit cdylib -o "$PWD/../room/bin/love-lab.wasm"
lovec build --release audit.main -o "$PWD/../bin/love-rehearse"
cd ..
python3 pack.py love .
python3 compare.py
```

The packer only needs Python and the two WebAssembly files. The comparison requires Python, Node.js and a compatible native library. It checks returned session state, rendered markup, output source and approval behavior. The fixtures include fixed histories, input escaping and 75 seeded interaction sequences. These are functional comparisons. No timing claim follows from them.

Run `OUTPUTS=. node tests.cjs` with PLAYWRIGHT_CORE set to the absolute path of an installed playwright-core package. Set CHROME to the local Chrome executable if necessary. The runner uses an isolated offline browser context, exercises five widths, downloads actual exports and records screenshots. It also loads the earlier standalone Love-Workshop.html for file interoperability. The room directory supplies the integrated Workshop host and the current lab module. Files produced by these checks can replace the local copies of the example exports and screenshots.

## Export to native code

The example in native/paper/main.blood is the unmodified browser export. It depends on the local love and lab packages. Copy a new main.blood there to run a different example.

```sh
cd native
lovec build --dev paper.main -o "$PWD/../bin/example"
../bin/example
cd ..
python3 native.py
python3 verify.py
```

For the supplied histories, native.py makes nine test functions by substituting fixture inputs in the exported memory program and preserving the formula bodies. It compiles the combined fixture program and checks its output against the original assertions. Run it with the supplied files. Use independent fixtures for your own designs.

The raw check, build and replay results are in logs. Paths in diagnostic output are abbreviated. See love/workbench/README.md for how the editor works. The earlier standalone Workshop has a separate bundle and remains included for the interoperability check.

