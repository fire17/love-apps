# Architecture Filter

Separate the outcome someone asks for from the mechanism they propose. The bundled example uses a fictional order queue. Compare “Keep orders visible offline” with “Use SQLite.” Select either claim to inspect the supporting excerpt.

[Open example](https://akeyo.io/love-apps/play/architecture-filter/) · [Review instructions](architecture-filter/SKILL.md) · [JSON format](architecture-filter/references/model.md) · [Architecture Atlas](architecture-atlas/SKILL.md)

## Run with Node

```sh
node architecture-filter/scripts/build.cjs example.json
node architecture-filter/scripts/build.cjs example.json out
```

The first command checks the example and prints counts. The second writes an offline report with Hebrew navigation. The reviewer chooses the clauses and labels. The Love module calculates the distributions and layout. The optional Atlas tool connects reviewed sources across projects.

## For agents

Use only authorized material. Preserve who said what and keep proposed mechanisms separate from required outcomes. The generated report contains its excerpts. Never commit personal sessions or real reports. The published demo uses only example.json.
