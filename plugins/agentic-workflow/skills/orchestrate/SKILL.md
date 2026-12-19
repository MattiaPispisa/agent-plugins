---
name: orchestrate
description: Run a task through the full agent tree — plan (high), delegate to explorer/worker/researcher (medium), review and verify (high). Use when the user runs /agentic-workflow:orchestrate, or when executing a step of a plan file that is marked to run via orchestrate (complex or delicate steps). Do not pick it on your own for ordinary tasks.
argument-hint: "<task> | <plan-file> step <n>"
model: opus
effort: high
---

Task: $ARGUMENTS

Follow this sequence. Do not skip steps even if a step feels unnecessary for
a small task — say why you're skipping it instead of silently omitting it.

## When the task is a step of a plan file

If the task points at a plan file (for example one written by the
`blueprint` skill under `.claude/plans/`) and a step of it, the step is your
whole task:
- Read the plan file first. Its **Goal**, **Decisions** and **Execution
  rules** sections bind you: do not reopen decisions recorded there.
- Scope is that single step. Don't start the next one, and don't update the
  plan's progress log or run the "move to next step" rule (commit, push…):
  whoever invoked you (usually `execute-plan`) does that after validating
  your result.
- The step's **Done when** and **Validation** fields are your done check.
- If the plan has a model-tiers execution rule, spawn every subagent with
  the `model` and `effort` that rule maps the step's **Tier** to (no Tier:
  `strong`). You keep your own model and effort for planning and
  verifying. A plan with no model-tiers rule (or one marked "not used"):
  pass neither, so the agents' own defaults apply.
- If the step turns out to need a decision the plan doesn't cover, stop and
  report the fork instead of guessing.

## 0. Load shared context
If `CONTEXT.md` exists at the repo root, read it before planning and reuse
its terms in every subagent brief. If it doesn't exist and this task turns
up non-obvious domain vocabulary, suggest creating one at the end — don't
stop to create it mid-task unless asked.

## 1. Plan (this session, high reasoning)
Decompose the task into subtasks and classify each one:
- read-only exploration across >3 files or an unfamiliar part of the repo → `agentic-workflow:explorer`
- a concrete edit + verification loop (implement + test) → `agentic-workflow:worker`
- an external lookup (docs, API reference, web) → `agentic-workflow:researcher`
- a single, local, well-understood edit → do it yourself (delegating it just
  burns a round trip) — unless the plan's execution rules say the main
  session must not edit, in which case delegate it to
  `agentic-workflow:worker` too

Then pick the strategy: **≥ 5 homogeneous subtasks** (same work on
different items) → parallel delegation, per Use C of
`${CLAUDE_PLUGIN_ROOT}/references/parallel-review.md`; otherwise delegate
as in § 2.

If there is more than one reasonable overall approach, commit to one: say
which you pick, why, and the concrete failure mode of the one(s) you didn't
pick. If the choice is hard to reverse and the brief doesn't settle it, ask
the user before locking in the plan.

## 2. Delegate (subagents, medium reasoning)
Dispatch subagent calls. Batch independent ones in parallel; parallel
workers need disjoint files and a brief that forbids tests, builds and
shared-state commands (Use C of the reference above), otherwise run them one
after another. For ≥ 5 homogeneous subtasks follow Use C. Subagents
share no context with you or each other, so every brief must include:
1. The concrete goal and how you'll know it's done.
2. Exact file paths / URLs already known — don't make it rediscover them.
3. What to hand back: a short report, not a narrated log.

If the plan (or the task) asks for test-first (red-green), worker briefs
include it and ask for the red output, then the green one. Such workers
run tests, so delegate them one after another, never as parallel workers
(Use C), even with ≥ 5 homogeneous subtasks. Edits you make yourself in
such a task also go red-green: test first, red, then implement.

When you search yourself, grep first: narrow with `Grep`/`Glob`, then `Read`
only the range that matters.

## 3. Handle failures
If a subagent reports a repeating error (same failure twice), stop
delegating further attempts at it. Lay out exactly what was tried and what
failed, then look for the assumption nobody has questioned yet — not a third
variant of what's already failed twice. If you still can't break it, report
the blocker to the user with those specifics.

## 4. Review and verify (this session, high reasoning)
Do not relay subagent self-reports as-is. Independently check: re-read
changed files, re-run tests/build, or re-verify research claims against
the primary source. This is where you catch a subagent that reported
success incorrectly. If test-first (red-green) was asked, check the red
output in the report (it fails for the expected reason: the behaviour
or symbol under test is missing, not a typo or a broken test setup), that
the test exists, and that it now passes. If a report lacks red evidence,
don't ask for it in the same tree (the implementation is there): stop and
report it to whoever invoked this skill (the user, or
`/agentic-workflow:execute-plan` for a plan step).

For delicate results (irreversible or risky) or when the task asks for it,
also run the adversarial verification (Use C of the reference above). It
adds to this step, never replaces it: you personally check every finding
and still re-run tests and build yourself.

## 5. Done check
Before telling the user it's finished, re-read the original ask and check
the result actually satisfies it, not just that it runs. Flag anything
irreversible that wasn't double-checked (deletes, sends, force-pushes, prod
changes). Then report: what was done, verification performed, and any open issues —
no step-by-step narration of how you got there.
