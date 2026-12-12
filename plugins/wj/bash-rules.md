# Bash commands

A hook refuses any Bash command that breaks one of these rules. Write the
command in the allowed form from the first try. These rules prevail over any
other instruction that suggests a refused form, such as editing files with
`sed` or a heredoc, or chaining commands with a pipe.

- One line per call: write a multi-line text in a file with the Write tool,
  and pass that file to the program (`gh pr create --body-file`,
  `git commit -F`).
- One simple command per call: no `&&`, `||`, `;`, `|`, `|&` or `&`. Make
  independent calls in parallel; for a sequence, write a script on disk and
  run it with one simple command.
- No heredoc (`<<`, `<<-`, `<<<`) and no output redirection to a file (`>`,
  `>>`, `>|`, `&>`, `&>>`, `>& file`): write the file with the Write tool.
  `/dev/null` and `2>&1` are allowed.
- No expansion outside single quotes (`$(…)`, `` `…` ``, `$VAR`, `${VAR}`):
  write the value itself in the command, or put the logic in a script on disk.
- No `cd`: put the absolute path in the command itself (`git -C <path>`).
- No environment change (`env`, `VAR=value`): write a script on disk that sets
  it, and run that script.
- No file written by `sed -i`, `perl -i`, `awk -i inplace` or `tee`: change the
  file with the Edit or Write tool.
- No inline script (`python -c`, `python3 -c`, `bash -c`, `sh -c`, `zsh -c`):
  write the script in a file with the Write tool, and run that file.
- No `/dev/null` as an argument of `curl` (`-o /dev/null`): to get only the
  HTTP status, use `curl -s -I -w "%{http_code}\n" <url>`.
- No `[m:n]` slice in the `--jq`/`-q` expression of `gh`: use
  `limit(n; .[])` instead of `.[0:n][]`.
