#!/bin/sh
# Entry point of the hook: add the rules with python3, or, when python3 is
# missing, add nothing.
if command -v python3 >/dev/null 2>&1; then
  exec python3 "${0%/*}/subagent-context.py"
fi
