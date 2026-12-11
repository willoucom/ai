#!/bin/sh
# Install the linter in the directory of this skill, from its lockfile, then
# lint the repository with lint.mjs.
#
# npm runs in the directory of the skill, never in the linted repository, so
# that the .npmrc and the node_modules of the repository cannot replace the
# linter. `npm ci` installs exactly the versions of package-lock.json and
# checks their integrity hashes; install scripts are not run.
set -e

skill="$(cd "$(dirname "$0")" && pwd)"

# Install again only when the lockfile changed since the last install.
if ! cmp -s "$skill/package-lock.json" "$skill/node_modules/.installed-lock.json"; then
  (cd "$skill" && npm ci --ignore-scripts --no-audit --no-fund --loglevel=error)
  cp "$skill/package-lock.json" "$skill/node_modules/.installed-lock.json"
fi

exec node "$skill/lint.mjs"
