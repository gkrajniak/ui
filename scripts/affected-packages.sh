#!/usr/bin/env bash
set -euo pipefail

base="${1:-}"
root="$(git rev-parse --show-toplevel)"
cd "$root"

lockfile_sections() {
  awk '
    /^$/ { next }
    /^---$/ { doc++; next }
    /^[^ #][^:]*:/ { key = $0; sub(/:.*/, "", key); importer = ""; next }
    doc == 2 && key == "importers" && /^  [^ ][^:]*:$/ { importer = $0; gsub(/^  |:$/, "", importer); next }
    { print doc ":" key (importer == "" ? "" : ":" importer) "\t" $0 }
  '
}

changed_importers() {
  { diff <(git show "${base}:pnpm-lock.yaml" | lockfile_sections) <(lockfile_sections <pnpm-lock.yaml) || true; } |
    awk -F '\t' '/^[<>] / { print substr($1, 3) }' | sort -u
}

list_all() {
  pnpm list --recursive --depth -1 --json
}

if [[ -z "$base" || "$base" =~ ^0+$ ]] || ! git cat-file -e "${base}^{commit}" 2>/dev/null; then
  packages="$(list_all)"
else
  outside="$(git diff --name-only "$base" HEAD | grep -vE '^(apps|libs)/|\.md$' || true)"
  filters=(--filter "...[${base}]")
  if [[ "$outside" == "pnpm-lock.yaml" ]]; then
    while IFS= read -r section; do
      if [[ "$section" =~ ^2:importers:(apps|libs)/ ]]; then
        filters+=(--filter "...{./${section#2:importers:}}")
      else
        outside="$section"
        break
      fi
    done < <(changed_importers)
    [[ "$outside" == "pnpm-lock.yaml" ]] && outside=""
  fi

  if [[ -n "$outside" ]]; then
    packages="$(list_all)"
  else
    packages="$(pnpm list --recursive --depth -1 --json "${filters[@]}")"
  fi
fi

jq --compact-output --arg root "$root" \
  '[.[] | select(.path != $root) | {name, path: (.path | ltrimstr($root + "/"))}] | sort_by(.path)' \
  <<<"$packages"
