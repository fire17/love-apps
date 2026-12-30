# Love Load

Explore a recorded checkout under load and follow a cart through restart and recovery.

[Open the demo](https://akeyo.io/love-apps/play/love-load/) · [Love Apps](https://github.com/fire17/love-apps) · [Love language and SDK](https://github.com/fire17/Love/tree/love/love)

## Try it

Read the mailbox trace. Describe what happens when two tabs disagree about a cart and a worker restarts.

The dashboard shows a recorded experiment. Native reruns require the Checkout project and a local build.

For offline use, open [docs/index.html](docs/index.html) in a current browser. The HTML includes the web runtime.

Build `pressure.main` from [src](src) and place the binary at the repository root as `pressure`. Build the native worker in [Love Checkout](https://github.com/fire17/love-apps/tree/main/projects/love-checkout) separately. The scripts expect it next door in a folder named Love Checkout. Local traces and saved carts are excluded.


## For agents

Start with the example above. Read the relevant source and tests before changing anything. Use a scratch directory for generated outputs and report the revision, platform and observed result. Ask before accessing personal data, using paid services or enabling persistent integrations.
