---
name: lint-markdown
description: Lint every Markdown file of the repository against its markdownlint configuration, or against the reference configuration of this skill when it has none, fix what the linter cannot fix, and run it again until it reports nothing. Use before committing a change that touches a Markdown file.
allowed-tools:
  - Bash("${CLAUDE_SKILL_DIR}/lint.sh")
---

# Lint the Markdown files

Run the script of this skill, exactly as written, alone in its call:

```bash
"${CLAUDE_SKILL_DIR}/lint.sh"
```

It needs `node` and `npm`. On its first run, it installs the linter in the
directory of this skill, from the lockfile of the skill.

It lints, from the root of the repository, every Markdown file that git does
not ignore, except the symbolic links, against the markdownlint configuration
of the repository, or, when it has none, against the configuration of this
skill, [`.markdownlint-cli2.jsonc`](.markdownlint-cli2.jsonc): every rule
with its default settings, except the line length (`MD013`). Never create a
configuration file in the repository.

It rewrites what can be fixed automatically. Whatever it still reports is
fixed by hand, with the editing tool, and the script is run again, until it
reports nothing.

When a markdownlint configuration of the repository loads code (a `.cjs` or
`.mjs` file, or a `customRules`, `markdownItPlugins`, `outputFormatters`,
`modulePaths` or `extends` key) or does not parse, the script lints nothing
and names it. Tell
the user, and do not lint the files another way.
