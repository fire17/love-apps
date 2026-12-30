# Flow Studio • Rehearsing a release

[Open the canvas](docs/index.html) · [Start the process host](Love-Flow-Inputs-Processes.cjs) · [Edit the plan](Love-Print.love) · [Restore the recording](Love-Print-session.json) · Source and tests

## Try the print queue

This build keeps its own browser drafts. The earlier Studio versions keep theirs. The example simulates a job queue entirely in memory.

1. Open the canvas. The first job has 6 pages and 3 sets. Click **estimate** to inspect the ticket. The state and the counter both show 18.
2. Send 5 pages and 2 sets. The counter advances to 28. **Build story → Send a two-set job** does the same thing.
3. Choose **Build story → Find a hidden regression**. All four tests are green. Choose **Swap live**. The recorded second job needed ten sheets. The candidate counts eleven. The release stays blocked until you acknowledge that change. Close review without accepting.
4. Choose **Build story → Rename total to sheets**. The producer now emits sheets, but the first subscriber on line 12 still expects total. Click **Map fields**. Select sheets as the source for total. Inspect the generated line, then **Write aliases to Draft**.
5. Choose **Swap live**. Both recorded inputs match. Confirm the swap. Send 4 pages and 1 set. The count becomes 32 and the ticket carries both total and sheets.

The folder menu saves the editable pseudocode and the live recording separately. Choose **Open a file** and import Love-Print-session.json to restore the verified state. Use the system menu to switch examples. Save your own work before loading another system.

## Write a different system

```text
system Batch size
input batch = { width: 8, height: 3 }
process Layout
  service area on batch
    emit size = value.width * value.height
test batch { height: 2, width: 7 } -> size 14
```

The input declaration creates numeric controls. Move among inputs with the topic selector. **+ Service** offers the fields available on the selected topic and writes the subscription into the same source. Click a service or a trace entry to follow the resulting event. The map shows a summary of up to three fields on each card. Use the inspector for the others.

External inputs accept one integer or a flat record with 1–16 named integer fields. Input order is irrelevant. Each field is required exactly once. Extra fields, fractions and values outside ±1 billion stop the input before dispatch. Use spaces around arithmetic operators. Each field on an emitted record can contain a formula. Input defaults and test stimuli use integer literals. Test a particular output field with topic:field. Mutable state slots are still integers.

## Understand the review

The review reruns the session from declared defaults in two isolated copies. One follows the releases that actually occurred. The other runs the proposed implementation on every recorded stimulus. It compares old topics in emission order within each topic and compares old state slots after each input. Added fields and topics are permitted. A missing emission, changed number or changed state is reported. The panel counts affected inputs and shows the first difference. Approval allows an intentional change. An execution error, broken contract or failed test cannot be approved through this control.

Rehearsal does not commit its simulated state. Installation preserves the current live values and starts newly added state at defaults. The visual mapping copies an expression into a second field on the same emitted record, preserving the old name. Check the expression before applying. It does not infer units, migrate external input contracts or rewrite historical data.

Recordings contain local events, accepted source versions and review summaries. The kit includes an independent replay and a review verifier. These are local records, without authenticated approval or tamper protection. Histories are limited to 4,096 actions. The release gate requires a complete recording. Simulated input coverage cannot establish correctness on unseen cases or undo external side effects.

## Run the actual processes

With Node 22 or newer, run the downloaded host from its folder.

```sh
node Love-Flow-Inputs-Processes.cjs
```

Open its loopback address. The example starts four OS processes. Inspect a process for its PID. The standalone HTML uses browser workers. Replaying a saved session checks it locally before another send starts workers. The browser does not need an external service.

This prototype uses the Flow Studio adapter and the existing Love engine from 05c86c5. It extends Studio pseudocode. The general compiler and ABI have not changed. Testing covered one physical Apple silicon Mac. No cross-platform speed result is claimed.
