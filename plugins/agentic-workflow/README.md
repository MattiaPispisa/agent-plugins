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

- `/agentic-workflow:blueprint`: plans only, executes nothing. It offers:
  - **Context gate**: checks that every file, link or image you refer to is readable before planning.
  - **Small / standard sizing**: a small task gets fewer questions, a single review pass and a shorter plan. A trivial one gets the suggestion to skip the plan. You can override the size.
  - **One question at a time**, recommended option first, with the option to discuss a doubt in chat.
  - **Customisable workflow**: agrees the execution rules with you, starting from the project's defaults. The rules cover who does the work (including independent steps run in parallel, each in its own git worktree), how each step is validated, what happens between steps (commit, push, PR, stop for review), the final validation, and whether the plan is versioned.
  - **`/agentic-workflow:orchestrate` for complex or delicate steps**, with optional human checkpoints.
  - **Model tiers**: each step gets a tier (`light`, `balanced`, `strong`) that the plan maps to a model and effort, so well-specified work runs on cheaper models.
  - **Self-contained plan** in `.claude/plans/<slug>.md`, reviewed by a fresh agent with no chat context, then handed off to `/agentic-workflow:execute-plan`.
- `/agentic-workflow:execute-plan`: **optional**. Runs the plan step by step through subagents, validates each step and keeps the plan's progress log so work can be resumed. Parallel groups run in isolated worktrees and are brought back one step at a time. You can also run the plan another way.
- `/agentic-workflow:orchestrate`: for a single complex task, with or without a plan. `/agentic-workflow:execute-plan` uses it for steps marked complex or delicate.

## Who does what in /agentic-workflow:orchestrate

```
plan → delegate (explorer / worker / researcher) → verify
```

- **main session** (Opus, high effort): plans, delegates, then reviews and verifies the result itself.
- **`explorer`**: reads and maps the code, never edits.
- **`worker`**: makes the changes and runs tests/build.
- **`researcher`**: looks up docs and external references.

Subagents default to Opus, medium effort. On a plan step they run on the model and effort of the step's tier, as the plan's model-tiers rule maps it.
