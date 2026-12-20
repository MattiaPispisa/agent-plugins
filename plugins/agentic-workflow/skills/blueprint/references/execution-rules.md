# Execution rules: what to agree and how to pick the defaults

The plan must say not only *what* to do but *how* to run it, because the
executor (usually the `execute-plan` skill, in a fresh session) follows these
rules literally. Settle each rule below with the user, **one question at a
time**, recommended option first. Each question offers the "discuss" option
and follows *When a doubt needs a conversation* in Phase 3 of `SKILL.md`
(flow in `discussion.md`). Exception (standard tasks): the rules defined in
the project defaults file (`.claude/agentic-workflow.md`; rules in
`project-defaults.md`) are confirmed together in one question, and only the others are asked one at a time.

For a **small** task (Phase 2b of `SKILL.md`), the same rules and defaults
apply, but they are proposed together in a single question and only the ones
the user wants to change are settled one at a time. Rule 6 (complex or
delicate steps) is asked only for such a step the user kept in a small plan
by override (`small-tasks.md` § 1 Override). The fixed failure-handling
rule (§ 9) always applies.

Bare filenames in this file refer to files in this same `references/`
folder; `SKILL.md` is blueprint's `SKILL.md`, one level up.

## Contents

1. Where to look for project-specific defaults
2. Rule 1 — Agent management
3. Rule 2 — Step validation
4. Rule 3 — Moving to the next step
5. Rule 4 — Final validation
6. Rule 5 — Plan file in git
7. Rule 6 — Complex or delicate steps → `/agentic-workflow:orchestrate`
8. Rule 7 — Model tiers
9. Fixed rule — Failure handling

## 1. Where to look for project-specific defaults

The defaults below are fallbacks. Before asking, look for better ones in the
context and the project, and recommend those instead (say where you found
them). The project defaults file comes first and beats every other source
(read `project-defaults.md` when the project defaults file exists);
the user's explicit requests or stated limits (in the task or during the
conversation, e.g. models they can't use, a budget) beat the file.

| Look in | What it tells you |
| --- | --- |
| `.claude/agentic-workflow.md` (project defaults file) | the project's own defaults for the rules it defines (see `project-defaults.md`) |
| `CLAUDE.md`, `CONTRIBUTING.md`, `README.md` | house rules: test/lint commands, commit conventions, branch/PR policy |
| `package.json` scripts, `Makefile`, `justfile`, `pyproject.toml`, `pubspec.yaml`, `Cargo.toml`, `go.mod`… | the real test, lint, format, type-check, build commands |
| `.github/workflows/`, other CI config | what CI runs — the best proxy for "validated" |
| available subagents (e.g. `agentic-workflow:explorer`, `agentic-workflow:worker`, `agentic-workflow:researcher` from this plugin) | who can do the work |
| available skills and MCP servers (e.g. a browser MCP, `/code-review`) | extra validation tools worth proposing |
| git state (branch, remote, protected branches) | whether commit / push / PR is possible |
| `CLAUDE.md`, `.claude/settings.json`, the project's own agents (`.claude/agents/*.md`, `model:` / `effort:`), budget limits the user stated | preferred or available models, cost constraints (Rule 7) |

## 2. Rule 1 — Agent management

**Default:** the main session does no work itself. For each step it spawns a
subagent (`agentic-workflow:worker` if available, otherwise a general-purpose
agent) with the step's brief; when the subagent finishes, the main session
validates the work (Rule 2) and moves to the next step (Rule 3).

Why: the main session's context stays small and focused on review over many
steps, and every step gets an independent check instead of a self-report.

Alternatives to offer when they fit: run independent steps in parallel
groups (below); let the main session do trivial steps itself; work entirely
in the main session (small plans).

