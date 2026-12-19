# Glossary

Terms of the `agentic-workflow` plugin. Use them exactly as named here.

- **Plan**: a Markdown file (usually in `.claude/plans/`) written by `/agentic-workflow:blueprint` and run by `/agentic-workflow:execute-plan`. Defined in [blueprint](plugins/agentic-workflow/skills/blueprint/SKILL.md); templates: [standard](plugins/agentic-workflow/skills/blueprint/templates/plan-template.md), [small](plugins/agentic-workflow/skills/blueprint/templates/plan-template-small.md).
- **Step**: one unit of work in a plan, with Mode, Tier, Depends on, Files / areas and Validation. See [plan-template.md](plugins/agentic-workflow/skills/blueprint/templates/plan-template.md).
- **Gate (Phase 0 / Phase 1)**: blueprint checkpoints before planning. Phase 0 checks context and goal; Phase 1 checks every piece of context is reachable. See [blueprint](plugins/agentic-workflow/skills/blueprint/SKILL.md).
- **Size (`small` / `standard`)**: set in Phase 2b of blueprint. `small` (at most 3 steps) uses a lighter flow and template; `standard` uses the full one. Classification: [blueprint](plugins/agentic-workflow/skills/blueprint/SKILL.md); override, re-sizing and the small flow: [small-tasks.md](plugins/agentic-workflow/skills/blueprint/references/small-tasks.md).
- **Decisions**: the plan section recording each agreed question, answer and reason (also updated when the executor stops and asks). See [plan-template.md](plugins/agentic-workflow/skills/blueprint/templates/plan-template.md).
- **Execution rules**: the plan section (rules 1-7 in the plan) saying how the plan is run: agents, validation, next step, final validation, plan in git, failure handling, tiers. See [execution-rules.md](plugins/agentic-workflow/skills/blueprint/references/execution-rules.md).
- **Failure handling**: the fixed rule: after the same validation failure twice on a step, stop, record the blocker in the progress log and report. See [execution-rules.md](plugins/agentic-workflow/skills/blueprint/references/execution-rules.md).
- **Mode**: per-step field: `subagent` (spawn a named agent) or `/agentic-workflow:orchestrate`. See [execute-plan](plugins/agentic-workflow/skills/execute-plan/SKILL.md).
- **Tier (`light` / `balanced` / `strong`)**: per-step capability level, mapped to a model and effort only in the plan's model-tiers rule. Default `balanced`. See [execution-rules.md](plugins/agentic-workflow/skills/blueprint/references/execution-rules.md).
- **Parallel group**: consecutive independent steps run at once, each in its own git worktree, then brought back one by one. See [parallel-groups.md](plugins/agentic-workflow/skills/execute-plan/references/parallel-groups.md) and [execution-rules.md](plugins/agentic-workflow/skills/blueprint/references/execution-rules.md).
- **Worktree setup**: command recorded in the plan (e.g. `npm ci`) that prepares a new worktree for a parallel group. See [execution-rules.md](plugins/agentic-workflow/skills/blueprint/references/execution-rules.md) and [parallel-groups.md](plugins/agentic-workflow/skills/execute-plan/references/parallel-groups.md).
- **Human checkpoint**: a step field that stops the executor for the user's review before or after a step. See [execute-plan](plugins/agentic-workflow/skills/execute-plan/SKILL.md).
- **Progress log**: the plan section the executor updates as steps finish or block. See [execute-plan](plugins/agentic-workflow/skills/execute-plan/SKILL.md).
- **Fresh review**: Phase 6 of blueprint: an `agentic-workflow:explorer` given only the plan path acts as the future executor and reports problems. See [blueprint](plugins/agentic-workflow/skills/blueprint/SKILL.md).
- **Orchestrate (agent tree)**: a skill that plans, delegates to explorer/worker/researcher, then reviews and verifies. Used for complex or delicate steps, since subagents cannot spawn subagents. See [orchestrate](plugins/agentic-workflow/skills/orchestrate/SKILL.md).
- **Explorer**: read-only codebase exploration agent. See [explorer.md](plugins/agentic-workflow/agents/explorer.md).
- **Worker**: implements a well-scoped change and verifies it. See [worker.md](plugins/agentic-workflow/agents/worker.md).
- **Researcher**: looks up external docs and references. See [researcher.md](plugins/agentic-workflow/agents/researcher.md).
