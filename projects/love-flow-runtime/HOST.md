# Running Love Flow locally

Use the supplied native engine on an Apple silicon Mac with Python 3.9 or newer. No Python packages are needed. In Terminal, change to the folder containing this file and run

```sh
python3 -B server.py --open
```

The first line prints the local URL. Keep the terminal open. Omit `--open` to copy the URL yourself. The default `--port 0` chooses a free port on IPv4 loopback. A specific port can also be supplied. Use the printed address exactly. Other tabs at the same address share the same live state.

**Closing the server ends this session.** Copy source you want to keep before pressing Control-C. All engine state, recorded commands, incidents and retry receipts are held in memory. Killing just the native worker leaves this history available to its Python host.

## Follow one command

A browser opened at the printed URL can inspect the current plan using

```js
const response = await fetch('/command', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({action: 'inspect'})
})
const state = await response.json()
const cursor = Number(response.headers.get('X-Love-Records'))
```

For other local HTTP clients, set `Origin` to the printed URL without its trailing slash. The request needs one matching Host, one matching Origin, one Content-Length and an uncompressed UTF-8 JSON object. Use `application/json` with an optional `charset=utf-8`. Unknown fields, duplicate keys, mismatched types, chunked bodies and cross-origin browser requests are refused. Omitted fields get these defaults.

```json
{"action":"inspect","source":"","name":"","value":0,"generation":0,"owner":"","incident":0}
```

`inspect`, `simulate` and `check` leave the live journal alone. For `swap`, `send`, `rollback`, `claim` and `resolve`, send the current generation. Pass the incident number and local owner label when claiming or resolving. A 200 response is the engine's original JSON. Check both `ok` and `accepted`. A failed event can still be accepted when it records an incident. Such a change is saved and wakes watchers.

For a write, generate an `X-Love-Request` identifier once and reuse it only when retrying that exact command. IDs may contain 1–100 ASCII letters, digits, periods, underscores, colons or hyphens. Repeating an accepted command with the same ID retrieves its original response. A new ID is a new command. If the original receipt has expired or the ID is reused for a different command, the host returns 409 and does not repeat the change. Unaccepted requests and pure reads do not reserve IDs. Read `inspect` for current state after receiving an old receipt. Never rely on the ID after a server restart.

## Watch from another tab

Send `GET /changes?after=N` with the last `X-Love-Records` value. A different count returns immediately. Otherwise the server waits for a committed change or 12 seconds. The response includes `X-Love-Records` and a JSON object such as `{"records":5,"changed":true}`. On a change, finish any pending local command, compare the returned count with your current one, then inspect if a refresh is needed. A timeout returns the same count and `changed: false`. Multiple changes may collapse into a single notification.

Use one outstanding watch per visible tab. Abort it when hidden. Four watches can wait concurrently. Additional waiting requests get 429. Back off and try again. A disconnect or server shutdown releases the slot. Waiting uses sockets and makes no engine call.

| Response header | Meaning |
| --- | --- |
| X-Love-Records | Accepted changes in the current host session |
| X-Love-Agent | Incident owner reported by the engine, or `operator` if absent or unsuitable as a header |
| X-Love-Restarts | Replacement native processes started since the first launch |
| X-Love-Replayed | Commands restored on the most recent successful worker startup, reset during recovery |
| X-Love-Retry | 1 when the host made its second attempt for this HTTP command |
| X-Love-Duplicate | 1 when an original receipt was returned from memory |

Only the record count is needed for a successful watch. The complete header set accompanies command responses. Owner labels identify local responsibility and have no authentication or access-control role.

## Recovery and bounds

The Python host serializes commands through one long-lived native process. A single JSON line goes in and one JSON line comes out. The host checks every accepted replay result against the SHA-256 digest of the exact original response bytes. The native program must be deterministic and self-contained. A missing worker, a timeout or an invalid reply causes the worker to be discarded. The host can start a replacement, rebuild the accepted history and retry once. A replay mismatch stops the command with 503. A later request can attempt a fresh reconstruction. The host never sends a new command to a partially restored engine.

| Limit | Behavior |
| --- | --- |
| 12 concurrent HTTP handlers including four waiting watches | Excess connections close. Request uploads have a five-second deadline. |
| 2 seconds to obtain the engine lock | A busy host returns 503. |
| 3 seconds per native command, 8 seconds total per replay pass | One retry at most. A repeated timeout returns 504. Launch and cleanup may add time. |
| 256 KiB HTTP body, 32 KiB UTF-8 source, 256 bytes each for name and owner | Oversized body or source gets 413. Invalid fields get 400. |
| Signed 64-bit value, unsigned 64-bit generation and incident | Use integers. Browser numbers should stay within the JavaScript safe integer range. |
| 4 MiB response before the line ending | Larger replies fail the protocol. Static files have the same 4 MiB ceiling. |
| 2,048 accepted changes or 4 MiB of normalized command lines, whichever fills first | A write that would exceed either limit gets 507 before execution. Reads remain available. |
| 16 MiB of cached keyed receipts | Oldest reply bodies expire first. Accepted IDs stay reserved for the session. |

These bounds describe the command and receipt buffers. They exclude Python object overhead and the native engine's memory. The host discards native stderr and keeps no access log. It creates a separate process group with a minimal environment. It launches only the regular file named `engine` beside `server.py`. Requests cannot select programs, supply shell arguments or ask the host to read paths. The static allowlist covers `index.html` and top-level `.js`, `.css` and plain-text `.love` examples with simple filenames. Keep the whole directory trusted. The native binary runs with the local account's privileges. Process separation does not provide an OS sandbox.

This service is intended for one trusted machine. Local programs can supply HTTP headers. Do not expose it through a reverse proxy or use it for sensitive data. It provides no authenticated users, disk persistence, distributed coordination or guarantees for external side effects. The launcher's browser option opens the local URL only.

## Reproduce the checks

```sh
python3 -B host_tests.py --native-only
python3 -B host_tests.py --fixtures-only
python3 -B host_tests.py --report my-new-report.json
```

The last command runs both suites and requires a fresh report filename. Tests use private temporary folders and newly launched loopback servers. Existing user sessions are never targeted. The native test terminates its own worker twice, pauses a third worker, compares full inspected state after recovery and checks an incident claim, duplicate receipt, resolution and rollback. The fixture tests additionally cover malformed replies, divergent replay, simultaneous clients, disconnected watches, capacity limits and stalled pipes. They deliberately wait for real timeout intervals. All temporary hosts and workers are stopped at the end.
