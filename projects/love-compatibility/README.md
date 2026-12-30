# Love Compatibility

Compare selected behavior of Love and Blood across native and WebAssembly targets.

[Open the demo](https://akeyo.io/love-apps/play/love-compatibility/) · [Love Apps](https://github.com/fire17/love-apps) · [Love language and SDK](https://github.com/fire17/Love/tree/love/love)

## Try it

Find the targets in the report, run the test-plan checks and distinguish a matching result from a performance claim.

From this checkout, with the prerequisites below in place, run

```sh
node --test test-plan.test.cjs
```

The report covers selected cases on specific hosts. It cannot establish universal parity or speed.

For offline use, open [docs/index.html](docs/index.html) in a current browser. The HTML includes the web runtime.

Run `node portable.cjs` with Node 24+ and its WASI preview support to exercise the included browser and WASI modules. The published page is a snapshot. The native comparison scripts expect additional local executables and archived reports.


## For agents

Start with the example above. Read the relevant source and tests before changing anything. Use a scratch directory for generated outputs and report the revision, platform and observed result. Ask before accessing personal data, using paid services or enabling persistent integrations.
