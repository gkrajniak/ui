#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 4 ]]; then
  echo "Usage: $0 <tag> <previous-tag or empty> <package-path> <output-file>" >&2
  exit 2
fi
tag="$1"
previous_tag="$2"
package_path="$3"
output="$4"
git_cliff_version="${GIT_CLIFF_VERSION:?GIT_CLIFF_VERSION is required}"
config="$(git rev-parse --show-toplevel)/.github/cliff.toml"

workspace_dependencies() {
  git ls-tree -r --name-only "$tag" -- "$package_path" |
    grep -E '(^|/)package\.json$' |
    while read -r manifest; do
      git show "${tag}:${manifest}" |
        jq -r '[.dependencies, .devDependencies] | map(. // {}) | add | to_entries[] | select(.value | startswith("workspace:")) | .key'
    done |
    sort -u
}

library_paths() {
  local names library name
  names="$(workspace_dependencies)"
  [[ -n "$names" ]] || return 0
  while read -r library; do
    git cat-file -e "${tag}:${library}/package.json" 2>/dev/null || continue
    name="$(git show "${tag}:${library}/package.json" | jq -r '.name // empty')"
    if grep -Fxq -- "$name" <<<"$names"; then
      echo "$library"
    fi
  done < <(git ls-tree -d --name-only "$tag" libs/)
}

# Remove this SHA-1 copy once git-cliff supports SHA-256 repositories:
# https://github.com/orhun/git-cliff/issues/1025
notes_repo="$(mktemp -d "${RUNNER_TEMP:-${TMPDIR:-/tmp}}/release-notes-git.XXXXXX")"
section="$(mktemp "${RUNNER_TEMP:-${TMPDIR:-/tmp}}/release-notes-section.XXXXXX")"
trap 'rm -rf -- "$notes_repo" "$section"' EXIT
git init --quiet --bare --initial-branch=release-notes --object-format=sha1 --template= "$notes_repo"
# Signatures are stripped only in the temporary copy because its hashes change.
git fast-export --signed-tags=strip --signed-commits=strip --use-done-feature --all |
  git -C "$notes_repo" fast-import --quiet
git -C "$notes_repo" update-ref refs/heads/release-notes "${tag}^{commit}"

tag_pattern="${tag//./\\.}"
range=(--latest)
if [[ -n "$previous_tag" ]]; then
  tag_pattern="${tag_pattern}|${previous_tag//./\\.}"
  range=("${previous_tag}..${tag}")
fi

: >"$output"
for path in "$package_path" $(library_paths); do
  npx --yes "git-cliff@${git_cliff_version}" --repository "$notes_repo" --config "$config" \
    --tag-pattern "^(${tag_pattern})\$" --include-path "${path}/**" \
    "${range[@]}" --tag "$tag" --strip all --output "$section"
  if grep -q '[^[:space:]]' "$section"; then
    {
      [[ -s "$output" ]] && echo
      echo "## ${path}"
      echo
      sed -e '/[^[:space:]]/,$!d' "$section"
    } >>"$output"
  fi
done

if [[ ! -s "$output" ]]; then
  echo "No changes in \`${package_path}\` or the workspace libraries it uses." >"$output"
fi
