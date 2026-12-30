# Love Flow Runtime

Run a local service, replace its rules between inputs and follow a failed delivery into recovery.

[Love Apps](https://github.com/fire17/love-apps) · [Love language and SDK](https://github.com/fire17/Love/tree/love/love)

## Try it

Compare mock.love, stock.love and fault.love. Trace a failed input in the supervisor before attempting a repair.

From this checkout, with the prerequisites below in place, run

```sh
lovec test flow --offline
```

Build the native engine before starting the local Python host. Use only disposable example data.

From this folder, run `lovec build supervisor.main --offline --release -o ./engine`, then `python3 -B server.py --open`. [Host guide](HOST.md) · [Protocol](Protocol.md) · [Capabilities](Capabilities.md). WebAssembly powers previews. The native executable must be built locally. Stop the foreground server with Ctrl+C.


## For agents

Start with the example above. Read the relevant source and tests before changing anything. Use a scratch directory for generated outputs and report the revision, platform and observed result. Ask before accessing personal data, using paid services or enabling persistent integrations.
