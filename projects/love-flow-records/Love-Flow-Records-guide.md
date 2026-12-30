# Flow Studio • Record events

[Open the editable canvas](docs/index.html) · [Run the process host](Love-Flow-Records-Processes.cjs) · [Open the sample source](Love-Freight.love) · [Replay the session](Love-Freight-session.json) · Get the kit

This is a separate local build. It keeps its own draft storage so the previous Flow Studio and its saved work remain available. It uses the existing Love Flow engine from revision 05c86c5. The new syntax is implemented in the Studio adapter. The general compiler grammar and the scalar library ABI are unchanged.

## Try it in three minutes

1. Open **Love-Flow-Records.html**. The first input sends four crates. Inspect **weigh** to see one event with two fields. **Lift** and **Safety** receive the same count and weight. Click a delivery along the bottom, then **Show cause** to follow the message upstream.
2. Send **9**. Nine crates weigh 54 kg. The system emits an overload of 4, and the loaded count stays at 4. Send **4** to take the ordinary route again.
3. Open **Build story** and select **Break a reader**. The draft renames kg to mass. The status bar identifies the line still reading value.kg. Live retains its original producer. You can keep sending events.
4. Open **Build story** again and choose **Grow the contract**. The old names remain. The draft adds cost and a pricing service. Choose **Compare**, send 4 and inspect quoteTotal. Click **Swap live** and confirm. The next event uses the new implementation and continues from the prior loaded count.
5. Choose **Draft** and **+ Service**, select load, then click **value.cost**. Enter your own process, service and output names. The preview is the source the canvas will insert. Watch the new subscriber when you send another input.

The folder button exports source or live recordings. Import Love-Freight-session.json to replay a saved upgrade. Open the system menu to start from scratch or switch examples. Switching systems starts a new session.

## What a record means

```text
input crates = 4
process Dock
  service weigh on crates
    emit load = { count: value, kg: value * 6 }
process Safety
  service check on load
    when value.kg > 50
    emit overload = value.kg - 50

test crates 4 -> load:kg 24
test crates 9 -> overload 4
```

A producer publishes one complete event. Arithmetic is compiled and evaluated through the same Love WebAssembly engine that runs scalar flows. Studio groups the results into one receipt inside the worker. A missing field, failed expression or out-of-range value cannot publish a half-built event. State changes remain provisional until the root input completes.

- Each record has 1–16 distinct fields with bounded integer values. Use a short ASCII identifier per field. Record declarations occupy one line. Use spaces around arithmetic operators. In record plans, value.field is reserved for reading incoming fields.
- Field order can vary. All emitters of one topic must agree on field names. Bare value cannot read a whole record in an arithmetic expression. Select a field instead.
- Replacement keeps the original input and state declarations, tests and every existing record field, including fields without current readers. A rename is an incompatible removal. Publish both names or start a separate system. These checks verify shape and declared examples. They cannot prove the meaning of a field or every behavior.
- External stimuli and persistent state remain individual integers. Nested records, optional fields, strings, arrays and migrations that retire old contracts are future work. The 32 KiB and 512 line limits also apply after expansion into scalar operations.
- Browser workers or local OS processes communicate through the scheduler. The scheduler stages changes between complete root inputs. No distributed consensus, persistent message queue or external side-effect rollback is provided.

## Use separate operating system processes

With Node 22 or newer, run the following in the folder containing the download. Open the printed loopback address in a browser. Each process node lists its worker PID. The server ends after 30 minutes of inactivity or when stopped with Control-C.

```sh
node Love-Flow-Records-Processes.cjs
```

The HTML file alone uses browser workers. The local server is optional. Both versions work without an internet service.

## Evidence and replay

The kit contains editable sources, both engine builds, checks, raw process traces and screenshots. Read REPLAY.md first. Two small fixtures document the original failure and the compatible change. The supplied replay finishes with 13 loaded crates. Timing is deliberately excluded from the comparison because this host was heavily loaded.
