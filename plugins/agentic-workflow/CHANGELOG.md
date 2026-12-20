# Changelog

All notable changes to this plugin are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/).

## [1.4.0] - 2026-12-20

### Changed

Issue #15.

- **Behavior change:** `execute-plan` is now user-invocable only (`disable-model-invocation: true`): it commits and runs git operations, so only `/agentic-workflow:execute-plan <plan>` starts it. Natural-language triggers such as "execute the plan" no longer start it.
- Capped fix loop: a failing step gets at most 2 fix attempts in `execute-plan` (section 3) and in `orchestrate` (section 4, per step on a plan step, per subtask on a direct task), then the plan's failure handling applies. On a direct task, orchestrate then reports the blocker to the user with the assumption nobody has questioned yet, instead of trying another variant itself. Rule 6 (failure handling) of new plans, in both plan templates, states the cap; a plan may set another limit and then wins. Plans written before 1.4.0 still work: the cap applies by default.
- `blueprint` Phase 6: after round 3, if the loop hasn't closed, one question, detailed in the new `references/three-round-stop.md` (split the goal (Recommended), keep refining (asked again after 3 more rounds), accept, discuss). A delta review runs only after structural fixes; wording-only fixes are left to the self review, and a round whose fixes are all wording closes the loop (`references/parallel-review.md`, Use A). Phase 7 suggests a suitable session for plans with orchestrate steps.
- One rule for decisions a plan doesn't cover: the worker stops and reports the open choice instead of deciding it ("reversible margin" is gone from `execute-plan`); `execute-plan` asks the user and records the answer in Decisions, and running the step again is not a fix. Implementation choices within the brief are not uncovered decisions. A direct `orchestrate` task (no plan) still decides reversible choices itself.
- `orchestrate` model and effort are described correctly: the frontmatter `model` applies only to the typed command (invoked by `execute-plan`, it plans and verifies on the session's model), and its `effort` may still override the session's effort for the rest of the turn. This corrects the 1.1.0 entry, which said it keeps its own frontmatter model for planning and verifying.
- Third-person descriptions for `execute-plan` and `orchestrate` (no effort levels); `orchestrate` briefs gain a Boundaries item; on a plan step `orchestrate` reports a blocker or open choice to its caller.

Issue #17.

- **Behavior change:** a group of agents launched together has at most 5 agents (`references/parallel-review.md`, Common rules). With more items (areas, subtasks, files) they are grouped into at most 5 blocks, one agent per block; subtasks that can't be grouped start at most 5 at a time and the rest as earlier ones report back. This replaces "at most 8 agents per message". It applies to Use A, B and C and to the independent subtasks of `orchestrate`.
- **Behavior change:** a Parallel group has 2 to 4 steps. `blueprint` (`references/parallel-steps.md`, Phase 6 self review) checks it; `execute-plan` splits groups of more than 4 steps in plans already written into consecutive parts of 4, tells the user and writes a Log line, runs single-step parts sequentially, as well as groups declared with one step (1.3.0 ran them in a worktree), and resumes runs started with 1.3.0 whole.
- Adversarial verification uses 2 read-only explorers by default (edge cases, regressions); a third (correctness) only for an irreversible result or when the user asks. It still adds to the main session's verification, never replaces it.
- One source for parallel Workers: Use C of `references/parallel-review.md` holds the threshold, the conditions for any Worker launched in parallel (homogeneous or not), the full suite and build run once after them, and the pointer to the test-first exception. `orchestrate` and `references/test-first.md` only point there.

Token cost (clean config, CLI 2.1.319; budgets recalibrated to measurement + 10%):

| Component or file | 1.3.0 | 1.4.0 |
| --- | --- | --- |
| always-on | 459 | 416 |
| `blueprint` | 3.5k | 3.7k |
| `execute-plan` | 2.1k | 2.9k |
| `orchestrate` | 1.1k | 1.5k |
| `agentic-workflow:worker` | 570 | 590 |
| `blueprint/references/execution-rules.md` | 2.6k | 2.7k |
| `blueprint/references/small-tasks.md` | 1.1k | 1.1k |
| `blueprint/references/parallel-steps.md` | 700 | 770 |
| `references/parallel-review.md` | 1.6k | 2.1k |
| `references/test-first.md` | 580 | 590 |
| `execute-plan/references/parallel-groups.md` | 1.3k | 2.2k |
| `blueprint/templates/plan-template.md` | 1.0k | 1.1k |
| `blueprint/templates/plan-template-small.md` | 850 | 870 |
| `execute-plan/references/orchestrate-steps.md` | 200 | 360 |
| `orchestrate/references/plan-step.md` | 470 | 670 |
| New: `blueprint/references/three-round-stop.md` | - | 410 |

Always-on drops because `execute-plan` is no longer listed for model invocation.

## [1.3.0] - 2026-12-20

### Added

- Token budget on every file in `references/` and `templates/` (`files` budgets in `scripts/token-budget.json`), besides the components; a `.md` file in a `references/` or `templates/` folder outside the measured patterns fails the check.

### Changed

- Progressive disclosure: new `skills/blueprint/references/discussion.md`, `project-defaults.md` and `parallel-steps.md` (split out of `blueprint`'s SKILL.md and `execution-rules.md`), `skills/execute-plan/references/orchestrate-steps.md`, `skills/orchestrate/references/plan-step.md` and the shared `references/test-first.md` (red-green rules). All are loaded only when needed.
- Prompt dedup: in `blueprint` `$ARGUMENTS` appears once, and in every skill the path prefixes (`BLUEPRINT_DIR`, `EXECUTE_PLAN_DIR` or `ORCHESTRATE_DIR`, unique per skill because skills can run in the same session, and `PLUGIN_ROOT`) are defined once in a `Paths:` line (expanded `CLAUDE_*` variables: `blueprint` 15 -> 2, `execute-plan` 3 -> 2; `orchestrate` goes up from 1 to 2).
- Plans have numbered Key facts (K1...) and a per-step **Refs** field that cites Decision and Key fact IDs instead of copying them. Self review and fresh review check the Refs.
- Fresh review: round 1 uses 3 parallel reviewers; from round 2 a delta review (one reviewer on the changed and affected sections).
- `execute-plan` and `orchestrate` send the worker one step brief with the full text of the cited Refs (plans without Refs: the decisions and Key facts that apply) and the text of any execution rule the step cites, not the whole plan. The worker opens the plan only if the brief leaves a doubt. A Decision recorded during execution is added to the Refs of the remaining steps it affects.
- Repository checks are TypeScript run natively by Node: `npm ci` once, then `npm run check` (replaces `scripts/check-all.sh` and the Python scripts). CI uses Node 24 and no Python.

Token cost (clean config, CLI 2.1.319, measured by `scripts/check-token-budget.ts`; budgets recalibrated to measurement + 10%):

| Component or file | 1.2.0 | 1.3.0 |
| --- | --- | --- |
| always-on | ~459 | 459 |
| `blueprint` | ~3.5k | 3.5k |
| `execute-plan` | ~1.9k | 2.1k |
| `orchestrate` | ~1.4k | 1.1k |
| `agentic-workflow:explorer` | ~370 | 370 |
| `agentic-workflow:researcher` | ~260 | 260 |
| `agentic-workflow:worker` | ~570 | 570 |
| `blueprint/references/execution-rules.md` | ~3.9k | 2.6k |
| `blueprint/references/small-tasks.md` | ~960 | 1.1k |
| `references/parallel-review.md` | ~1.2k | 1.6k |
| `execute-plan/references/parallel-groups.md` | ~1.3k | 1.3k |
| `blueprint/templates/plan-template.md` | ~860 | 1.0k |
| `blueprint/templates/plan-template-small.md` | ~710 | 850 |
| `blueprint/templates/project-defaults-template.md` | ~450 | 450 |
| New: `references/test-first.md` | - | 580 |
| New: `blueprint/references/discussion.md`, `project-defaults.md`, `parallel-steps.md` | - | 280, 1.1k, 700 |
| New: `execute-plan/references/orchestrate-steps.md`, `orchestrate/references/plan-step.md` | - | 200, 470 |
| Standard blueprint run (SKILL + execution-rules + project-defaults + plan-template + parallel-review; in 1.2.0 the project-defaults rules were inside `execution-rules.md`) | ~9.5k | ~9.8k (3.5k + 2.6k + 1.1k + 1.0k + 1.6k) |

The raw total did not drop: the Refs and delta-review rules added to the templates and `parallel-review.md` offset the split. `discussion.md` and `parallel-steps.md` load only when needed.

`plugin details` measures raw text, so it does not see the runtime savings. Analysis: fewer expanded paths (each ~25-30 tokens; `blueprint` 15 -> 2, `execute-plan` 3 -> 2, `orchestrate` 1 -> 2, since each `Paths:` line expands both variables once), one copy of the user request instead of 3 in `blueprint`, a single reviewer instead of three from round 2 of the fresh review, and plans that cite Decisions and Key facts by ID. Execution: workers no longer read the whole plan.

Indicative targets: `execution-rules.md` (<= ~2.6k) and `orchestrate` (<= ~1.1k) were met; `blueprint` SKILL.md (3.5k vs ~3.2k) and `execute-plan` (2.1k vs ~1.6k) were not, and no content was removed to force them. On-demand files add their cost when loaded: e.g. `orchestrate` on a plan step also reads `plan-step.md` (~470) and, with test-first, `test-first.md` (~580); `execute-plan` reads `test-first.md`/`orchestrate-steps.md` only when the plan uses them.

Plans written with 1.2.0 keep working (no Refs: the previous behaviour).

## [1.2.0] - 2026-12-19

### Added

- Project defaults file `.claude/agentic-workflow.md`: when agreeing the execution rules, `blueprint` starts from it (it takes priority over the other sources of defaults), adapts it to the task and confirms it in one question, then offers to save or update it once the plan is ready. Template: `skills/blueprint/templates/project-defaults-template.md`.
- Parallel review in `blueprint`: Phase 6 of a standard plan uses 3 parallel reviewers (executability, risks, coverage); small plans keep the single reviewer. Phase 2 can explore independent areas in parallel. Shared reference: `references/parallel-review.md`.
- `orchestrate`: parallel delegation (from 5 homogeneous subtasks) and adversarial verification for delicate results.
- Test-first (red-green) option of step validation in `agentic-workflow:worker`, `execute-plan`, `orchestrate` and `blueprint` (which offers and recommends it when agreeing step validation).
- `scripts/check-all.sh` runs every local check, and the token budget check runs in CI.
- Repository `CLAUDE.md` (house rules) and `CONTEXT.md` (domain terms).

### Changed

- Progressive disclosure: `execute-plan`'s parallel groups and `blueprint`'s small-task and re-sizing rules moved to `references/`. On-invoke cost at the end of that refactor: `execute-plan` ~2.9k -> ~1.7k tokens, `blueprint` ~3.7k -> ~3.1k (clean config, CLI 2.1.319). Later features added some back; final measurements: always-on 459, `blueprint` 3500, `execute-plan` 1900, `orchestrate` 1400, `agentic-workflow:explorer` 370, `agentic-workflow:researcher` 260, `agentic-workflow:worker` 570.
- `agentic-workflow:explorer` uses an output schema given in the brief.
- `agentic-workflow:worker` follows a brief that limits verification.
- The frontmatter check moved to `scripts/`, and CI pins the Claude Code CLI to the version recorded in `scripts/token-budget.json`.

Plans written with 1.1.0 keep working.

## [1.1.0] - 2026-12-15

### Added

- `blueprint`, `execute-plan`, `orchestrate`: model and effort as an execution rule ([#8](https://github.com/MattiaPispisa/agent-plugins/issues/8)). Each step has a tier (`light`, `balanced`, `strong`) and the plan maps tiers to a model and effort (default: sonnet/low, sonnet/medium, opus/medium). `execute-plan` and `orchestrate` spawn subagents with the step's tier; `orchestrate` keeps its own Opus/high for planning and verifying. Plans without the rule behave as before.
- `blueprint`, `execute-plan`: parallel steps in isolated worktrees ([#10](https://github.com/MattiaPispisa/agent-plugins/issues/10)). Rule 1 can record parallel groups of independent steps (no dependency, no overlapping files, no orchestrate or checkpoint), only in standard plans that commit after every step. `execute-plan` spawns one worktree-isolated subagent per step from the current commit, then checks, squash-merges, validates and commits each step in plan order; a conflict re-runs that step sequentially. Plans without groups behave as before; plans from 1.0.0 that allowed parallel steps in free text now run them sequentially, since only an explicit `Parallel groups: [...]` runs in parallel.

### Changed

- `blueprint`: scales the procedure to the size of the task ([#6](https://github.com/MattiaPispisa/agent-plugins/issues/6)). A new Phase 2b sizes the task as `small` or `standard`, and the user can override it. For `small`: only the doubts that change the steps are asked, all execution rules are agreed in one question, the fresh review runs once, and the plan uses the lighter `plan-template-small.md`. Complex or delicate steps keep their orchestrate and checkpoint options even when the user forces `small`. For a trivial task, it suggests skipping the plan. `standard` is unchanged.
- `execute-plan`: steps without a Mode or Human checkpoint field (small plans) run as execution rule 1 says, with no checkpoint.
- README: `/agentic-workflow:blueprint` is described as a list of what it offers.

## [1.0.0] - 2026-12-13

### Changed

- First stable release: no longer experimental.
- The marketplace was renamed from `mp-marketplace` to `mattiapispisa` (repository `MattiaPispisa/agent-plugins`): remove the old marketplace and reinstall the plugin.
- The README now explains how to work with the plugin: plan with `/agentic-workflow:blueprint`, optionally run the plan with `/agentic-workflow:execute-plan`, and use `/agentic-workflow:orchestrate` for complex tasks.

## [0.4.0] - 2026-12-13

### Added

- GitHub Actions workflow (`.github/workflows/validate.yml`): manifests via `claude plugin validate --strict`, strict YAML frontmatter for skills/agents, and local Markdown links via lychee.

### Changed

- `blueprint`: trimmed description, used `${CLAUDE_SKILL_DIR}` for internal files, accepted chat context in Phase 0, and noted the 4-option multi-select limit. (thx to @gabriarceus)
- `execute-plan`: split `before`/`after` checkpoints, skipped duplicate `/agentic-workflow:orchestrate` checks, and tracked `in progress` steps and 2x worker stops. (thx to @gabriarceus)
- `blueprint`: fresh review delegates to `agentic-workflow:explorer` without restating its read-only rules. (thx to @gabriarceus)

### Fixed

- Commit-SHA ordering in `execute-plan` (versioned plans log subject/ref before committing; local plans commit first, then log SHA). (thx to @gabriarceus)
- Frontmatter YAML parsing in `blueprint` and `execute-plan`, and missing `Glob` tool in `researcher`. (thx to @gabriarceus)
- Plugin namespacing (`/agentic-workflow:*` and `agentic-workflow:*` subagents) across all files, plus stale `Opus 5.5` in `marketplace.json`. (thx to @gabriarceus)

### Removed

- Outdated `docs/agent-tree.png` diagram. (thx to @gabriarceus)

## [0.3.0] - 2026-12-10

### Changed

- `/blueprint` questions in Phases 3–4 offer to discuss a doubt in chat (also entered automatically when the doubt is badly posed); the discussion stays on that doubt, closes with a user-confirmed summary, then the doubt list is rebuilt.

## [0.2.0] - 2026-12-09

### Added

- `/blueprint` (explicit-only) writes an agreed plan file in `.claude/plans/`; `execute-plan` runs it step by step with per-step validation and a progress log.

### Changed

- Renamed from `claude-orchestration-kit` to `agentic-workflow`: reinstall required (see the marketplace README).
- `orchestrate` moved from `commands/` to `skills/`, can run single plan steps for `execute-plan`, and it and its agents use the `opus` alias (latest Opus).

## [0.1.0] - 2026-09-27

### Added

- First version of the orchestrator: the `/orchestrate <task>` command,
  pinned to Opus 5.5 · high, which plans, delegates, reviews and verifies.
- `explorer`, `worker` and `researcher` subagents on Opus 5.5 · medium.
- Reference agent-tree diagram in `docs/agent-tree.png`.
