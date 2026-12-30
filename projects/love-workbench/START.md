# Love Workbench

*Write it with love... Write it in Love.*

Open **Love-Workbench.html** in a current desktop browser. It is a local, offline application. **Save history** preserves applied revisions through the selected version. **Save experiment** keeps an unfinished draft in its own file. Use **Import** to resume. The tab itself is temporary.

## The question that shaped the tool

In [Amelia Wattenberger’s talk](https://www.youtube.com/watch?v=PAy_GHUAICw&t=868s), comparing places to stay leads to a new action. Someone can circle several acceptable listings and ask about early arrival in one go. That question emerges at the group level. In the [conference transcript](https://ai.engineer/api/data/transcript?format=json&slug=climbing-the-ladder-of-abstraction), her writing example also imagines editing a narrative shape and then inspecting what changed in the prose.

In Love the starting question is “Who should experience a change?” Tick Worlds to define that group. A different question, “Who else would be affected?”, requires testing every World. The resulting proposal is still a draft. Inspect the binding and decide whether to accept the change. A click on a World name controls inspection independently of permission to change its answer.

## 1 · Try one change three ways

Open **Memory that forgets**. The records for Mira, Alex and Noor were cleared but the index still remembers them. All three failures are selected. Try each route from v1.

- **Visual** — select `wiki.lookup` and remove `index.owner ×`.
- **Code** — remove `,"index.owner"` from the input list of the derive statement. Run the draft.
- **Hybrid** — choose **Find a repair**. Follow the exact edit on screen. A click on the node selects its line. Cursor on a binding and **Show line in Flow** goes back.

Expect all nine Worlds to pass. Click **Apply change**, then **Export .blood**. The browser test produced byte-identical files through all three routes. The export is the base program, with a `paper` package and the `love` and `lab` dependencies in the kit. The nine-World test contract travels with the history.

For a more revealing failure, select only **Deletion** before removing the wire manually. Nine examples still pass, but two answers changed outside the selection. Click **Inspect rule**. The editor opens a copy of the same approval plan with the scope condition false. Change **all** to **any** using **Use any**. Six tests catch the mistake. Return to your untouched draft. **Failures** selects every originally failing World. Review and apply.

## 2 · Find an impossible specification

Choose **Two empty records**. A person awaiting first sync should still see Mira. A person whose owner was explicitly cleared should see an empty result. Their raw inputs are identical. No deterministic rearrangement of the current inputs can separate these cases.

1. Keep **Deleted** selected. Click **Add a distinguishing fact**. Enter `history.deleted`. Approval is still blocked. No expectation or existing rule was changed.
2. **+ Add a path** named `view.owner`. Choose the `choose` rule. Leave the value empty. In the inputs field, enter `history.deleted, facts.owner, wiki.lookup`.
3. Choose **Observe here**. Verify four passing Worlds and apply. Import **distinction.love.json** for the completed three-revision history.

This is a modeling decision. The author must check that the real data source can supply the missing fact. The example does not build that producer.

## 3 · Go from design to rehearsal and back

From the approved memory project click **Rehearse**. In the embedded Workshop choose **Stage**, **Review**, **Promote**. Under **Live inputs** load **Deletion** and apply. Verify an empty result. Reopen **Live inputs**, set the first field to Noor and apply. The running answer should change. **Bring back a copy** imports the selected design history. The temporary destination and live state stay behind. No server receives data.

Try **New** for a blank starting point with two examples. Use **+ World** to record another expectation. Add a mock with **+ Add a path**. Use **Save experiment** to keep the work. The supplied **experiment.love.json** has three passing examples and an unfinished producer. It cannot be released. **Use as input** changes the mock into an input. A real system must still supply that input.

## What this build supports

The editor, approval plan, conflict detection, proposal search, source projection, UI rendering and evaluation are written in Love. The portable shell uses HTML, CSS and JavaScript for the browser, revision files, selection, dialogs and embedded Workshop. The embedded Workshop uses a JavaScript UI and Love WebAssembly engine.

This is a reversible subset of Love XO with 10 binding forms, string values, one observed output, at most 128 paths and up to 64 additional Worlds. The checked scope covers changes to observed answers. Internal effects are outside this model. Search is deterministic, tries up to 32 single edits and can miss a solution. Saved experiments are separate copies with no deployment authority. Current rehearsal destinations are local simulations. Native verification here used macOS arm64. Full language parity, arbitrary source round trips, safe production deployment and faster performance on all platforms remain open.


[Source checkpoint d0e43ce](https://github.com/fire17/Love/tree/d0e43cef6fb3223ecf9e7dde3e34c2e68cb5f9fc/love/workbench) · [Reproduction instructions](REPLAY.md)
