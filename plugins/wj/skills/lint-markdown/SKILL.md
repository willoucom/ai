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

It lints every Markdown file of the repository, from its root, against the
markdownlint configuration of the repository, or, when it has none, against
the configuration of this skill,
[`.markdownlint-cli2.jsonc`](.markdownlint-cli2.jsonc): every rule with its
default settings, except the line length (`MD013`). Never create a
configuration file in the repository.

The script rewrites what can be fixed automatically. Whatever it still reports
is fixed by hand, with the editing tool, and the script is run again, until it
reports nothing.
