# wj

## The output style

The output style
[`output-styles/wj-behavior.md`](output-styles/wj-behavior.md)
sets a lean working discipline: agree on the goal of an issue or a ticket
before any work, build only what is asked, propose one path at a time, ask a
question when the request is ambiguous, in a form that can be answered without
rereading earlier messages, and, for code, choose the simplest solution and
deliver small increments.
Its rules are grouped by activity: general rules, solution research,
specifications, code, documentation, and git and PR/MR.
It also sets rules on numbering every question asked to the user `Q1`, `Q2`…
from `Q1` in each response, AskUserQuestion included, and reading a bare
number in an answer as an item of the subject, on acting only on instruction
and, once an action is asked for, asking only about what verified facts and
the project's conventions leave open,
submitting to the user the trade-offs between two defensible principles,
meeting the constraints of a project instead of moving them, planning tests
so that each one supports a decision, stopping on an irreversible risk,
sourcing every claim, checking that its evidence holds and testing a cause
before concluding, using a command-line option only once read in the tool's
help or documentation, reading versions at their source, keeping measured
values out of durable deliverables, writing the documentation, writing what
is learned about a project in
`.claude/rules/` of its repository instead of the auto memory, never
modifying a file on the default branch (`main` or `master`) without creating
a branch first, keeping the commit history of a branch free of fixes to its
own commits, following Conventional Commits 1.0.0 in commit messages,
rebasing a branch on the default branch of `origin` before pushing a PR/MR,
switching to the branch of a PR/MR before reviewing or resuming it, applying
the exact suggestion of a reviewer unless it breaks a rule and showing any
departure from it, and
deleting the local branch of a PR/MR the user says was merged.

It is applied whenever the plugin is enabled (`force-for-plugin: true`), in
place of the style chosen with `/output-style`. It keeps the software
engineering instructions of Claude Code (`keep-coding-instructions: true`).
It applies to the main conversation and to forks, not to the other
subagents.

Claude Code treats every file of `.claude/` as sensitive: writing a rule file
of `.claude/rules/` asks for the approval of the user each time, whatever the
permission rules or the permission mode, and is refused in a headless session
(`claude -p`).

## The Bash hook

A `PreToolUse` hook on the Bash tool,
[`hooks/check-bash.py`](hooks/check-bash.py), refuses a command that:

- spans several lines, even inside quotes: a multi-line text, such as the
  body of a PR or of a commit, goes in a file written with the Write tool, and
  the file is passed to the program (`gh pr create --body-file`,
  `git commit -F`);
- chains several commands: `&&`, `||`, `;`, `|`, `|&`, `&`;
- holds a heredoc: `<<`, `<<-`, `<<<`;
- expands something outside single quotes: `$(…)`, `` `…` ``, `$VAR`,
  `${VAR}`;
- redirects an output to a file: `>`, `>>`, `>|`, `&>`, `&>>`, `>& file`
  (`/dev/null` and `2>&1` are allowed);
- runs `cd`;
- changes the environment of a command: `env`, `VAR=value`;
- writes a file with `sed -i`, `perl -i`, `awk -i inplace` or `tee`;
- runs an inline script with `python -c`, `python3 -c`, `bash -c`, `sh -c` or
  `zsh -c`: the script goes in a file written with the Write tool, and that
  file is run;
- passes `/dev/null` as an argument of `curl` (`-o /dev/null`): while
  `permissions.blockReadsOutsideWorkingDirectories` is on, Claude Code asks
  for a confirmation on this path outside the working directories, even in
  auto mode; `curl -s -I -w "%{http_code}\n" <url>` gets the HTTP status
  alone;
- slices an array with `[m:n]` in the `--jq`/`-q` expression of `gh`: Claude
  Code asks for a confirmation on it, even in auto mode; `limit(n; .[])`
  replaces `.[0:n][]`.

The command is parsed like the shell does: an operator inside quotes, in a
commit message for example, is not refused. A newline is refused everywhere,
because Claude Code asks for a confirmation on a multi-line command even when
its permission rules allow it. Leading `rtk` and `sudo` are
skipped to find the program.

A refused command is cancelled, and Claude receives the reasons and how to
rewrite it.

So that Claude writes the allowed form from the first try, the rules of
[`bash-rules.md`](bash-rules.md) are added to its context: by a
`SessionStart` hook in the main conversation, and by the `SubagentStart` hook
of the [code-style rules](#the-code-style-rules) in every subagent. A change to the rules of `hooks/check-bash.py` changes
`bash-rules.md` in the same commit.

## The commit hook

A second `PreToolUse` hook on the Bash tool,
[`hooks/check-commit.py`](hooks/check-commit.py),
reads the message of a `git commit` (from `-m`/`--message`, from the file of
`-F`/`--file`, and from `--trailer`) and refuses the commit when the message:

- has a subject that does not follow Conventional Commits 1.0.0,
  `<type>[(scope)][!]: <description>`; any type is accepted, as the
  specification allows;
- credits an AI tool as an author: a `Co-Authored-By` line, a
  `Generated with` marker, 🤖, or a trailer that names Claude or Anthropic;
  naming Claude Code as the subject of the change is allowed;
- holds an external reference: `#123`, `!123` or a URL.

Any other command, including `git push`, goes through. A refused commit is
cancelled, and Claude receives the reasons and rewrites the message. The text
of a message read from a file is never quoted in the reasons: the hook runs
before Claude Code checks the permissions of the command, and would otherwise
hand to Claude parts of any file named after `-F`. The PR/MR texts are not
checked: the output style covers them.

## Without python3

Both hooks run with `python3`. When `python3` is not installed, their entry
points [`hooks/check-bash.sh`](hooks/check-bash.sh) and
[`hooks/check-commit.sh`](hooks/check-commit.sh) let every command through,
and warn both the user and Claude that the commands and the commit messages
are not checked. The `SubagentStart` hook needs `python3` too: without it,
its entry point [`hooks/subagent-context.sh`](hooks/subagent-context.sh)
adds no rule to the subagents.

## The code-style rules

A `SessionStart` hook adds the code-style rules of
[`code-style.md`](code-style.md) to the context of Claude, at the start of a
session and after a resume, a `/clear` or a compaction. Claude applies them to
the code it writes and to the code it reviews.

A `SubagentStart` hook,
[`hooks/subagent-context.py`](hooks/subagent-context.py), adds these rules
and the Bash rules of [`bash-rules.md`](bash-rules.md) to the context of
every subagent when it starts.

## The postmortem skill

The skill [`postmortem`](skills/postmortem/SKILL.md) reviews a session with
the user: Claude's analysis first, sourced from the session transcript, then
the user's, then one rule proposed per cause kept, approved one by one, and
written in the output style, in `.claude/rules/` of the project or in
`~/.claude/CLAUDE.md`, depending on what the rule covers.

## Turn it off

To turn off the output style, the hooks and the skills, disable the plugin:
`claude plugin disable wj@wj-plugins`.
