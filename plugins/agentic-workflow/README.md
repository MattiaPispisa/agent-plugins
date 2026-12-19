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
  - **Customisable workflow**: agrees the execution rules with you, starting from the project's defaults. The rules cover who does the work (including independent steps run in parallel, each in its own git worktree), how each step is validated (optionally test-first, red-green: a failing test first, then the change), what happens between steps (commit, push, PR, stop for review), the final validation, and whether the plan is versioned.
  - **`/agentic-workflow:orchestrate` for complex or delicate steps**, with optional human checkpoints.
  - **Project defaults**: when agreeing the execution rules, `/agentic-workflow:blueprint` starts from `.claude/agentic-workflow.md` (it takes priority over the other sources of defaults), adapts it to the task and confirms it in one question. Once the plan is ready it offers to save or update the file. Example (template: [project-defaults-template.md](skills/blueprint/templates/project-defaults-template.md)):

    ```markdown
    ## Step validation
    `npm test`; test-first (red-green) for steps that change behaviour.

    ## Next step
    One commit per step; no push.

    ## Complex or delicate steps
    Always orchestrate auth and migration steps.

    ## Model tiers
    | Tier | Model | Effort |
    | --- | --- | --- |
    | `light` | sonnet | low |
    | `balanced` | sonnet | medium |
    | `strong` | opus | medium |
    ```

    Sections left out are asked as usual.
  - **Parallel review**: a standard plan is reviewed by 3 fresh reviewers in parallel (executability, risks, coverage); a small plan keeps the single reviewer. Independent areas can also be explored in parallel.
  - **Model tiers**: each step gets a tier (`light`, `balanced`, `strong`) that the plan maps to a model and effort, so well-specified work runs on cheaper models.
  - **Self-contained plan** in `.claude/plans/<slug>.md`, reviewed by fresh agents with no chat context (see Parallel review), then handed off to `/agentic-workflow:execute-plan`.
- `/agentic-workflow:execute-plan`: **optional**. Runs the plan step by step through subagents, validates each step and keeps the plan's progress log so work can be resumed. Parallel groups run in isolated worktrees and are brought back one step at a time. You can also run the plan another way.
- `/agentic-workflow:orchestrate`: for a single complex task, with or without a plan. `/agentic-workflow:execute-plan` uses it for steps marked complex or delicate.

## Who does what in /agentic-workflow:orchestrate

```
plan → delegate (explorer / worker / researcher) → verify
```

The main session always does the final verification itself (re-reads the changes, re-runs tests/build). Helper agents can add findings but never replace it.

- **main session** (Opus, high effort): plans, delegates, then reviews and verifies the result itself.
- **`explorer`**: reads and maps the code, never edits.
- **`worker`**: makes the changes and runs tests/build.
- **`researcher`**: looks up docs and external references.

Parallel delegation: from 5 homogeneous subtasks, the main session delegates them to subagents in parallel. Explorers and researchers run in parallel; workers only when their files are disjoint and they don't run tests or builds (the main session runs the full suite afterwards). Test-first (red-green) workers never run in parallel. Adversarial verification: for delicate results, 2-3 read-only explorers, each with a different angle (correctness, edge cases, regressions), try to refute the result; the main session checks every finding itself before accepting it.

Subagents default to Opus, medium effort. On a plan step they run on the model and effort of the step's tier, as the plan's model-tiers rule maps it.

## Ultracode

The plugin runs parallel reviews and explorations with ordinary subagents, not with dynamic workflows. With ultracode on (`/effort ultracode`), Claude may turn a task into a workflow on its own. To keep `/agentic-workflow:execute-plan`'s step-by-step validation, run plans with ultracode off (`/effort ultracode off`).
