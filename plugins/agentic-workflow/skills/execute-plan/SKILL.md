---
name: execute-plan
description: Executes a plan file written by /agentic-workflow:blueprint (default location .claude/plans/) step by step, following the execution rules recorded in the plan — subagents per step, validation, next step, final validation — and keeps the plan's progress log up to date so work can resume at any time.
argument-hint: "[plan-file]"
disable-model-invocation: true
---

# Execute plan

Plan: $ARGUMENTS

Paths: `EXECUTE_PLAN_DIR` = `${CLAUDE_SKILL_DIR}`, `PLUGIN_ROOT` =
`${CLAUDE_PLUGIN_ROOT}`. When you pass a path to a subagent or write it in a
plan, expand the prefix to the absolute path.

The plan file is the single source of truth: its **Decisions** and
**Execution rules** were agreed with the user and bind you. Your job is to
carry them out faithfully and keep the **Progress log** honest, so that
anyone opening the file — you after a context reset, another session, the
user — knows exactly which step is done and which comes next.

Two rules hold for the whole run:
- **A decision the plan doesn't cover** — one you meet, or one a worker or
  orchestrate stopped on and reported. First check whether the plan already
  settles it: if a Decision or Key fact does (e.g. missing from the step's
  Refs), add its ID to the Refs and say so in a Log line (bookkeeping, not
  an amendment), without asking; if it is an implementation choice within
  the brief, the new brief tells the subagent to make it (or you make it,
  when rule 1 has the main session do the work). Only otherwise the plan's
  rule 6 (failure handling) applies: stop and ask the user, record the
  answer in **Decisions** and add its ID to the **Refs** of every remaining
  step it affects, so their briefs carry it. In every case, run the step
  again as rule 1 says,
  with the updated brief: a new subagent, a new orchestrate invocation for a
  step with Mode `/agentic-workflow:orchestrate`, or the main session itself
  when rule 1 has it do the work. Say (or, for the main session, decide)
  which of the step's partial changes are in the working tree and whether
  to keep or undo them, as the answer implies. This re-run is not a fix
  attempt (§ 3 point 3), nor is a fix subagent that stopped on such a
  decision; fixes already spent on the step still count. For a step whose
  rule 2 asks for test-first (red-green), undo the partial changes so the
  red evidence stays meaningful. If the subagent stops again on the same
  choice after that, stop and ask the user.
- **Before any stop** (blocker, checkpoint, question), the progress log
  already says where things stand.

## 1. Find the plan

- If a path was given, use it.
- Otherwise list `.claude/plans/*.md` whose status is not `done`. One → use
  it (say which). Several → ask the user which one. None → say so and stop.

## 2. Orient before acting

1. Read the whole plan.
2. If the status is `draft`, or the plan still has unresolved placeholders,
   stop: it isn't ready — suggest finishing it with
   `/agentic-workflow:blueprint`.
3. From the **Progress log**, find the next step (first one not `done` or
   `skipped`). If a step is `in progress` or `blocked`, find out why from the
   log before going on. If a parallel group is left `in progress` or
   `blocked`, read `EXECUTE_PLAN_DIR/references/parallel-groups.md` now;
   the group resumes as its point 5 describes. A group declared with one
   step, or a part of a single step, resumes as *Parallel groups* in § 3
   says.
4. Check that the repository agrees with the log: the commits or commit
   subjects it records exist (`git log`), and the working tree has no
   unexpected changes (the plan file itself being new or modified is
   expected, and so are worktrees under `.claude/worktrees/`). If they
   disagree, stop and ask the user — don't guess which one is right.
5. Set the status to `in progress` if it isn't already.
6. Load what the remaining steps need:
   - if rule 2 asks for test-first (red-green) for any remaining step, read
     `PLUGIN_ROOT/references/test-first.md` now;
   - if any remaining step has Mode `/agentic-workflow:orchestrate`, read
     `EXECUTE_PLAN_DIR/references/orchestrate-steps.md` now.

## 3. Run each step

For each step, from the next one onwards:

