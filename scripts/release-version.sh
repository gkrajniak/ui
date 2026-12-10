#!/usr/bin/env bash
set -euo pipefail

fail() {
  echo "::error::$1" >&2
  exit 1
}

semver_gt() {
  local a="$1" b="$2"
  local a_core="${a%%-*}" b_core="${b%%-*}"
  local a_rc="" b_rc=""
  [[ "$a" == *-rc.* ]] && a_rc="${a##*-rc.}"
  [[ "$b" == *-rc.* ]] && b_rc="${b##*-rc.}"
  local -a av bv
  IFS=. read -r -a av <<<"$a_core"
  IFS=. read -r -a bv <<<"$b_core"
  for i in 0 1 2; do
    ((av[i] > bv[i])) && return 0
    ((av[i] < bv[i])) && return 1
  done
  [[ -z "$a_rc" && -n "$b_rc" ]] && return 0
  [[ -n "$a_rc" && -z "$b_rc" ]] && return 1
  [[ -z "$a_rc" && -z "$b_rc" ]] && return 1
  ((a_rc > b_rc))
}

highest_version() {
  local highest="" v
  while read -r v; do
    [[ -z "$v" ]] && continue
    if [[ -z "$highest" ]] || semver_gt "$v" "$highest"; then
      highest="$v"
    fi
  done
  echo "$highest"
}

lower_versions() {
  local v
  while read -r v; do
    [[ -n "$v" ]] && semver_gt "$version" "$v" && echo "$v"
  done
  true
}

only_finals() {
  grep -v -- '-rc\.' || true
}

only_line() {
  grep -E "^${major}\.${minor}\." || true
}

release_versions() {
  git tag --merged "$1" --list "${package}/v*" |
    sed -n "s#^${package}/v##p" |
    { grep -Ex "$version_pattern" || true; } |
    { grep -Fvx "$version" || true; }
}

version_pattern='(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(-rc\.([1-9][0-9]*))?'
tag_pattern="^([a-z0-9][a-z0-9-]*)/v(${version_pattern})$"

manual="false"
if [[ -n "${VERSION:-}" || -n "${BUMP:-}" ]]; then
  manual="true"
fi

if [[ "$manual" == "true" ]]; then
  [[ "$REF_TYPE" == "branch" ]] || fail "A manual release must be started from a branch, got a ${REF_TYPE}."
  [[ -n "${PACKAGE:-}" ]] || fail "Choose the package to release."
  if [[ -n "${VERSION:-}" ]]; then
    tag="${PACKAGE}/v${VERSION#v}"
    version_source="given version"
  else
    newest="$(git tag --merged HEAD --list "${PACKAGE}/v*" |
      sed -n "s#^${PACKAGE}/v##p" |
      { grep -Ex "$version_pattern" || true; } |
      only_finals | highest_version)"
    [[ -n "$newest" ]] || fail "${PACKAGE} has no release on this branch yet, so there is no version to increase. Give the version instead."
    IFS=. read -r newest_major newest_minor newest_patch <<<"$newest"
    case "$BUMP" in
      patch) next="${newest_major}.${newest_minor}.$((newest_patch + 1))" ;;
      minor) next="${newest_major}.$((newest_minor + 1)).0" ;;
      major) next="$((newest_major + 1)).0.0" ;;
      *) fail "Unknown bump '${BUMP}'. Use patch, minor or major." ;;
    esac
    version_source="${BUMP} over ${newest}"
    if [[ "${PRERELEASE:-false}" == "true" ]]; then
      last_rc="$(git tag --list "${PACKAGE}/v${next}-rc.*" |
        sed -n "s#^${PACKAGE}/v${next//./\\.}-rc\\.##p" |
        { grep -Ex '[1-9][0-9]*' || true; } |
        sort -n | tail -n 1)"
      next="${next}-rc.$((${last_rc:-0} + 1))"
      version_source="${version_source}, release candidate"
    fi
    tag="${PACKAGE}/v${next}"
  fi
else
  [[ "$REF_TYPE" == "tag" ]] || fail "This workflow must be triggered by a tag push, got a ${REF_TYPE} push."
  tag="$REF_NAME"
  version_source="tag push"
fi
[[ "$tag" =~ $tag_pattern ]] || fail "Tag '${tag}' is not a release tag. Use <package>/vX.Y.Z or <package>/vX.Y.Z-rc.N."

package="${BASH_REMATCH[1]}"
version="${BASH_REMATCH[2]}"
major="${BASH_REMATCH[3]}"
minor="${BASH_REMATCH[4]}"
rc="${BASH_REMATCH[7]}"
line="${major}.${minor}"

if [[ "$manual" == "true" ]]; then
  if git rev-parse -q --verify "refs/tags/${tag}" >/dev/null; then
    fail "Tag ${tag} already exists."
  fi
  sha="$(git rev-parse HEAD)"
else
  sha="$(git rev-list -n 1 "$tag")"
