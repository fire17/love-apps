#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
: "${LOVE_SOURCE:?Set LOVE_SOURCE to a Love checkout with love/core}"
compiler=${LOVEC:-lovec}
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
mkdir "$stage/src"
cp -R "$LOVE_SOURCE/love/core" "$stage/src/core"
cp -R heart "$stage/src/heart"
echo 'Workspace { members: ["core", "heart"] }' > "$stage/src/workspace.blood"
dest=$PWD/docs/assets/heart.wasm
cd "$stage/src"
export LOVE_NO_MAP=1 BLOOD_DB="$stage/db" BLOOD_CACHE_DIR="$stage/cache"
"$compiler" test heart --offline
"$compiler" build heart --offline --release --target wasm32-unknown --emit cdylib -o "$stage/heart.wasm"
cp "$stage/heart.wasm" "$dest"
