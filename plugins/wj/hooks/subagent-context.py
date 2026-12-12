#!/usr/bin/env python3
"""SubagentStart hook: add the code-style rules and the Bash rules to the context of the subagent.

The plain stdout of a SubagentStart hook is not added to the context, unlike
the one of SessionStart: the rules go in the `additionalContext` field.
"""
import json
import os

PLUGIN_ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), os.pardir)
FILES = ["code-style.md", "bash-rules.md"]

texts = []
for name in FILES:
    with open(os.path.join(PLUGIN_ROOT, name), encoding="utf-8") as file:
        texts.append(file.read())

print(json.dumps({"hookSpecificOutput": {"hookEventName": "SubagentStart", "additionalContext": "\n".join(texts)}}))
