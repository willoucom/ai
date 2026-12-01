---
name: lint-markdown
description: Lint every Markdown file of the repository against its markdownlint configuration, or against the reference configuration of this skill when it has none, fix what the linter cannot fix, and run it again until it reports nothing. Use before committing a change that touches a Markdown file.
allowed-tools:
  - Bash(npx --yes markdownlint-cli2 --fix "**/*.md" "#**/.git" "#**/node_modules" "#**/vendor" "#**/.venv" "#.claude/worktrees")
  - Bash(npx --yes markdownlint-cli2 --fix --config * "**/*.md" "#**/.git" "#**/node_modules" "#**/vendor" "#**/.venv" "#.claude/worktrees")
---

# Lint the Markdown files

## Choose the configuration

Look, at the root of the repository, for a markdownlint configuration:

- `.markdownlint-cli2.jsonc`, `.markdownlint-cli2.yaml`,
  `.markdownlint-cli2.cjs` or `.markdownlint-cli2.mjs`;
- `.markdownlint.jsonc`, `.markdownlint.json`, `.markdownlint.yaml`,
  `.markdownlint.yml`, `.markdownlint.cjs` or `.markdownlint.mjs`;
- a `markdownlint-cli2` key in `package.json`.

If the repository has one, the linter reads it by itself: run the command of
the repository. Otherwise, run the command of the reference, which gives the
linter the configuration of this skill,
[`.markdownlint-cli2.jsonc`](.markdownlint-cli2.jsonc): every rule with its
default settings, except the line length (`MD013`). Never create a
configuration file in the repository.

## Run the linter

Run the chosen command from the root of the repository, exactly as written,
alone in its call.

With the configuration of the repository:

```bash
npx --yes markdownlint-cli2 --fix "**/*.md" "#**/.git" "#**/node_modules" "#**/vendor" "#**/.venv" "#.claude/worktrees"
```

With the reference configuration:

```bash
npx --yes markdownlint-cli2 --fix --config "${CLAUDE_SKILL_DIR}/.markdownlint-cli2.jsonc" "**/*.md" "#**/.git" "#**/node_modules" "#**/vendor" "#**/.venv" "#.claude/worktrees"
```

The globs take every Markdown file of the tree, tracked or not, except the
`.git` directories, the dependencies under `node_modules`, `vendor` and
`.venv`, and the worktrees under
`.claude/worktrees`: each holds a whole checkout of its own, whose work in
progress `--fix` would otherwise rewrite. They stay on the command line, so
that they also apply to a repository that has its own configuration; the
reference configuration repeats them in its `ignores`, in case it is used
without them. A single command, rather than `git ls-files` piped into
`xargs`, is what the `allowed-tools` rules above can approve.

`--fix` rewrites what can be fixed automatically. Whatever the command still
reports is fixed by hand, with the editing tool, and the same command is run
again, until it reports nothing.
