# Love Flow Studio

**Write the architecture and run it.** Open Love-Flow-Studio.html for the self-contained editor. For a separate OS process per named group, run the single-file local host with Node 22 or later.

```sh
node Love-Flow-Processes.cjs
```

Open the local address it prints. The local host binds to 127.0.0.1 and stops after 30 minutes without a page request or delivery. Ctrl+C stops it manually. Use a current desktop browser. The two modes share the editor and the same compiled Love engine. The offline page uses browser workers. If the browser cannot run workers it labels a local fallback.

## Try a system in four stages

Open **Build story** above the code. Each chapter starts a fresh session with the first stage in Live and the chapter in Draft. Save an existing draft or recording from the folder first.

1. **One primitive.** A price service multiplies order size by 12. Replace 12 with 10 and watch the existing test catch the change. The source stays editable.
2. **Subscribe across processes.** Payment is still a mock. An invoice travels to the mock and a paid event wakes the warehouse. A mock can run in simulation. Review prevents it from replacing Live.
3. **Catch a double action.** Send 8. The draft flags an invoice for 96 and also processes the payment. Three tests pass. A fourth catches the sale that should never have happened. Click the status below the code to see its expected and actual values.
4. **Run the corrected system.** The settlement guard only allows invoices up to 60. Select **Swap live**, then approve the release. Set the input to 3 and click **Send**. Switch between **Processes**, **Services** and **Steps**. Each view comes from the same program.

## Change a running system

Open the project name and choose **Parcel dispatch** for a fresh, fully implemented baseline. Loading a system sends its first declared input once. The initial sale is 36. Send 8 to see the review route leave sales at 36.

Change just the first guard from `when value <= 60` to `when value <= 120`. Choose **Compare**. The dashed outline identifies the edited service. Live keeps its previous total. The draft charges an extra 96. Try to swap it. The failed test blocks promotion. Restore 60 to repair the draft.

Choose **+ Service**, subscribe to `paid`, name the process `Delivery`, the service `track` and the output `tracking`. Keep `value * 2` and click **Write to draft**. The editor writes the corresponding source. Set the input to 3. Choose **Stream**. Review and swap the draft during playback. The existing sales total survives the installation. The new subscriber reports 6 on the next paid order. **History** lets you stage an earlier program and review it again.

## Start your own

Choose **+** beside the title or open the library and select **New system**. You get a minimal input, service and check. Edit them directly. To start with an independent contract, import a .love file or paste a complete program and use **Start as a new system** in review if the contract differs. This starts fresh state and history. Use the folder to export first.

```text
system Counter
input tap = 1
state xo.count = 0

process Device
  service count on tap
    set xo.count = xo.count + value

process Screen
  service display on xo.count
    emit shown = value

test tap 2 -> shown 2
```

Use **Syntax** for the primitive reference. This is structured executable pseudocode. Write one statement per line, with spaces between tokens. A service's `value` is its incoming integer. A `let` is local. A false `when` ends this delivery. A `set` triggers watchers only on change. An `emit` always publishes. Multiple services can subscribe to the same topic. Group them in one process or spread them across several.

The **Glasshouse** example makes the difference visible. A first high temperature turns the fan on. Send the same temperature again. Only the thermometer runs. Its proposed state is already current. A lower temperature reactivates the downstream path.

## Read the evidence

- Select a node to inspect its input, actual operations and last values. Choose **Show source** to select its declaration. In Steps select an operation to locate the corresponding line. Drag to rearrange nodes. Pan, zoom and fit the map using the lower controls.
- The trace is grouped into delivery waves. Parallel marks separate subscribers in one wave. Click a receipt and follow **Show cause** back to its publisher. Use the wave arrows to rewind the last event. This pauses the stream and reconstructs intermediate state for display. It never resends the input.
- The two versions receive shared inputs independently. Identical versions in equal states may share a deterministic result. The code pane edits Draft. While editing, a preview uses the prior Live input and its pre-event state. Invalid source leaves the last valid plan intact. Promotion rechecks the test suite in workers and probes the last input against the latest live state. The probe is discarded. An installation takes effect between inputs.
- The timing shows one input's propagation, including transport and any worker startup. A start label identifies worker creation. Rendering and source compilation are separate. The local process inspector shows the worker PID for a delivered service. A declared group without a delivery may have no worker yet.
- Export a draft as source or save a live recording. A recording includes initial source, up to 4,096 successful live actions, accepted replacements and final state. Import it to reconstruct and verify the final state. Source and revision history use browser storage when available. A new loopback port has a different storage origin.

## Scope

This version supports bounded integer signals, arithmetic, comparisons, local bindings, conditional paths, multiple subscribers, change-driven state, mocks and checked local replacement. The Love compiler and evaluator run as WebAssembly inside a JavaScript scheduler and editor. The process host uses Node child processes and local IPC. The browser schedules message waves and owns state in both modes. A worker handles pure service logic. A swap replaces the plan and retains state. It does not migrate arbitrary binaries, perform external effects or deploy independent network services.

A failed delivery, conflicting writers or a runaway loop aborts that root input for the affected version. The host caps one input at 64 waves, 256 deliveries and 512 queued messages per wave. Up to 16 named process groups are supported per local server pool. Use a new server for an unrelated collection of groups. Finite tests are evidence for the recorded cases. Stronger guarantees require richer contracts, typed payloads, recovery and more platforms.
