LOVE  /  START HERE

Extract this folder first. Open START-HERE.html in a browser.
The eleven gallery demos work offline. The map requires Node 22+ and
Python 3.12 or 3.13. Install the Python launcher on Windows.
Run commands in this folder. No installer or login is bundled.

node station.cjs map       Open the example in Agent Wayz Love
node station.cjs snake     Serve the game at http://127.0.0.1:51983/
Ctrl+C                    Stop the foreground server

For an editable map and a private journal see Agent-Wayz/README.md.
Agent entry points live under .agents/skills in both source trees.
Use /loveways, /love-ways, /agentic-ways or /agent-wayz where supported.
Project clients without automatic discovery can open AGENTS.md directly.

NATIVE DEVELOPMENT

Keep the platform SDK separate. Extract it under SDK here or set LOVE_KIT
to the directory that contains bin, std-store and baseline. Never copy
a Mac executable to Windows. See Projects/Love/love/portable/README.md.
Use the platform-specific C++ toolchain described in that file.

node station.cjs run       Run the XO replacement demo
node station.cjs test      Test the application packages and Snake
node station.cjs build     Build and test the full native Wayz host
node station.cjs native    Launch that host with a local sample
node station.cjs compare   Measure both compilers from the same SDK

The host and live map are different editions. The complete tactical and
strategic map is "map". The native server lab is "native". Live capture
and peer delivery require a supported Mac setup. Windows can use the
manual journal and the live agent CLI.

No benchmark results are uploaded. Check Verification/results-*.json.
Both time and correctness matter. Identical binaries cannot establish
a runtime advantage. Existing reports describe the machine that ran them.
These measurements do not establish an advantage on another machine.

UPDATES

Versions in VERSIONS.txt identify these source snapshots. Clone from
the public repos for development. Keep edits on your own branch.
See START-HERE.html for update commands. The SDK is a separate version.
SHA256SUMS covers the original contents of this folder except itself.
