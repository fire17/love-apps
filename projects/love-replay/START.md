# Love Replay

*Write it with love… Write it in Love.*

Open **Love-Replay.html** in a current browser. It runs offline and starts an isolated rehearsal with the first revision serving synthetic data. No commands are sent to a real environment. Use **Save history** before closing this tab.

## Can a release pass every World and still disclose a private edit?

Yes. The old suite only asked about the owner's card. Search has its own preview and presence flag. On revocation all three must change together. During a private edit all three must stay hidden. This is why the system now tests multiple outputs after each change on the same running graph.

| Revision | Original Worlds | Output checks | What to try |
| --- | --- | --- | --- |
| v1 · Shared view | 9/9 | 21/21 | Start here as the reference. |
| v2 · Direct lookup | 9/9 | 17/21 | Look at the two highlighted rows. Try Stage. |
| v3 · Guard both views | 9/9 | 21/21 | Promote it, advance through the writes and roll back. |
| v4 · Assume an index | 9/9 | 21/21 | Introduce an input the recorded examples missed. |

### Repair the leak

1. The example opens on v2. Click **Update in private**. The card is empty. The preview still says Alex. The presence flag still says true.
2. Try **Stage**. Love refuses the candidate. The previous generation stays active.
3. In **Implementation**, change the input of `search.preview` from `facts.owner` to `view.owner`. Watch the XO source and the 21 checks update. To do this by hand instead, edit the same derive statement and choose **Run source**.
4. Click **Keep revision**, then **Stage**, **Review** and **Promote**. Step through **Next input**. An empty batch at the end should require zero additional formula calls. Watch the current owner survive a rollback.

### Make a passing implementation fail after activation

1. Choose **Open example** and select **v4 · Assume an index**. This implementation depends on the index always being populated. The index has a value in all recorded steps.
2. Stage, review and promote. The rehearsal now serves generation 2.
3. In the live input selector choose `facts.owner`. Send a new value, such as Ada. Select `index.owner`, clear the field and choose **Send input**.
4. The replacement would hide Ada while the original still shows her. The first approved graph has already processed the same inputs. Love detects the difference on `search.preview`, restores that graph and serves Ada in generation 3. No divergent output is returned. A pending approval is discarded.

Try **Edit timeline** to add this case permanently. Enter a new frame after Start with a write of an empty string to `index.owner`. Copy the expectations from Start. Choose a unique name and **Open a copy**. The previous live rehearsal is cleared. In this new version of the contract, v4 should now fail before activation. A concrete history with that extra step is supplied as **missing-index.replay.json**.

### Use your own Workbench designs

Import a Workshop or Workbench history to begin with its last saved design. The importer creates complete writes for each original World so that independent scenarios still reset omitted inputs. Open the timeline editor to remove later writes where state should persist. Declare additional output ports and add an expectation for each one in every frame. You can save an implementation revision even if it fails. A changed contract opens in a separate rehearsal.

**Save history** writes a Replay project with the shared contract. **Save commands** writes the release tape for the local station runner. It contains input data. Use synthetic examples when sharing it.

## Limits worth knowing

The comparison protects declared outputs of pure graphs. The original approved implementation remains the authority. It can itself be wrong. A replacement that should intentionally behave differently needs a new contract in a separate environment. Running both implementations costs extra memory and compute. Pinned releases reject a divergent update without changing data. The relay is local, in memory and single-owner. External side effects, crashes, remote authentication and durable delivery remain separate problems.

The editor and evaluator use Love code compiled to WebAssembly. HTML, CSS and JavaScript handle the browser interface, file exchange and local command transport. The text editor accepts a bounded XO subset. Ports use text or strictly checked Boolean representations over string-valued graphs. Up to 16 outputs and 64 named steps are supported within the size limits. A green run is evidence for those examples, with continuous comparison on subsequent writes while a replacement serves.

