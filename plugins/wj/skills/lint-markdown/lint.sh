#!/bin/sh
# Lint every Markdown file of the repository from its root, fix what can be
# fixed automatically, and report the rest.
#
# The version of the linter is pinned: `npx --yes` downloads and runs the
# package without asking, so the code it runs changes only with a reviewed
# change of this file.
set -e

version=0.24.2
reference="$(dirname "$0")/.markdownlint-cli2.jsonc"

cd "$(git rev-parse --show-toplevel)"

# Every Markdown file of the tree, tracked or not, except the `.git`
# directories, the dependencies, and the worktrees under `.claude/worktrees`:
# each holds a whole checkout of its own, whose work in progress `--fix` would
# otherwise rewrite. They stay on the command line, so that they also apply to
# a repository that has its own configuration.
set -- --fix "**/*.md" "#**/.git" "#**/node_modules" "#**/vendor" "#**/.venv" "#.claude/worktrees"

# The linter reads the configuration of the repository by itself.
for file in \
  .markdownlint-cli2.jsonc .markdownlint-cli2.yaml .markdownlint-cli2.cjs .markdownlint-cli2.mjs \
  .markdownlint.jsonc .markdownlint.json .markdownlint.yaml .markdownlint.yml .markdownlint.cjs .markdownlint.mjs
do
  if [ -f "$file" ]; then
    exec npx --yes "markdownlint-cli2@$version" "$@"
  fi
done
# A `markdownlint-cli2` key of `package.json` holds a configuration when its
# value is an object; a dependency of the same name has a string.
if [ -f package.json ] && grep -Eq '"markdownlint-cli2"[[:space:]]*:[[:space:]]*\{' package.json; then
  exec npx --yes "markdownlint-cli2@$version" "$@"
fi

exec npx --yes "markdownlint-cli2@$version" --config "$reference" "$@"
