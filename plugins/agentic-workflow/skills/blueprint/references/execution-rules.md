# Execution rules: what to agree and how to pick the defaults

The plan must say not only *what* to do but *how* to run it, because the
executor (usually the `execute-plan` skill, in a fresh session) follows these
rules literally. Settle each rule below with the user, **one question at a
time**, recommended option first. Each question offers the "discuss" option
and follows *When a doubt needs a conversation* in Phase 3 of `SKILL.md`.
Exception (standard tasks): the rules defined in the project defaults file
(§ 1) are confirmed together in one question, and only the others are asked
one at a time.

For a **small** task (Phase 2b of `SKILL.md`), the same rules and defaults
apply, but they are proposed together in a single question and only the ones
the user wants to change are settled one at a time. Rule 6 (complex or
delicate steps) is asked only for such a step the user kept in a small plan
by override (`small-tasks.md` § 1 Override). The fixed failure-handling
rule (§ 9) always applies.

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
them). The project defaults file comes first and beats every other source;
the user's explicit requests or stated limits (in the task or during the
conversation, e.g. models they can't use, a budget) beat the file.

| Look in | What it tells you |
| --- | --- |
| `.claude/agentic-workflow.md` (project defaults file) | the project's own defaults for the rules it defines |
| `CLAUDE.md`, `CONTRIBUTING.md`, `README.md` | house rules: test/lint commands, commit conventions, branch/PR policy |
| `package.json` scripts, `Makefile`, `justfile`, `pyproject.toml`, `pubspec.yaml`, `Cargo.toml`, `go.mod`… | the real test, lint, format, type-check, build commands |
| `.github/workflows/`, other CI config | what CI runs — the best proxy for "validated" |
| available subagents (e.g. `agentic-workflow:explorer`, `agentic-workflow:worker`, `agentic-workflow:researcher` from this plugin) | who can do the work |
| available skills and MCP servers (e.g. a browser MCP, `/code-review`) | extra validation tools worth proposing |
| git state (branch, remote, protected branches) | whether commit / push / PR is possible |
| `CLAUDE.md`, `.claude/settings.json`, the project's own agents (`.claude/agents/*.md`, `model:` / `effort:`), budget limits the user stated | preferred or available models, cost constraints (Rule 7) |

### The project defaults file

