<div align="center">

<a href="https://akeyo.io/love-apps/"><img src="docs/assets/banner.svg" alt="Built with Love — a living catalog of apps and tools" width="100%"></a>

[![Catalog checks](https://github.com/fire17/love-apps/actions/workflows/check.yml/badge.svg)](https://github.com/fire17/love-apps/actions/workflows/check.yml)
[![Projects](https://img.shields.io/badge/projects-%%COUNT%%-ed5981)](#project-index)
[![Web](https://img.shields.io/badge/web_links-%%DEMOS%%-936ae0)](https://akeyo.io/love-apps/)
[![Language](https://img.shields.io/badge/language-Love-ec6b87)](https://github.com/fire17/Love/tree/love/love)
[![Agent guide](https://img.shields.io/badge/agents-llms.txt-746fe2)](llms.txt)
[![Stars](https://img.shields.io/github/stars/fire17/love-apps?style=social)](https://github.com/fire17/love-apps/stargazers)

**[Explore the gallery](https://akeyo.io/love-apps/)** · **[Give it to an agent](#for-agents)** · **[All projects](#project-index)** · **[Add a project](CONTRIBUTING.md)**

</div>

# Built with Love

Love is an experimental fork of Blood. Its typed graph connects values to the code that reacts to them. You can replace a handler while the application keeps its state.

**Inspect a game as you play.** [Start Love Snake](https://love-snake.akeyo.io/) with bots. Press **V** to follow a frame into Atlas, then [find the rule](https://github.com/fire17/love_snake/tree/main/game) that decides what happens when two snakes collide.

- [Sketch a system in Flow Studio](https://akeyo.io/love-apps/play/love-flow-studio/). Follow a request across services and swap one implementation while the model runs.
- [Watch an agent work](https://github.com/fire17/agent-wayz-love). A map shows the route. Rainbow shows which goals still need evidence.
- [Change the heart](https://akeyo.io/love-apps/). Click for the next color or Shift-click for the previous one. [Love selects the palette](heart/pulse.blood) and [the browser draws it](docs/heart.js).

## For agents

[Find a project for your agent](https://akeyo.io/love-apps/#give) by typing a goal. The local matcher suggests up to three projects and prepares a prompt with the source and limits. Your text stays in the browser until you share it.

Or paste this prompt into your agent and add your goal.

```text
%%PROMPT%%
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

%%TABLE%%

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

Each project began with a direct request from the owner to build it with Love in Codex. Each entry records a task, platform, release boundary and source. Embedded projects retain their own sources and notices under [projects](projects/). The builder publishes their self-contained examples under individual paths. No build step reads personal app data or scans a developer’s computer.

| Tool | Role |
|---|---|
| [Node builder](scripts/build.mjs) | Generates HTML, illustrations, project links, agent files and this README from the same records. |
| [Checks](scripts/test.mjs) | Exercise the compiled heart and check project IDs, generated files and links. CI runs on pushes and pull requests. |
| [Love compiler](https://github.com/fire17/Love/tree/love/love) | Compiles the heart to an import-free WebAssembly module. Only needed when changing its source. |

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
