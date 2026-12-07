#!/usr/bin/env bash
set -euo pipefail

base="${1:-}"
root="$(git rev-parse --show-toplevel)"
cd "$root"

if [[ -z "$base" || "$base" =~ ^0+$ ]] || ! git cat-file -e "${base}^{commit}" 2>/dev/null; then
  packages="$(pnpm list --recursive --depth -1 --json)"
elif git diff --name-only "$base" HEAD | grep -vE '^(apps|libs)/|\.md$' | grep -q .; then
  packages="$(pnpm list --recursive --depth -1 --json)"
else
  packages="$(pnpm list --recursive --depth -1 --json --filter "...[${base}]")"
fi

jq --compact-output --arg root "$root" \
  '[.[] | select(.path != $root) | {name, path: (.path | ltrimstr($root + "/"))}] | sort_by(.path)' \
  <<<"$packages"
