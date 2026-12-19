---
name: execute-plan
description: Execute a plan file written by the blueprint skill (default location .claude/plans/), step by step, following the execution rules recorded in the plan itself — subagents per step, validation, what "next step" means, final validation — and keeping the plan's progress log up to date so work can resume at any time. Use when the user asks to execute, run, continue or resume a plan / "esegui il piano" / "riprendi il piano", or names a plan file to carry out.
argument-hint: "[plan-file]"
---

# Execute plan

Plan: $ARGUMENTS

The plan file is the single source of truth: its **Decisions** and
**Execution rules** were agreed with the user and bind you. Your job is to
carry them out faithfully and keep the **Progress log** honest, so that
anyone opening the file — you after a context reset, another session, the
user — knows exactly which step is done and which comes next.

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
   `blocked`, read `${CLAUDE_SKILL_DIR}/references/parallel-groups.md` now;
   the group resumes as its point 5 describes.
4. Check that the repository agrees with the log: the commits or commit
   subjects it records exist (`git log`), and the working tree has no
   unexpected changes (the plan file itself being new or modified is
   expected, and so are worktrees under `.claude/worktrees/`). If they
   disagree, stop and ask the user — don't guess which one is right.
5. Set the status to `in progress` if it isn't already.

## 3. Run each step

For each step, from the next one onwards:

1. **Delegate as the rules say** (execution rule 1). If the step has a
   `before` **human checkpoint**, stop and wait for the user's go-ahead before
   starting. Mark the step `in progress` in the progress log before
   delegating. By default the main session does no work itself:
   - Mode `subagent`: spawn the named agent (`agentic-workflow:worker` if
     available, else a general-purpose one) with a self-contained brief built
     from the step: goal, files, instructions, done-when, validation, the
     decisions that apply, and the path of the plan file for reference. Ask
     for a short report back: what changed, what was run, open issues.
     Spawn it on the step's tier (see **Tier** below).
   - Mode `/agentic-workflow:orchestrate`: invoke the
     `agentic-workflow:orchestrate` skill with the plan path and the step
     number (e.g. `.claude/plans/x.md step 3`). Subagents can't spawn
     subagents, so this runs in the main session.
   - No **Mode** field (small plans): run the step as rule 1 says, on the
     step's tier for any subagent it spawns. A missing **Human checkpoint**
     field means no checkpoint.
   - Steps in a parallel group (rule 1): run the group as *Parallel groups*
     below and `${CLAUDE_SKILL_DIR}/references/parallel-groups.md` describe.
     When that file says to run a step sequentially, run it with the bullets
     above, without `isolation`. Never run steps in parallel otherwise.

   If rule 2 asks for test-first (red-green) for this step (as rule 2 words
   it), every subagent brief for it, whatever the Mode, says so and asks
   for the red output and then the green one in the report. A step you do
   yourself (rule 1) you work red-green too, keeping both outputs as the
   evidence for point 2.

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
   tests pass" is a claim to verify, not evidence. If rule 2 asks for test-first
   (red-green) for this step, a report without the "red" evidence is a
   validation failure (point 3). Check that the red output fails for the
   expected reason (the behaviour or symbol under test is missing, not a
   typo or a broken test setup), that the test exists and that it now passes.
   If the step ran via `/agentic-workflow:orchestrate` in this session, its
   verification already covers what it ran (its § 4 check of the red evidence
   counts; don't ask for it again in its report) — only run remaining rule 2
   checks it did not cover. If the step has an `after` **human checkpoint**, stop after
   validation and wait for the user's go-ahead before committing or moving on.
3. **If validation fails**, send the failure details back to a subagent to fix,
   with the same `model` and `effort` as the step's subagent (none if the plan
   has no model-tiers rule). For missing red evidence, tell it to reproduce
   red on the pre-step state without touching the working tree: in
   `git worktree add --detach <tmp dir> HEAD` (`<tmp dir>` outside the
   repository, e.g. a system temp dir; pre-step if earlier steps are
   committed), prepared like the test environment (worktree setup or
   install command, plus git-ignored files the tests need, e.g. `.env`),
   copy in the step's test files and the fixtures/helpers
   they need, show it fails for the expected reason, then
   `git worktree remove --force <tmp dir>`; green is the normal suite in the
   working tree. If that can't give a meaningful red run (e.g. earlier steps
   uncommitted, setup impossible), stop and ask the user instead of
   retrying. If the same failure happens twice — including
   when `worker` already stopped after hitting the same error twice
   internally — follow rule 6 failure handling: stop, mark the step
   `blocked` in the progress log with what was tried, and report to the user.
4. **Update the progress log and move on** (rules 3 and 5): record the step's
   status, `Commit / ref`, notes worth keeping (decisions made inside the
   reversible margin, caveats), the **Next step** line, and a dated line in
   the Log. Order depends on rule 5:
   - **Versioned plan** (committed with each step): update the progress log
     first — record the commit subject/marker in `Commit / ref` (never try to
     embed a commit's own SHA inside that same commit, and never amend after
     recording a SHA) — then run rule 3 (e.g. commit code and plan together).
   - **Local plan** (not committed): run rule 3 first (e.g. commit the step's
     code), then update the progress log with the resulting commit SHA.
   Don't push, open PRs or touch shared state unless rule 3 says so.

If you hit a decision the plan doesn't cover, stop and ask the user; record
the answer in **Decisions** before continuing. If the plan turns out to be
wrong (a step is impossible or contradicts the code), don't silently rewrite
it: explain, propose the amendment, and apply it only once the user agrees.

### Parallel groups

A parallel group is only one listed as `Parallel groups: [...]` in rule 1.
Any other wording about parallel steps (plans written before 1.1.0): run
those steps sequentially and say so.

When the next step belongs to a parallel group, or a group is `in progress`
or `blocked`, read `${CLAUDE_SKILL_DIR}/references/parallel-groups.md` and
follow it instead of § 3 points 1–4: from its point 1 if all the group's
steps are `todo`, from its point 5 if any is `in progress` or `blocked`.

## 4. Finish

After the last step:
1. Run the **final validation** (rule 4) yourself.
2. Re-read the plan's **Goal** and check the result satisfies it, not just
   that it runs.
3. Set the status to `done`, write the final Log line, and apply rules 3 and 5 to
   this last update.
4. Report: what was done, validation performed with results, and any open
   issues or irreversible actions worth a second look.

If you stop early (blocker, checkpoint, question), the progress log must
already say where things stand before you report.
