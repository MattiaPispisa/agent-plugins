# agentic-workflow

Plan → execute → verify for coding agents. See the [CHANGELOG](CHANGELOG.md).

## How to work

```
/agentic-workflow:blueprint <context + goal>
        │
        ▼
plan in .claude/plans/<slug>.md
        │
        ▼  (suggested, optional)
/agentic-workflow:execute-plan <plan>
        │
        ▼  complex or delicate steps
/agentic-workflow:orchestrate
```

- `/agentic-workflow:blueprint`: plans only, executes nothing. Asks one question at a time, agrees how the work will be executed, writes the plan file, then suggests `/agentic-workflow:execute-plan`. It sizes the task first: a small task gets fewer questions, a single review pass and a shorter plan.
- `/agentic-workflow:execute-plan`: **optional**. Runs the plan step by step through subagents, validates each step and keeps the plan's progress log so work can be resumed. You can also run the plan another way.
- `/agentic-workflow:orchestrate`: for a single complex task, with or without a plan. `/agentic-workflow:execute-plan` uses it for steps marked complex or delicate.

## Who does what in /agentic-workflow:orchestrate

```
plan → delegate (explorer / worker / researcher) → verify
```

- **main session** (Opus, high effort): plans, delegates, then reviews and verifies the result itself.
- **`explorer`** (medium): reads and maps the code, never edits.
- **`worker`** (medium): makes the changes and runs tests/build.
- **`researcher`** (medium): looks up docs and external references.
