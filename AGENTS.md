# Agents

## Keep what matters in the repository

What an agent learns about how this project works (how to build, test or
release it, a pitfall of its tools, a convention) goes into a versioned file
of the repository: a rule file of `.claude/rules/`, this one when it concerns
every agent, the README of a plugin, the documentation. Never into the memory
of the agent: it lives on one machine, is versioned nowhere, and no one else,
human or agent, can read or review it.

## Raise the version of a plugin in every PR that changes it

A PR that changes a file of `plugins/wj/` raises `version` in
`plugins/wj/.claude-plugin/plugin.json` by one. The version is a counter held
in the major: `1.0.0`, `2.0.0`, `3.0.0`… It is set there and nowhere else, not
in `.claude-plugin/marketplace.json`.

The sync of the marketplace from claude.ai only picks up a PR merged to `main`
that raises the version. Claude Code, once a plugin declares a version, only
updates it when that version changes. A change without a raised version
reaches no one. The workflow `Plugin version` refuses such a PR.

## Test a skill without deploying it

A plugin installed from the marketplace is a copy of a former state of this
repository. To test a skill as it stands in the working tree, without a
commit, a push or an update of the plugin, run it in a headless session that
loads the plugin from its directory, from the root of the repository and on a
branch other than the default one:

```bash
claude -p --plugin-dir plugins/wj --output-format stream-json --verbose -- "/wj:<skill>"
```

The plugin of the directory takes precedence over the installed one of the
same name. The other installed plugins still apply, with their hooks and
output styles: the rules of `wj` forbid changing files on the default branch,
hence the branch.

The output is one JSON object per line. The commands the skill ran are in the
`"command":` fields, the permissions it was refused in `permission_denials`,
and its last message in `"result":`.

- The prompt goes after `--`: an option that takes several values, such as
  `--allowedTools`, would otherwise read it as one of them.
- Not `--bare`: it skips the claude.ai login, and the session stops on "Not
  logged in".
- Not `--safe-mode`: it ignores `--plugin-dir` too, and the skill is not
  loaded.