fi

path=""
kind=""
for folder in libs apps; do
  if git cat-file -e "${sha}:${folder}/${package}/package.json" 2>/dev/null; then
    path="${folder}/${package}"
    kind="npm"
    break
  fi
  if git cat-file -e "${sha}:${folder}/${package}/Dockerfile" 2>/dev/null; then
    path="${folder}/${package}"
    kind="image"
    break
  fi
done
[[ -n "$path" ]] || fail "There is no package or image ${package} in libs/ or apps/ at ${sha}."

npm_name=""
image=""
image_tag=""
if [[ "$kind" == "npm" ]]; then
  manifest="$(git show "${sha}:${path}/package.json")"
  [[ "$(jq -r '.private // false' <<<"$manifest")" != "true" ]] || fail "${package} is private, so there is nothing to publish to npm."
  npm_name="$(jq -r '.name // empty' <<<"$manifest")"
  [[ -n "$npm_name" ]] || fail "${path}/package.json has no name."
  artifact="$npm_name"
else
  image="ghcr.io/platform-mesh/${package}"
  image_tag="v${version}"
  artifact="$image"
fi

branch=""
reasons=()

if git merge-base --is-ancestor "$sha" origin/main; then
  highest="$(release_versions origin/main | highest_version)"
  if [[ -z "$highest" ]] || semver_gt "$version" "$highest"; then
    branch="main"
  else
    reasons+=("on main the version must be higher than ${highest}")
  fi
fi

if [[ -z "$branch" ]]; then
  release_branch_pattern="^release-${package}-(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(\.(0|[1-9][0-9]*))?$"
  while read -r remote_branch; do
    [[ -z "$remote_branch" ]] && continue
    name="${remote_branch#origin/}"
    [[ "$name" =~ $release_branch_pattern ]] || continue
    git merge-base --is-ancestor "$sha" "$remote_branch" || continue
    branch_line="${BASH_REMATCH[1]}.${BASH_REMATCH[2]}"
    if [[ "$branch_line" != "$line" ]]; then
      reasons+=("branch ${name} only allows ${branch_line}.x versions")
      continue
    fi
    highest="$(release_versions "$remote_branch" | only_line | highest_version)"
    if [[ -n "$highest" ]] && ! semver_gt "$version" "$highest"; then
      reasons+=("on ${name} the version must be higher than ${highest}")
      continue
    fi
    branch="$name"
    break
  done < <(git for-each-ref --format='%(refname:short)' "refs/remotes/origin/release-${package}-*")
fi

if [[ -z "$branch" ]]; then
  if ((${#reasons[@]} == 0)); then
    reasons+=("commit ${sha} is not on main or on a release-${package}-<major>.<minor> branch")
  fi
  printf -v details '; %s' "${reasons[@]}"
  fail "Tag ${tag} cannot be released: ${details:2}."
fi

if [[ -n "$rc" ]]; then
  prerelease="true"
  if [[ "$branch" == "main" ]]; then
    dist_tag="next"
  else
    dist_tag="release-${line}-next"
  fi
  previous_version="$(release_versions "$sha" | lower_versions | highest_version)"
else
  prerelease="false"
  if [[ "$branch" == "main" ]]; then
    dist_tag="latest"
  else
    dist_tag="release-${line}"
  fi
  previous_version="$(release_versions "$sha" | only_finals | lower_versions | highest_version)"
fi
previous_tag="${previous_version:+${package}/v${previous_version}}"

if [[ "$branch" == "main" && "$prerelease" == "false" ]]; then
  latest="true"
else
  latest="false"
fi

{
  echo "package=${package}"
  echo "path=${path}"
  echo "kind=${kind}"
  echo "npmName=${npm_name}"
  echo "image=${image}"
  echo "imageTag=${image_tag}"
  echo "version=${version}"
  echo "tag=${tag}"
  echo "prerelease=${prerelease}"
  echo "latest=${latest}"
  echo "distTag=${dist_tag}"
  echo "branch=${branch}"
  echo "previousTag=${previous_tag}"
  echo "sha=${sha}"
} >>"${GITHUB_OUTPUT:-/dev/stdout}"

if [[ -n "${GITHUB_STEP_SUMMARY:-}" ]]; then
  {
    echo "### Release ${artifact} ${version}"
    echo ""
    echo "| | |"
    echo "|---|---|"
    echo "| Tag | \`${tag}\` |"
    echo "| Version from | ${version_source} |"
    echo "| Branch | \`${branch}\` |"
    if [[ "$kind" == "npm" ]]; then
      echo "| npm dist-tag | \`${dist_tag}\` |"
    else
      echo "| Image | \`${image}:${image_tag}\` |"
    fi
    echo "| Pre-release | ${prerelease} |"
    echo "| Previous tag | \`${previous_tag:-none}\` |"
  } >>"$GITHUB_STEP_SUMMARY"
fi
