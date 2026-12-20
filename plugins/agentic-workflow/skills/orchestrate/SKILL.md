---
name: orchestrate
description: Run a task through the full agent tree — plan (high), delegate to explorer/worker/researcher (medium), review and verify (high). Use when the user runs /agentic-workflow:orchestrate, or when executing a step of a plan file that is marked to run via orchestrate (complex or delicate steps). Do not pick it on your own for ordinary tasks.
argument-hint: "<task> | <plan-file> step <n>"
model: opus
effort: high
---

Task: $ARGUMENTS

Paths: `ORCHESTRATE_DIR` = `${CLAUDE_SKILL_DIR}`, `PLUGIN_ROOT` =
`${CLAUDE_PLUGIN_ROOT}`. When you pass a path to a subagent or write it in a
plan, expand the prefix to the absolute path.

Follow this sequence. Do not skip steps even if a step feels unnecessary for
a small task — say why you're skipping it instead of silently omitting it.

If the task points at a plan file and a step, read
`ORCHESTRATE_DIR/references/plan-step.md` first.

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
`PLUGIN_ROOT/references/parallel-review.md`; otherwise delegate
as in § 2.

If there is more than one reasonable overall approach, commit to one: say
which you pick, why, and the concrete failure mode of the one(s) you didn't
pick. If the choice is hard to reverse and the brief doesn't settle it, ask
the user before locking in the plan.

## 2. Delegate (subagents, medium reasoning)
Dispatch subagent calls. Batch independent ones in parallel; parallel
workers need disjoint files and a brief that forbids tests, builds and
shared-state commands (Use C of `parallel-review.md`), otherwise run them
one after another. For ≥ 5 homogeneous subtasks follow Use C. Subagents
share no context with you or each other, so every brief must include:
1. The concrete goal and how you'll know it's done.
2. Exact file paths / URLs already known — don't make it rediscover them.
3. What to hand back: a short report, not a narrated log.

If the plan (or the task) asks for test-first (red-green), read
`PLUGIN_ROOT/references/test-first.md` now if you haven't. Worker briefs
include the test-first request (not the file) and ask for the red output,
then the green one; the orchestrate section says how to
delegate and how to edit yourself.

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
success incorrectly. If test-first (red-green) was asked, check the evidence as the
orchestrate section of `PLUGIN_ROOT/references/test-first.md` says (read it
now if you haven't), including what to do when red evidence is missing.

For delicate results (irreversible or risky) or when the task asks for it,
also run the adversarial verification (Use C of `parallel-review.md`). It
adds to this step, never replaces it: you personally check every finding
and still re-run tests and build yourself.

## 5. Done check
Before telling the user it's finished, re-read the original ask and check
the result actually satisfies it, not just that it runs. Flag anything
irreversible that wasn't double-checked (deletes, sends, force-pushes, prod
changes). Then report: what was done, verification performed, and any open issues —
no step-by-step narration of how you got there.
