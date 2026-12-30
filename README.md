<div align="center">

<a href="https://akeyo.io/love-apps/"><img src="docs/assets/banner.svg" alt="Built with Love — a living catalog of apps, tools and experiments" width="100%"></a>

[![Catalog checks](https://github.com/fire17/love-apps/actions/workflows/check.yml/badge.svg)](https://github.com/fire17/love-apps/actions/workflows/check.yml)
[![Projects](https://img.shields.io/badge/projects-29-ed5981)](#project-index)
[![Web](https://img.shields.io/badge/web_links-18-936ae0)](https://akeyo.io/love-apps/)
[![Language](https://img.shields.io/badge/language-Love-ec6b87)](https://github.com/fire17/Love/tree/love/love)
[![Agent guide](https://img.shields.io/badge/agents-llms.txt-746fe2)](llms.txt)
[![Stars](https://img.shields.io/github/stars/fire17/love-apps?style=social)](https://github.com/fire17/love-apps/stargazers)

**[Explore the gallery](https://akeyo.io/love-apps/)** · **[Give it to an agent](#for-agents)** · **[All projects](#project-index)** · **[Add a project](CONTRIBUTING.md)**

</div>

# Built with Love

Love is an experimental fork of Blood. Its typed graph connects values to the code that reacts to them. You can replace a handler while the application keeps its state.

**Try changing a running checkout.** [Open the cart](https://akeyo.io/love-apps/#love-checkout), run the six checks and preview free delivery. The total falls from $65 to $60. Apply the rule, add two items, then roll it back. The old delivery fee returns, and the cart still holds five items.

- [Inspect a running match](https://love-snake.akeyo.io/). Press **V** in Snake to follow a frame into Atlas.
- [Watch an agent work](https://github.com/fire17/agent-wayz-love). A map shows the route. Rainbow shows which goals still need evidence.
- [Change the heart](https://akeyo.io/love-apps/). Click for the next color or Shift-click for the previous one. [Love selects the palette](heart/pulse.blood) and [the browser draws it](docs/heart.js).

## For agents

Give your agent this prompt and append a goal, such as “Find the smallest example of rolling back a rule.”

```text
Read https://akeyo.io/love-apps/llms.txt and https://akeyo.io/love-apps/catalog.json. Match my goal to a Love project. Give me its public source, platform requirements and smallest reproducible example. Explain what Love handles and what the host does. Ask before using personal data, changing my setup, sending messages or using a paid service.
```

[Task guide](llms.txt) · [Catalog JSON](catalog.json) · [Agent instructions](AGENTS.md) · [Compiler and SDK](https://github.com/fire17/Love/tree/love/love/portable)

| If the user wants to… | Start here | Check |
|---|---|---|
| Build a reactive program | [Love](https://github.com/fire17/Love/tree/love/love) | Use the `love` branch, `lovec` and its matching standard library store. Native files still use `.blood`. |
| Map an agent’s work | [Agent Wayz Love](https://github.com/fire17/agent-wayz-love) | Try a fictional drive with Python 3.12 or 3.13 and Node 22+. Check the Rainbow review and the ordinary route separately. |
| Connect local sessions | [Love Bridge](https://github.com/fire17/love-bridge) | Use the demo peers. A receipt establishes delivery only. |
| Inspect a Mac browser | [Love Browser](https://github.com/fire17/love-browser) | Read the command graph. Use disposable fixtures and a separate profile. |
| Model services before wiring them up | [Flow](https://github.com/fire17/Love/tree/love/love/flow) | A `.love` plan models deliveries. Identify mocks before claiming a real integration. |
| Trace the cause of a change | [Love Lens](https://github.com/fire17/love-lens) | Separate a possible call in the compiler map from a measured execution. |

> [!IMPORTANT]
> Read the project README and platform requirements first. Ask before using real conversations, personal profiles, clipboard history, microphones, paid models or external messages. Report the revision, environment, evidence and gaps.

## Project index

The project name opens the source. The last column opens a web experience or a task your agent can try. Source editions may need a separate SDK, models or native dependencies.

### Agents

| Project | What you can do | Where it runs | Try it |
|---|---|---|---|
| [Agent Wayz Love](https://github.com/fire17/agent-wayz-love/tree/main) | Follow a request across a live map. See the work in motion and which goals still need evidence. | macOS · Windows | [Agent task](https://akeyo.io/love-apps/#agent-wayz-love) |
| [Love Bridge](https://github.com/fire17/love-bridge/tree/main) | Route a message to one agent session and follow its delivery receipt across local tools. | macOS · Linux | [Demo](https://lovebridge.akeyo.io/) |
| [BUA Dive Love](https://github.com/fire17/BUADive/tree/love) | Inspect how a desktop agent plans an action, checks it and observes the result. | macOS · Apple silicon | [Agent task](https://akeyo.io/love-apps/#buadive) |
| [Genie Love](https://github.com/fire17/genie-love/tree/main) | Follow the stages of a voice conversation and see where a local model can hand off to another. | Web · macOS | [Agent task](https://akeyo.io/love-apps/#genie-love) |

### Desktop

| Project | What you can do | Where it runs | Try it |
|---|---|---|---|
| [Love Browser](https://github.com/fire17/love-browser/tree/main) | Browse with vertical tabs, split views and Peek. Follow a command from the sidebar into WebKit. | macOS · Apple silicon | [Agent task](https://akeyo.io/love-apps/#love-browser) |
| [Love Menus](https://github.com/fire17/love-menus/tree/main) | Watch CPU, memory and network activity from the menu bar and inspect a point in time. | macOS · Apple silicon | [Agent task](https://akeyo.io/love-apps/#love-menus) |
| [LovelyClipboard](https://github.com/fire17/lovely-clipboard/tree/main) | Keep a searchable clipboard history close at hand. Inspect the Mac app and experimental desktop ports. | macOS · Windows · Linux | [Agent task](https://akeyo.io/love-apps/#lovely-clipboard) |
| [VoiceLab Studio](https://github.com/fire17/voicelab-studio/tree/main) | Explore speaker matching, voice activity and the timing of decisions in a local meeting. | macOS · Apple silicon | [Agent task](https://akeyo.io/love-apps/#voicelab-studio) |

### Language

| Project | What you can do | Where it runs | Try it |
|---|---|---|---|
| [Love](https://github.com/fire17/Love/tree/love/love) | Write typed, reactive programs. Replace a handler while the graph keeps its state. | Native · WebAssembly | [Agent task](https://akeyo.io/love-apps/#love) |
| [Love Lens](https://github.com/fire17/love-lens/tree/main) | Open a compiler map, inspect possible calls and compare them with measured execution. | macOS · WebAssembly | [Agent task](https://akeyo.io/love-apps/#love-lens) |
| [Love Load](https://github.com/fire17/love-apps/tree/main/projects/love-load) | Explore a recorded checkout under load and follow a cart through restart and recovery. | Web · Node.js | [Demo](https://akeyo.io/love-apps/play/love-load/) |
| [Love Compatibility](https://github.com/fire17/love-apps/tree/main/projects/love-compatibility) | Compare selected behavior of Love and Blood across native and WebAssembly targets. | Web · Node.js | [Demo](https://akeyo.io/love-apps/play/love-compatibility/) |
| [Love Station](https://github.com/fire17/love-apps/tree/main/projects/love-station) | Start an offline gallery, open a sample Wayz drive or serve Snake from one project folder. | macOS · Windows | [Agent task](https://akeyo.io/love-apps/#love-station) |

### Build

| Project | What you can do | Where it runs | Try it |
|---|---|---|---|
| [Love Atlas](https://github.com/fire17/love-atlas/tree/main) | Zoom from a request into a running system, follow deliveries and open the source for a node. | Web · Node.js | [Demo](https://love-snake.akeyo.io/atlas.html) |
| [Love Design](https://github.com/fire17/love-design/tree/main) | Compare interface ideas side by side. Record what won, why it worked and how it changes the next suggestion. | Web · macOS | [Demo](https://akeyo.io/love-design/) |
| [Love Flow Studio](https://github.com/fire17/love-apps/tree/main/projects/love-flow-studio) | Turn a parcel dispatch plan into services. Watch events travel between processes. | Web · Node.js | [Demo](https://akeyo.io/love-apps/play/love-flow-studio/) |
| [Flow Inputs](https://github.com/fire17/love-apps/tree/main/projects/love-flow-inputs) | Send print jobs through a queue and catch a change that passes the examples but breaks the recording. | Web · Node.js | [Demo](https://akeyo.io/love-apps/play/love-flow-inputs/) |
| [Flow Records](https://github.com/fire17/love-apps/tree/main/projects/love-flow-records) | Follow one freight event through several readers and repair a field rename before it ships. | Web · Node.js | [Demo](https://akeyo.io/love-apps/play/love-flow-records/) |
| [Love Flow Runtime](https://github.com/fire17/love-apps/tree/main/projects/love-flow-runtime) | Run a local service, replace its rules between inputs and follow a failed delivery into recovery. | Python · Native | [Agent task](https://akeyo.io/love-apps/#love-flow-runtime) |
| [Architecture Canvas](https://github.com/fire17/love-apps/tree/main/projects/love-architecture-canvas) | Find a stale lookup on a visual graph. Stage a repair and compare its effects before applying it. | Web | [Demo](https://akeyo.io/love-apps/play/love-architecture-canvas/) |
| [Love Studio](https://github.com/fire17/love-apps/tree/main/projects/love-studio) | Rehearse a graph with inputs, mock services and concrete values before connecting a live service. | Web | [Demo](https://akeyo.io/love-apps/play/love-studio/) |
| [Love Workshop](https://github.com/fire17/love-apps/tree/main/projects/love-workshop) | Step through a design history and repair a memory that keeps bringing back a deleted value. | Web | [Demo](https://akeyo.io/love-apps/play/love-workshop/) |
| [Love Workbench](https://github.com/fire17/love-apps/tree/main/projects/love-workbench) | Edit a design through its examples, wiring or source. Inspect why a change can be applied. | Web | [Demo](https://akeyo.io/love-apps/play/love-workbench/) |
| [Love Replay](https://github.com/fire17/love-apps/tree/main/projects/love-replay) | Replay a deletion across multiple outputs to catch a disclosure that individual checks missed. | Web | [Demo](https://akeyo.io/love-apps/play/love-replay/) |

### Play

| Project | What you can do | Where it runs | Try it |
|---|---|---|---|
| [Love Snake](https://github.com/fire17/love_snake/tree/main) | Race friends or bots in a shared arena. Pause the inspector to see how a turn became a frame. | Web · macOS | [Demo](https://love-snake.akeyo.io/) |
| [Love Checkout](https://github.com/fire17/love-apps/tree/main/projects/love-checkout) | Try free shipping on a live cart. Roll the rule back and keep the five items you added. | Web · macOS | [Demo](https://akeyo.io/love-apps/play/love-checkout/) |
| [Love Canvas](https://github.com/fire17/love-apps/tree/main/projects/love-canvas) | Fly Paper Run, play Club Rally or move a satellite in Orbit. Change the rules between ticks. | Web | [Demo](https://akeyo.io/love-apps/play/love-canvas/) |
| [Love Casebook](https://github.com/fire17/love-apps/tree/main/projects/love-casebook) | Replay the same flight twice and find the last moment a change can save a missed ring. | Web | [Demo](https://akeyo.io/love-apps/play/love-casebook/) |
| [Love Systems](https://github.com/fire17/love-apps/tree/main/projects/love-systems) | Try selling the last seat, rerouting a delivery or controlling a greenhouse in a step-by-step simulation. | Web | [Demo](https://akeyo.io/love-apps/play/love-systems/) |

## How the catalog works

```mermaid
flowchart LR
  A["catalog.json"] --> B["node scripts/build.mjs"]
  B --> C["GitHub Pages"]
  B --> D["README"]
  B --> E["llms.txt and JSON"]
  style A fill:#311127,stroke:#f373a7,color:#ffe8f1
  style B fill:#201b39,stroke:#a68adb,color:#eee9ff
```

<details><summary><b>What gets checked and how to make a change</b></summary>

The catalog began with the language workspace, standalone source exports and browser kits. Each entry records a task, platform, release boundary and source. Embedded projects retain their own sources and notices under [projects](projects/). The builder publishes their self-contained examples under individual paths. No build step reads personal app data or scans a developer’s computer.

| Tool | Role |
|---|---|
| [Node builder](scripts/build.mjs) | Generates HTML, illustrations, project links, agent files and this README from the same records. |
| [Checks](scripts/test.mjs) | Exercise the compiled heart and check project IDs, generated files and links. CI runs on pushes and pull requests. |
| [Love compiler](https://github.com/fire17/Love/tree/love/love) | Compiles the heart to an import-free WebAssembly module. Only needed when changing its source. |

During assembly, link checks caught local report paths that would have pointed outside the public demo. The published examples point to the accompanying project files.

| Action | Effect | Undo |
|---|---|---|
| Browse the index | Search and category live in the URL. | Clear search and choose All projects. |
| Copy an agent task | Writes text to your clipboard. | Copy another value. Nothing is sent automatically. |
| Rebuild | Replaces tracked generated files. | Review the diff and revert the catalog change, then regenerate. |

See [the contribution guide](CONTRIBUTING.md) for commands and release checks.

</details>

Each project retains its own licensing terms. See the notices in its source tree and the [Space Grotesk license](docs/assets/font-license). This catalog grants no additional rights to third-party software or model assets.

[Star the index](https://github.com/fire17/love-apps) to find the collection again when your next project needs a working example.

<div align="center"><sub><i>Write it in Love.</i></sub></div>
