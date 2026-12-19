# Changelog

All notable changes to this plugin are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/).

## [1.2.0] - 2026-12-19

### Added

- Project defaults file `.claude/agentic-workflow.md`: when agreeing the execution rules, `blueprint` starts from it (it takes priority over the other sources of defaults), adapts it to the task and confirms it in one question, then offers to save or update it once the plan is ready. Template: `skills/blueprint/templates/project-defaults-template.md`.
- Parallel review in `blueprint`: Phase 6 of a standard plan uses 3 parallel reviewers (executability, risks, coverage); small plans keep the single reviewer. Phase 2 can explore independent areas in parallel. Shared reference: `references/parallel-review.md`.
- `orchestrate`: parallel delegation (from 5 homogeneous subtasks) and adversarial verification for delicate results.
- Test-first (red-green) option of step validation in `agentic-workflow:worker`, `execute-plan`, `orchestrate` and `blueprint` (which offers and recommends it when agreeing step validation).
- `scripts/check-all.sh` runs every local check, and the token budget check runs in CI.
- Repository `CLAUDE.md` (house rules) and `CONTEXT.md` (domain terms).

### Changed

- Progressive disclosure: `execute-plan`'s parallel groups and `blueprint`'s small-task and re-sizing rules moved to `references/`. On-invoke cost at the end of that refactor: `execute-plan` ~2.9k -> ~1.7k tokens, `blueprint` ~3.7k -> ~3.1k (clean config, CLI 2.1.319). Later features added some back; final measurements: always-on 459, `blueprint` 3400, `execute-plan` 2000, `orchestrate` 1300, `agentic-workflow:explorer` 370, `agentic-workflow:researcher` 260, `agentic-workflow:worker` 570.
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