**Parallel groups** (each step in its own git worktree): offer them only
when the plan is standard and at least 2 independent steps would run in
subagents (Rule 1's default). In that case read `parallel-steps.md` now for the full
conditions, the worktree setup and how to record the groups.

## 3. Rule 2 — Step validation ("validate the work")

**Default** (if nothing better is found): automated tests written for the
step, plus the existing test suite, run by the main session itself — never
trusting the subagent's report.

Typical additions the user may ask for: linter / formatter / type-check,
build, manual or browser checks through an MCP (e.g. "validation also uses
mcp-chrome"), screenshots, a `/code-review` pass.

Alternative: **test-first (red-green)**. Recommend it when the project has a
test runner and the step changes behaviour (not for docs or config). The worker
writes the test first, runs it, confirms it fails for the expected reason (the
behaviour or symbol under test is missing, not a typo or a broken test setup)
and reports that output; then it implements until the test passes and reports
the green output. The main session's validation
checks the "red" evidence in the report, that the test exists, and that it now
passes along with the suite. With parallel groups (Rule 1, `parallel-steps.md`), the worktree setup
must make the test runner work in each worktree (e.g. install dependencies). In
the plan it goes in the "Step validation" rule, e.g. "test-first (red-green) for
steps that change behaviour; then `npm test`".

Write the exact commands in the plan when you know them.

## 4. Rule 3 — Moving to the next step

**Default:** one commit per step, with a message describing the step,
including the progress-log update if the plan file is versioned (Rule 5).

Alternatives: commit and push; nothing (just update the progress log); a PR
per step; a stop for human review after every step or after specific steps.

## 5. Rule 4 — Final validation

**Default:** the same as Rule 2, run on the whole result once the last step is
done (full test suite).

Typical additions: linter on the whole project, full build, end-to-end check,
re-reading the original goal against the result.

## 6. Rule 5 — Plan file in git

Ask every time (for a small task, as part of the single question), unless
the project defaults file (`.claude/agentic-workflow.md`; rules in
`project-defaults.md`) defines it: then confirm it in the combined question. Recommend "versioned" unless the project ignores `.claude/` or
the user keeps plans private.

- **Versioned:** the plan file and its progress log are committed with each
  step, so anyone (or any machine) resuming knows where things stand.
- **Local:** the plan stays out of commits; suggest adding `.claude/plans/`
  to `.gitignore`.

## 7. Rule 6 — Complex or delicate steps → `/agentic-workflow:orchestrate`

A subagent cannot spawn other subagents, so a step that needs several
agents (explore, then implement, then research a doc, with review between
them) can't be handed to a single subagent. For such steps the main session
runs the `agentic-workflow:orchestrate` skill on that step instead.

Mark a step as a candidate when it is:
- **complex**: spans several modules or layers, needs exploration before the
  edit can be specified, or mixes research and implementation;
- **delicate**: irreversible or risky — data migrations, deletes, security or
  auth, public APIs, payments, production config.

Propose the candidates to the user (one question; a multi-select list of steps
is fine) and say for each why. For delicate steps, also offer a human
checkpoint before or after the step.

## 8. Rule 7 — Model tiers

Steps never name a model. Each step has a **Tier** — `light`, `balanced` or
`strong` — and the plan's execution rules map each tier to a concrete model
and effort. Steps say what they need; when models change, only the mapping
changes. The mapping is written in the plan, so the plan behaves the same
even if these defaults change later.

**Default mapping:**

| Tier | Model | Effort | When |
| --- | --- | --- | --- |
| `light` | sonnet | low | mechanical edits: rename, docs, config, boilerplate |
| `balanced` | sonnet | medium | normal implementation, exploration, research — **the default tier** |
| `strong` | opus | medium | steps fully specified but hard to execute: tricky logic, many interacting files, likely debugging; steps run via `/agentic-workflow:orchestrate` (for the subagents it delegates to) |

Why: a well-specified plan removes most decisions from a step, so most
steps don't need the strongest model. A stronger model is worth it where
execution itself is hard, not where it is merely long.

How to apply:
- Give every step a tier when you draft the steps: the "When" column above,
  then `balanced` when unsure.
- A step marked for `/agentic-workflow:orchestrate` (Rule 6) gets `strong`
  unless the user chose otherwise. Rule 6 is settled after the first tiers
  are drafted, so revisit the tiers once it is settled, and again when
  re-sizing from small to standard.
- If Rule 1 keeps all the work in the main session, tiers have no effect:
  skip this rule and leave the Tier fields out.
- Concrete model names appear only in this mapping — not in steps,
  Decisions or other execution rules.
- Use model names the runtime accepts for subagents (in Claude Code:
  `haiku`, `sonnet`, `opus`), never versioned IDs. Adapt the mapping to the
  models the user has and any budget they stated.
- The tier applies to subagents only. A step the main session does itself
  (Rule 1) runs on the session's model. When `/agentic-workflow:execute-plan` invokes
  `/agentic-workflow:orchestrate`, it plans and verifies on the session's
  model (orchestrate's frontmatter `model` applies only when the user types
  the command; its frontmatter `effort` may still override the session's
  effort for the rest of the turn); only its subagents follow the step's
  tier.

Alternatives to offer when they fit: `light` on `haiku` for very mechanical
work; everything on `balanced`; `strong` as the default for a codebase that
is large or unfamiliar.

## 9. Fixed rule — Failure handling

Not asked: always written into the plan (the user may edit it). Its text is
rule 6 of the plan templates (`../templates/plan-template.md`, § 5) and is not
repeated here. For the reviewer of the risks angle: the rule has four parts
(default cap of 2 fix attempts per step, which the user may change in the plan,
with a stop when validation still fails after the last allowed fix; stop on the
same failure twice; blocker recorded in the progress log; stop and ask on a
decision the plan doesn't cover, with the answer recorded in Decisions). Flag
any part missing from the plan's rule 6.
