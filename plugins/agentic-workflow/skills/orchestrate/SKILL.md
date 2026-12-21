---
name: orchestrate
description: "Runs a task through the full agent tree: plans, delegates to explorer/worker/researcher, then reviews and verifies the result. Use only when the user runs /agentic-workflow:orchestrate or when executing a plan step marked to run via orchestrate (complex or delicate steps); ordinary tasks, even large ones, run without it."
argument-hint: "<task> | <plan-file> step <n>"
model: opus
effort: high
---

Task: $ARGUMENTS

Paths: `ORCHESTRATE_DIR` = `${CLAUDE_SKILL_DIR}`, `PLUGIN_ROOT` =
`${CLAUDE_PLUGIN_ROOT}`. When you pass a path to a subagent or write it in a
plan, expand the prefix to the absolute path.

The frontmatter `model` applies only when the user types
`/agentic-workflow:orchestrate`. When `/agentic-workflow:execute-plan` (or
Claude) invokes this skill, you plan and verify on the session's model (the
frontmatter `effort` may still override the session's effort for the rest
of the turn); only your subagents follow a plan step's Tier.

Go through every section below in order; when one does not apply to this
task, say so in one line and why.

If the task points at a plan file and a step, read
`ORCHESTRATE_DIR/references/plan-step.md` and
`PLUGIN_ROOT/references/step-brief.md` first.

## 0. Load shared context
If `CONTEXT.md` exists at the repo root, read it before planning and reuse
its terms in every subagent brief. If it doesn't exist and this task turns
up non-obvious domain vocabulary, suggest creating one at the end — don't
stop to create it mid-task unless asked.

## 1. Plan (this session)
Decompose the task into subtasks and classify each one:
- read-only exploration across >3 files or an unfamiliar part of the repo → `agentic-workflow:explorer`
- a concrete edit + verification loop (implement + test) → `agentic-workflow:worker`
- an external lookup (docs, API reference, web) → `agentic-workflow:researcher`
- a single, local, well-understood edit → do it yourself (delegating it just
  burns a round trip) — unless the plan's execution rules say the main
  session must not edit, in which case delegate it to
  `agentic-workflow:worker` too

Then pick the strategy: many homogeneous subtasks (the same work on
different items) → parallel delegation, per Use C of
`PLUGIN_ROOT/references/parallel-review.md` (read it now); otherwise
delegate as in § 2.

If there is more than one reasonable overall approach, commit to one: say
which you pick, why, and the concrete failure mode of the one(s) you didn't
pick. On a direct task, decide reversible choices yourself; if a choice is
hard to reverse and the brief doesn't settle it, ask the user before locking
in the plan. On a plan step, pick among approaches within the plan's
Decisions yourself; only a choice the plan should have recorded (as
`ORCHESTRATE_DIR/references/plan-step.md` defines it) is a stop reported to whoever invoked you (§ 3).

## 2. Delegate (subagents)
Dispatch subagent calls. Batch independent explorers and researchers in
parallel, at most 5 at once (the cap in the Common rules of
`PLUGIN_ROOT/references/parallel-review.md`). Before launching workers in
parallel, read that file and follow the conditions of its Use C; otherwise
run workers one after another. Subagents
share no context with you or each other, so every brief must include:
1. The concrete goal and how you'll know it's done.
2. Exact file paths / URLs already known — don't make it rediscover them.
3. What to hand back: a short report, not a narrated log.
4. Boundaries: what is out of scope and which files it may change (for a
   researcher: which sources to prefer).

If the plan (or the task) asks for test-first (red-green), read
`PLUGIN_ROOT/references/test-first.md` now if you haven't. Worker briefs
include the test-first request (not the file) and ask for the red output,
then the green one; the orchestrate section says how to
delegate and how to edit yourself.

When you search yourself, grep first: narrow with `Grep`/`Glob`, then `Read`
only the range that matters.

## 3. Failure handling
When the same failure happens twice, or the fix limit of § 4 is reached,
stop delegating attempts at it. Lay out exactly what was tried and
what failed, then look for the assumption nobody has questioned yet and put
it in the report — not a third variant of what already failed.
- On a plan step: stop as the plan's rule 6 (failure handling) says, but
  record nothing in the plan and don't ask the user. Report the blocker, or
  the open choice, to whoever invoked you (usually `/agentic-workflow:execute-plan`, which
  asks, records and decides how to go on). Say plainly which stop it is:
  fix limit reached, same failure twice, or open choice.
- On a direct task (no plan): report the blocker to the user with those
  specifics. Resolve an open choice a worker reported as in § 1.

## 4. Review and verify (this session)
Do not relay subagent self-reports as-is. Independently check: re-read
changed files, re-run tests/build, or re-verify research claims against
the primary source. This is where you catch a subagent that reported
success incorrectly. If test-first (red-green) was asked, check the evidence as the
orchestrate section of `PLUGIN_ROOT/references/test-first.md` says (read it
now if you haven't), including what to do when red evidence is missing.

If a check fails, send the failure details to the agent type that produced the result
(`agentic-workflow:worker` for code, `agentic-workflow:researcher` for a
research claim, `agentic-workflow:explorer` for an exploration result) with
its original brief (or fix it yourself where § 1 allows), then re-run the
same check. At most 2 fixes per subtask, whatever fails; on a plan step the
limit is per step, unless the plan's rule 6 (failure handling) sets another.
The same failure twice, or a check still failing after the last allowed fix,
goes to § 3. A fix brief does not ask again for red evidence: missing red
evidence is a stop, not a fix.

For delicate results (irreversible or risky) or when the task asks for it,
also run the adversarial verification (Use C of
`PLUGIN_ROOT/references/parallel-review.md`, read it now if you haven't);
you personally check every finding.

## 5. Done check
Before telling the user it's finished, re-read the original ask and check
the result actually satisfies it, not just that it runs. Flag anything
irreversible that wasn't double-checked (deletes, sends, force-pushes, prod
changes). Then report: what was done, verification performed, and any open issues —
no step-by-step narration of how you got there.
