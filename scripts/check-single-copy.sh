#!/usr/bin/env bash
set -euo pipefail

if [[ $# -eq 0 ]]; then
  echo "usage: $0 <package>..." >&2
  exit 2
fi

root="$(git rev-parse --show-toplevel)"
lockfile="$root/pnpm-lock.yaml"
status=0

for package in "$@"; do
  copies="$(
    awk -v package="$package" '
      /^snapshots:/ { in_snapshots = 1; next }
      /^[^ ]/ { in_snapshots = 0 }
      in_snapshots && /^  [^ ]/ {
        key = $0
        sub(/^  /, "", key)
        sub(/:$/, "", key)
        gsub(/\047/, "", key)
        if (index(key, package "@") == 1) print key
      }
    ' "$lockfile"
  )"
  count="$(grep -c . <<<"$copies" || true)"
  if [[ "$count" -gt 1 ]]; then
    echo "::error file=pnpm-lock.yaml::${package} resolves to ${count} copies; it must resolve to one, so that its Angular services are shared:" >&2
    sed 's/^/  /' <<<"$copies" >&2
    status=1
  fi
done

exit "$status"
