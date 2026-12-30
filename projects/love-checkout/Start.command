#!/bin/zsh
cd "$(dirname "$0")" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if [[ "$(uname -ms)" != "Darwin arm64" ]] || ! command -v node >/dev/null; then
  echo 'The native process requires Apple silicon and Node.js. Opening offline replay.'
  exec /usr/bin/open ./index.html
fi
echo 'Love Checkout · Keep this terminal open. Press Control-C to stop.'
if [[ "$1" == "--temporary" ]]; then
  echo 'Temporary cart. Closing the server clears this separate session.'
  exec node host.cjs --open
fi
if ! node -e "require('node:sqlite')" >/dev/null 2>&1; then
  echo 'Saved carts need Node.js with node:sqlite. Use Temporary.command for an unsaved cart.'
  exit 1
fi
umask 077
echo 'This cart and reviewer labels are saved in .checkout-data beside this launcher.'
exec node host.cjs --open --state-dir "$PWD/.checkout-data"
