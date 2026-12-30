#!/bin/zsh
cd "$(dirname "$0")" || exit 1
exec ./Start.command --temporary
