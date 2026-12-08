#!/usr/bin/env bash
set -euo pipefail

usage() {
  echo "Usage: $0 <target-folder> <github-repository> [source]" >&2
  echo "Example: $0 apps/iam-ui platform-mesh/iam-ui" >&2
  exit 2
}

fail() {
  echo "error: $1" >&2
  exit 1
}

[[ $# -eq 2 || $# -eq 3 ]] || usage
target="${1%/}"
repository="$2"
source="${3:-https://github.com/${repository}.git}"
branch="main"
name="${target##*/}"

[[ "$target" =~ ^(apps|libs)/[a-z0-9][a-z0-9-]*$ ]] || fail "the target folder must be apps/<name> or libs/<name>, got '$target'"
[[ "$repository" =~ ^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$ ]] || fail "the GitHub repository must be <owner>/<name>, got '$repository'"
git filter-repo --version >/dev/null 2>&1 || fail "git filter-repo is not installed, see https://github.com/newren/git-filter-repo/blob/main/INSTALL.md"
IMPORT_SIGNOFF_NAME="$(git config user.name)" || fail "git config user.name is not set"
IMPORT_SIGNOFF_EMAIL="$(git config user.email)" || fail "git config user.email is not set"
export IMPORT_SIGNOFF_NAME IMPORT_SIGNOFF_EMAIL
[[ -n "$(git config user.signingkey)" ]] || fail "commit signing is not set up: git config user.signingkey is empty, see https://docs.github.com/en/authentication/managing-commit-signature-verification"

root="$(git rev-parse --show-toplevel)"
cd "$root"
[[ -z "$(git status --porcelain)" ]] || fail "the working tree has uncommitted changes"
[[ ! -e "$target" ]] || fail "$target already exists"
[[ -z "$(git for-each-ref "refs/tags/${name}/")" ]] || fail "tags under ${name}/ already exist"

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
clone="$work/repository"

echo "Cloning $source"
git clone --quiet --bare --no-local "$source" "$clone"
git -C "$clone" rev-parse --verify --quiet "refs/heads/${branch}^{commit}" >/dev/null || fail "$source has no branch '$branch'"

git -C "$clone" for-each-ref --format='delete %(refname)' refs/heads |
  { grep -vx "delete refs/heads/${branch}" || true; } |
  git -C "$clone" update-ref --stdin

git -C "$clone" tag --no-merged "$branch" >"$work/unmerged-tags"

version_pattern='^v?([0-9]+\.[0-9]+\.[0-9]+(-rc\.[0-9]+)?)$'
: >"$work/versions"
: >"$work/other-tags"
while read -r tag object commit; do
  if [[ "$tag" =~ $version_pattern ]]; then
    preference=1
    [[ "$tag" == v* ]] && preference=0
    echo "${BASH_REMATCH[1]} $preference $object $tag ${commit:-$object}" >>"$work/versions"
  else
    echo "$tag" >>"$work/other-tags"
  fi
done < <(
  git -C "$clone" for-each-ref --format='%(refname:strip=2) %(objectname) %(*objectname)' refs/tags |
    awk 'FILENAME == ARGV[1] { unmerged[$1]; next } !($1 in unmerged)' "$work/unmerged-tags" -
)

sort -k1,1 -k2,2n "$work/versions" >"$work/sorted-versions"
awk '!seen[$1]++' "$work/sorted-versions" >"$work/chosen"
awk '$1 in kept { if ($5 != kept[$1]) print $4 " (" kept_tag[$1] " points at another commit)"; next } { kept[$1] = $5; kept_tag[$1] = $4 }' \
  "$work/sorted-versions" >"$work/replaced-tags"

git -C "$clone" for-each-ref --format='delete %(refname)' refs/tags | git -C "$clone" update-ref --stdin
awk '{ print "create refs/tags/v" $1 " " $3 }' "$work/chosen" | git -C "$clone" update-ref --stdin

printf 'regex:(?<![\\w/.&-])#([0-9]+)\\b==>%s#\\1\n' "$repository" >"$work/messages"

cat >"$work/signoff.py" <<'EOF'
import os
import re

signoff_name = os.environb[b"IMPORT_SIGNOFF_NAME"]
signoff_email = os.environb[b"IMPORT_SIGNOFF_EMAIL"]
author = commit.author_name + b" <" + commit.author_email + b">"
author_signoff = re.compile(rb"^Signed-off-by:.*<" + re.escape(commit.author_email) + rb">\s*$", re.M | re.I)

if not commit.author_name.endswith(b"[bot]") and not author_signoff.search(commit.message):
    trailers = []
    if commit.author_email.lower() != signoff_email.lower():
        trailers.append(b"Co-authored-by: " + author)
        commit.author_name = commit.committer_name = signoff_name
        commit.author_email = commit.committer_email = signoff_email
    trailers.append(b"Signed-off-by: " + commit.author_name + b" <" + commit.author_email + b">")
    commit.message = commit.message.rstrip(b"\n") + b"\n\n" + b"\n".join(trailers) + b"\n"
EOF

rewritten="$work/rewritten"
git init --quiet --bare --object-format="$(git rev-parse --show-object-format)" "$rewritten"

echo "Rewriting the history into $target"
git filter-repo --quiet \
  --source "$clone" \
  --target "$rewritten" \
  --to-subdirectory-filter "$target" \
  --tag-rename "v:${name}/v" \
  --replace-message "$work/messages" \
  --commit-callback "$(cat "$work/signoff.py")"

cat >"$work/sign.py" <<'EOF'
import os
import subprocess
import sys

repository = sys.argv[1]


def git(*args, stdin=None, env=None):
    return subprocess.run(
        ["git", "-C", repository, *args], input=stdin, env=env, capture_output=True, check=True
    ).stdout


def identity(value):
    person, _, rest = value.rpartition(b"> ")
    name, _, email = person.partition(b" <")
    return name, email, rest


committer_name = os.environb[b"IMPORT_SIGNOFF_NAME"]
committer_email = os.environb[b"IMPORT_SIGNOFF_EMAIL"]
signed = {}
for commit in git("rev-list", "--reverse", "--topo-order", "--all").split():
    header, _, message = git("cat-file", "commit", commit).partition(b"\n\n")
    tree, parents, author, committer = None, [], None, None
    for line in header.split(b"\n"):
        key, _, value = line.partition(b" ")
        if key == b"tree":
            tree = value
        elif key == b"parent":
            parents += [b"-p", signed[value]]
        elif key == b"author":
            author = identity(value)
        elif key == b"committer":
            committer = identity(value)
        else:
            sys.exit(f"error: commit {commit.decode()} has an unexpected header: {key.decode()}")
    env = dict(os.environb)
    env.update({
        b"GIT_AUTHOR_NAME": author[0], b"GIT_AUTHOR_EMAIL": author[1], b"GIT_AUTHOR_DATE": author[2],
        b"GIT_COMMITTER_NAME": committer_name, b"GIT_COMMITTER_EMAIL": committer_email,
        b"GIT_COMMITTER_DATE": committer[2],
    })
    signed[commit] = git("commit-tree", "-S", tree, *parents, stdin=message, env=env).strip()

updates = []
for line in git("for-each-ref", "--format=%(refname) %(objectname) %(objecttype)", "refs/heads", "refs/tags").splitlines():
    ref, target, kind = line.split()
    if kind != b"commit":
        sys.exit(f"error: {ref.decode()} points at a {kind.decode()}, not at a commit")
    updates.append(b"update " + ref + b" " + signed[target] + b" " + target + b"\n")
git("update-ref", "--stdin", stdin=b"".join(updates))
EOF

echo "Signing the rewritten commits"
python3 "$work/sign.py" "$rewritten"

head="$(git -C "$rewritten" rev-parse "refs/heads/${branch}")"
git fetch --quiet --no-tags "$rewritten" "refs/heads/${branch}" "refs/tags/${name}/*:refs/tags/${name}/*"
git merge --quiet --no-ff --no-commit --allow-unrelated-histories \
  -m "chore(${name}): import the history of ${repository}" "$head"

print_list() {
  local title="$1" file="$2"
  [[ -s "$file" ]] || return 0
  echo "$title ($(wc -l <"$file" | tr -d ' ')):"
  sed 's/^/  /' "$file"
}

echo
echo "Imported $(git rev-list --count "$head") commits of ${repository}@${branch} into $target"
echo "Created $(git for-each-ref "refs/tags/${name}/" | wc -l | tr -d ' ') tags ${name}/v<version>"
print_list "Tags left out because another tag of the same version was kept" "$work/replaced-tags"
print_list "Tags left out because they are not on ${branch}" "$work/unmerged-tags"
print_list "Tags left out because they are not version tags" "$work/other-tags"
echo
echo "The merge is staged. Check it, then commit it with: git commit --signoff"
