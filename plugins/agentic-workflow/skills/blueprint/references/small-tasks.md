# Small tasks and size changes

Read by blueprint `SKILL.md` Phase 2b when the task is sized small or the
size changes; it overrides `SKILL.md` Phases 3–7 where it says so.
Paths in this file are relative to the blueprint skill folder (`BLUEPRINT_DIR`
in `SKILL.md`); expand them to absolute paths when you pass them to a
subagent or write them in a plan.

## 1. Override

If the user asks for the other size, switch and record it in
**Decisions**. If they ask for `small` on a task that fails a criterion, say
which one once, then follow their choice — but a complex or delicate step
keeps its safeguards: give it the **Mode** and **Human checkpoint** fields
of `templates/plan-template.md` and settle Rule 6 for it in `SKILL.md`
Phase 4.

## 2. Re-sizing

If a later phase shows that a `small` task fails a criterion
(more steps, a delicate step, an architectural doubt), say so. If you chose
the size, switch to `standard`; if the user chose it, ask whether to switch.
When switching to `standard`:
- keep every answer already given, including the execution rules agreed in
  the single `SKILL.md` Phase 4 question (§ 4);
- ask what `small` skipped:
  - Rule 6, then revisit the tiers of the steps it marks;
  - parallel groups (Rule 1): read `references/parallel-steps.md` now,
    then offer them if at least 2 independent steps would run in
    subagents; if Rule 7 was "not used" and subagents now run steps, settle
    it too;
  - the Decisions marked "default", as `SKILL.md` Phase 3 questions;
- if the plan is already written, move it onto `templates/plan-template.md`,
  adding the fields the small template lacks (Mode, Depends on, Human
  checkpoint).
- the next Phase 6 fresh review starts again at round 1 (the parallel
  review with three reviewers), not a delta review.

## 3. Phase 3 — Clarify

Ask only the doubts whose answer would change the steps. Settle
detail-level doubts with the project's conventions or the obvious default,
and record each in **Decisions** with "default" in the *Why* column, so the
user can see and change them at hand-off.

## 4. Phase 4 — Execution rules

Agree all the rules in **one** question instead of one per rule.
Still look for project-specific defaults as `references/execution-rules.md`
§ 1 describes — the project defaults file first (when
`.claude/agentic-workflow.md` exists, read `references/project-defaults.md`
now): its values are the proposed set, and the question says which come
from the file — then show
the full proposed set in the question (agent
management, step validation with exact commands, next step, final
validation, plan file in git, and model tiers with each step's tier unless
Rule 1 keeps all the work in the main session). Rule 6 is not part of it:
a small task has no complex or delicate steps, except one the user kept by
override (§ 1 Override), for which Rule 6 is asked separately.
Options: confirm them all (recommended), customise some, and the "discuss"
option. On "customise", ask which rules to change and settle only those,
one at a time, as `SKILL.md` Phase 4 describes.

## 5. Phase 6 — Review

In the self review, Decisions marked "default" (small) are not findings
unless they would change the steps: the user reviews them at hand-off.

The fresh review uses a single reviewer instead of the parallel review:
spawn `agentic-workflow:explorer` with only the plan path. Brief it to act
as the future executor, read the plan (and the files it cites), and report
ambiguities, missing information, contradictions, steps it couldn't execute
as written, any cited Decision or Key fact ID that doesn't exist, any step
whose Refs miss something its Instructions rely on, and any concrete model
name outside the tier mapping. Tell it that Decisions marked "default" are
intentional and worth reporting only if they would change the steps. Treat its report as input, not verdict.

Run the self review and the fresh review once. Fix in the plan what needs no new
information and don't review again for those fixes. Run this phase again
only if a finding needed the user's input (back to `SKILL.md` Phase 3 or 4),
since the answer may have changed the steps; the three-round limit of
`SKILL.md` Phase 6 applies. Then set the status to `ready` and go on with
*Save the project defaults* in `SKILL.md`, before Phase 7.