`.claude/agentic-workflow.md` in the project root holds the project's
recommended values, one section per rule, titled by topic (Agent management,
Step validation, Next step, Final validation, Plan file in git, Complex or
delicate steps, Model tiers) plus optional Notes. An absent or empty section
means the rule is not defined there; a section holding only HTML comments
(e.g. the template's examples) counts as empty. Notes are context for
proposing values (e.g. preferences, constraints), not a rule: they are not
copied into the plan as a rule. Only `/agentic-workflow:blueprint` reads
the file; `/agentic-workflow:execute-plan` and `/agentic-workflow:orchestrate`
never do, so every value goes into the plan as an explicit value — the plan
never points to the file.

The file has priority, but if a command or value in it no longer matches
the project (e.g. a script missing from `package.json`, a CI command that
changed), say so in the question and propose the current one.

**Adapt each value to this task** before proposing it:
- Complex or delicate steps: the file holds a policy (e.g. "always
  orchestrate auth steps"); apply it to the drafted steps to get the
  candidate list for Rule 6, still with a reason per step. In a small task,
  a drafted step matching the policy is a complex or delicate step, so the
  task fails the small criteria (Phase 2b of `SKILL.md`): re-size it to
  standard (`small-tasks.md` § 2 Re-sizing) — unless the user kept `small`
  by override (`small-tasks.md` § 1 Override): then keep it small and
  settle Rule 6 for that step, as the Override section says.
- Agent management: a preference for parallel groups applies only if the
  conditions of Rule 1 hold; then propose concrete groups.
- Model tiers: the file's table becomes the Rule 7 mapping; give each step
  its tier as usual.
- Other rules: use the value as written, with exact commands.
- If a value can't apply to this task (e.g. parallel groups with no
  independent steps, a small plan), say so in the question and propose
  what applies instead.

Propose all the adapted values in one question ("Using the project
defaults: …"): confirm (recommended), customise some, or the "discuss"
option. On "customise", ask which rules to change and settle them one at a
time. Ask the rules the file doesn't define one at a time, as usual.

**Save rules** (the save/update proposal in `SKILL.md`, between Phase 6 and
Phase 7). Save only project-level rules: no step numbers, parallel groups
or per-step checkpoints. Save complex or delicate steps as a policy (e.g.
"orchestrate migration steps; human checkpoint after data migrations"),
and parallel groups at most as a preference ("offer parallel groups when
possible"). Write a new file starting from
`templates/project-defaults-template.md` (relative to the blueprint skill
folder), removing the example comments of the sections you fill and leaving
the others empty.

On update, compare at project level: turn the plan's agreed rules into
what would be saved (the same transformation as above: policies and
preferences, no step numbers or concrete groups) and compare that with the
file. Rules the plan didn't settle or marked "not used" (e.g. Rule 6 in a
small plan, Rule 7 when Rule 1 keeps all work in the main session) are not
differences and never erase or empty the file's sections. Ask the update
question only if a project-level value really differs, or the plan settled
a rule the file lacks; it covers just those rules. Change those sections,
adding the missing ones when the user agrees, and keep the rest of the
file as it is. Blueprint writes the file but doesn't commit it: at
hand-off, tell the user to commit it (or remove it) before running
`/agentic-workflow:execute-plan`, whose clean-tree checks would otherwise
stop on it. If `.claude/` (or the file) is
git-ignored in the project, say that too at hand-off: the file then won't
be shared.

## 2. Rule 1 — Agent management

**Default:** the main session does no work itself. For each step it spawns a
subagent (`agentic-workflow:worker` if available, otherwise a general-purpose
agent) with the step's brief; when the subagent finishes, the main session
validates the work (Rule 2) and moves to the next step (Rule 3).

Why: the main session's context stays small and focused on review over many
steps, and every step gets an independent check instead of a self-report.

Alternatives to offer when they fit: run independent steps in parallel (see
below); let the main session do trivial steps itself; work entirely in the
main session (small plans).

### Parallel steps in isolated worktrees

Parallel workers sharing one working tree overwrite each other's files and
break each other's test runs. So steps run in parallel only in **groups**,
each step in its own git worktree, and the executor brings the results back
one by one.

Propose it only when all of these hold; otherwise don't offer it:
- at least 2 steps are **independent**: neither depends on the other
  (**Depends on**) and their **Files / areas** don't overlap;
- the steps of a group are **consecutive** in plan order: the executor runs
  a whole group when it reaches its first step, so a step between them
  would run late;
- none of them runs via `/agentic-workflow:orchestrate` (it runs in the main
  session) or has a human checkpoint;
- the project is a git repository with at least one commit, and the
  machine that executes has git 2.38 or later (the executor checks this
  and falls back to sequential steps if not);
- Rule 3 commits after every step: a worktree only contains committed work,
  so everything a group builds on must be committed before it starts;
- the plan is **standard**: small plans stay sequential.

Rules 3 and 6 are settled after Rule 1. Once they are, re-check these
conditions and drop any group that breaks them, telling the user.

Worktrees contain tracked files only: dependencies, `.env` and build output
are missing. If the workers need them to run their own checks, record a
**worktree setup** command (e.g. `npm ci`) for the brief, or suggest listing
those files in a `.worktreeinclude` at the repo root (gitignore syntax;
Claude Code copies matching ignored files into new worktrees). The main
session validates each step after bringing it back (Rule 2), in the main
working tree, so validation itself needs nothing extra.

Record the groups explicitly in Rule 1, in plan order, e.g.
"Parallel groups: [2, 3, 4]. Worktree setup: `npm ci`." — the executor must
not work out groups on its own. Steps not in a group run sequentially, as
usual. Parallel groups save time, not tokens.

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
passes along with the suite. With parallel groups (Rule 1), the worktree setup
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
the project defaults file (§ 1) defines it: then confirm it in the combined
question. Recommend "versioned" unless the project ignores `.claude/` or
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
  (Rule 1) runs on the session's model; `/agentic-workflow:orchestrate`
  still plans and verifies on its own model and effort, and only its
  delegated subagents follow the step's tier.

Alternatives to offer when they fit: `light` on `haiku` for very mechanical
work; everything on `balanced`; `strong` as the default for a codebase that
is large or unfamiliar.

## 9. Fixed rule — Failure handling

Not asked, but always written in the plan (the user may edit it): if the same
validation failure happens twice on a step, the executor stops, records the
blocker in the progress log, and reports it to the user instead of trying a
third variant. A decision the plan doesn't cover is also a reason to stop and
ask, and the answer is recorded in the plan's Decisions section.
