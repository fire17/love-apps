# Maintaining Love Apps

Use Node 22 or newer. There are no npm dependencies. [catalog.json](catalog.json) supplies the gallery, readme table, task guide and machine-readable index. Project order in the file is display order.

## Add or update a project

Only include projects the owner explicitly asked to build with Love in Codex. Verify the request before setting `requested` to true. Keep the supporting messages private. Leave out self-directed prototypes, language development exercises and validation fixtures.

1. Copy one catalog entry and give it a unique lowercase, hyphenated ID. Choose Agents, Desktop, Language, Build or Play. Write a concrete use, a testable first task and the most important constraint. Omit optional fields that do not apply.
2. Set repo to the public owner/name, branch to the intended revision line, and source to its exact HTTPS tree URL. Use an optional path for a subdirectory of an external repository. An optional demo must work signed out. The optional first command starts at the project root after prerequisites. Use keywords for common words a visitor might use to describe the task. Pick an existing art value from [the vector library](scripts/art.mjs) or use initials. The first three entries are the featured row.
3. From the root, run the commands below. Inspect the diff, test the demo and copy its agent prompt. Commit the catalog with the generated changes. GitHub Pages serves main, /docs.

```sh
node scripts/build.mjs
node scripts/test.mjs
git status --short
python3 -m http.server 8080 --bind 127.0.0.1 --directory docs
```

Open [the local gallery](http://127.0.0.1:8080/). Press Ctrl+C to stop it. CI checks committed output for drift. Edit scripts/index.html and scripts/README.md for layout changes. Edit docs/style.css, docs/app.js and docs/heart.js directly for behavior and styling. The catalog URL and agent index stay stable across updates.

## Source folders

For a project hosted in this repository, set folder to projects/ID, repo to fire17/love-apps, branch to main and source to the full folder URL. If it has a self-contained offline page, place it under projects/ID/docs/index.html and point demo to https://akeyo.io/love-apps/play/ID/. The builder copies HTML from that folder into the public site. Inspect scripts inside those pages before including them. They share an origin with the catalog. Preserve attribution and notices. Never include profiles, private conversations, recordings, session IDs, keys or local build caches.

To move a project to its own repository, publish the reviewed folder, verify the new public URL and its demo, then switch repo, source, branch and demo and remove folder from the entry. Regenerate the catalog. The builder removes obsolete generated pages. Retire the former source folder only after checking the new source.

## Rebuild the interactive heart

The browser ships a checked-in module. Updating a catalog entry does not need a compiler. To change the heart, set LOVE_SOURCE to an absolute checkout of [the Love branch](https://github.com/fire17/Love/tree/love), set LOVEC to the absolute compiler or launcher path, and configure the matching standard library, LLVM and wasm-ld. Run `sh scripts/heart.sh`, then `node scripts/test.mjs`.

The first web module used the Love Lens launcher with the core from Love revision 9c04ae6. The graph is rebuilt for each click. JavaScript passes in the previous palette and draws the result. The module has no imports. The [compiler notices](heart/THIRD-PARTY-NOTICES.md) and [license](heart/LICENSE) accompany the compiled core.

