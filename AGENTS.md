# Agents

## Keep what matters in the repository

What an agent learns about how this project works (how to build, test or
release it, a pitfall of its tools, a convention) goes into a versioned file
of the repository: a rule file of `.claude/rules/`, this one when it concerns
every agent, the README of a plugin, the documentation. Never into the memory
of the agent: it lives on one machine, is versioned nowhere, and no one else,
human or agent, can read or review it.

## Declare no version for a plugin

Neither `plugins/wj/.claude-plugin/plugin.json` nor the `wj` entry of
`.claude-plugin/marketplace.json` has a `version` field. Without one, Claude
Code takes the version of the plugin from the commit of the marketplace, so
every commit merged to `main` reaches the users whose marketplace `wj-plugins`
has auto-update on. With one, users stay on their copy until the string
changes, whatever the commits
([host-marketplace, "Release a new version"](https://code.claude.com/docs/en/plugins/host-marketplace)).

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

## Scan a skill before opening a pull request

The workflow `.github/workflows/skillspector.yml` scans every skill a pull
request touches with SkillSpector, and fails when the risk score of a skill is
above 50. Before opening a pull request that changes a skill or its baseline,
run the same scan on each changed skill, from the root of the repository, so
that a finding does not wait for the CI:

```bash
uv tool run --python 3.13 --from git+https://github.com/NVIDIA/skillspector.git@<sha> \
  skillspector scan plugins/<plugin>/skills/<skill> --no-llm \
  --baseline .github/skillspector/<skill>.yaml --show-suppressed
```

- `<sha>` is the commit the workflow installs, so that the local scan gives
  the results of the CI.
- Leave out `--baseline` and `--show-suppressed` when the skill has no
  baseline in `.github/skillspector/`.
- Python 3.13: the README of SkillSpector asks for 3.12 or 3.13, which have
  prebuilt wheels of `yara-python`. With 3.14, pip builds `yara-python` from
  source, and the build fails.