1. **Delegate as the rules say** (execution rule 1). If the step has a
   `before` **human checkpoint**, stop and wait for the user's go-ahead before
   starting. Mark the step `in progress` in the progress log before
   delegating. By default the main session does no work itself:
   - Mode `subagent`: spawn the named agent (`agentic-workflow:worker` if
     available, else a general-purpose one) with the step brief (below).
   - Mode `/agentic-workflow:orchestrate`: follow
     `EXECUTE_PLAN_DIR/references/orchestrate-steps.md` (invoke, what its
     verification covers, and its stops and failures for point 3; read it
     now if you haven't).
   - No **Mode** field (small plans): run the step as rule 1 says; any
     subagent it spawns gets the step brief (below). A missing **Human
     checkpoint** field means no checkpoint.
   - Steps in a parallel group (rule 1): run the group as *Parallel groups*
     below and `EXECUTE_PLAN_DIR/references/parallel-groups.md` describe.
     When that file says to run a step sequentially, run it with the bullets
     above, without `isolation`. Never run steps in parallel otherwise.

   **Step brief** (any subagent spawned for a step): self-contained, built
   from the step: goal, files, instructions, done-when, validation, and the
   full text of the Decisions and Key facts cited in its **Refs**, including
   IDs added during execution (a plan without Refs: the decisions and Key
   facts that apply), and the plan's out-of-scope list (Scope section, one
   line). If the step's Validation or Instructions cite an
   execution rule (e.g. "rule 2"), include that rule's text (e.g. the
   validation commands). Pass the plan path with the rule
   "open it only if the brief leaves a doubt, and read only the section you
   need (usually Decisions)". Ask for a short report back: what changed, what
   was run, open issues. Spawn it on the step's tier (see **Tier** below).

   If rule 2 asks for test-first (red-green) for this step, follow the
   execute-plan section of `PLUGIN_ROOT/references/test-first.md` for the
   brief (read it now if you haven't).

   **Tier** (rule 7, model tiers): every subagent you spawn for a step —
   including one sent to fix a failed validation — gets the `model` and
   `effort` that the plan's model-tiers rule maps the step's **Tier** to. A
   step with no Tier uses `balanced`, or `strong` if its Mode is
   `/agentic-workflow:orchestrate`. A plan with no model-tiers rule (written
   before it existed, or marked "not used"): pass neither, so the agents'
   own defaults apply. Work the main session does itself runs on the
   session's model.
2. **Validate independently** (rule 2): run the validation commands yourself,
   re-read the changed files, check every "done when" item. A subagent's "all
   tests pass" is a claim to verify, not evidence. If rule 2 asks for
   test-first (red-green) for this step, check the red evidence as the
   execute-plan section of `PLUGIN_ROOT/references/test-first.md` says (read
   it now if you haven't). A step run via orchestrate: see
   `EXECUTE_PLAN_DIR/references/orchestrate-steps.md` (read it now if you haven't).
   If the step has an `after` **human checkpoint**, stop after validation and
   wait for the user's go-ahead before committing or moving on.
3. **If validation fails** and rule 1 has the main session do the work, fix
   the step yourself (that counts as a fix attempt). Otherwise send the
   failure details back to a subagent to fix, with the same `model` and
   `effort` as the step's subagent (none if the plan has no model-tiers
   rule; missing red evidence is handled in point 2, not here) and the same brief as point 1 (cited Refs and rule
   text in full, plan path with the same rule), stating that any test-first
   wording in it doesn't apply to this fix: the red evidence was already
   checked in point 2. For a step that ran via orchestrate, build the brief
   from the step as for Mode `subagent` (point 1's brief contents). Validate
   again as in point 2 after each fix.

   A step gets at most 2 fix attempts, whatever fails: a fix subagent, or a
   fix the main session makes when rule 1 has it do the work. That is the
   default: if the plan's rule 6 (failure handling) sets another limit, use
   that one (plans written before 1.4.0 set none, so the default applies).
   Record each fix attempt spent in the step's **Notes** of the progress log
   as it happens, so the count survives a stop or a new session. When the
   user says the blocker of a `blocked` step is resolved (a change or an
   answer, not just a new run; record it in the Log) and the run resumes,
   the step's count starts again (an uncovered decision answered mid-step does
   not reset it, per the intro).
   Apply rule 6 (failure handling) as soon as the same failure happens twice
   (including when `agentic-workflow:worker` stopped after hitting the same error twice
   internally), or validation still fails after the last allowed fix, or
   orchestrate stopped at its own fix limit or on the same failure twice
   (then send no fix of your own; for orchestrate steps see
   `EXECUTE_PLAN_DIR/references/orchestrate-steps.md`). Here that means:
   mark the step `blocked` in the progress log with what was tried, then
   report to the user.
4. **Update the progress log and move on** (rules 3 and 5): record the step's
   status, `Commit / ref`, notes worth keeping (caveats), the **Next step**
   line, and a dated line in the Log. Order depends on rule 5:
   - **Versioned plan** (committed with each step): update the progress log
     first — record the commit subject/marker in `Commit / ref` (never try to
     embed a commit's own SHA inside that same commit, and never amend after
     recording a SHA) — then run rule 3 (e.g. commit code and plan together).
   - **Local plan** (not committed): run rule 3 first (e.g. commit the step's
     code), then update the progress log with the resulting commit SHA.
   Don't push, open PRs or touch shared state unless rule 3 says so.

If the plan turns out to be wrong (a step is impossible or contradicts the
code), don't silently rewrite it: explain, propose the amendment, and apply
it only once the user agrees. When you apply an amendment, add its ID to the
**Refs** of every remaining step it affects, so their briefs carry it.

### Parallel groups

A parallel group is only one listed as `Parallel groups: [...]` in rule 1.
Any other wording about parallel steps (plans written before 1.1.0): run
those steps sequentially and say so.

A group of more than 4 steps runs as consecutive parts of 4 steps, in plan
order, the last possibly smaller, split as
`EXECUTE_PLAN_DIR/references/parallel-groups.md` says; each part is then a
group. A single step with no split line for its group in the Log but a
base line for its whole group (left by `execute-plan` 1.3.0: a part of a
run started before the split, or a one-step group; unnamed base lines:
see that file) resumes with that file's point 5.
Otherwise a group declared with one step, and any part of a single step,
run with § 3 points 1–4 (`todo`, `in progress` or `blocked` alike),
without `isolation` and without reading that file. For the other groups,
take the one containing the next step, read that file and follow it
instead of § 3 points 1–4: from its point 1 if all the group's steps are
`todo`, from its point 5 otherwise (any step `in progress`, `blocked` or
already `done`).

## 4. Finish

After the last step:
1. Run the **final validation** (rule 4) yourself.
2. Re-read the plan's **Goal** and check the result satisfies it, not just
   that it runs.
3. Set the status to `done`, write the final Log line, and apply rules 3 and 5 to
   this last update.
4. Report: what was done, validation performed with results, and any open
   issues or irreversible actions worth a second look.
