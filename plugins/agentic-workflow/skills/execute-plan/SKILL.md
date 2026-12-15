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
   log before going on. A parallel group left `in progress` or `blocked`
   resumes as *Parallel groups* point 5 describes.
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
     below describes. When that section says to run a step sequentially,
     run it with the bullets above, without `isolation`. Never run steps in
     parallel otherwise.

   **Tier** (rule 7, model tiers): every subagent you spawn for a step —
   including one sent to fix a failed validation — gets the `model` and
   `effort` that the plan's model-tiers rule maps the step's **Tier** to. A
   step with no Tier uses `balanced`, or `strong` if its Mode is
   `/agentic-workflow:orchestrate`. A plan with no model-tiers rule (written
   before it existed, or marked "not used"): pass neither, so the agents'
   own defaults apply. Work the main session does itself runs on the
   session's model.
2. **Validate independently** (rule 2): run the validation commands yourself,
   re-read the changed files, check every "done when" item. A subagent's
   "all tests pass" is a claim to verify, not evidence. If the step ran via
   `/agentic-workflow:orchestrate` in this session, its verification already
   covers what it ran — only run remaining rule 2 checks it did not cover. If
   the step has an `after` **human checkpoint**, stop after validation and
   wait for the user's go-ahead before committing or moving on.
3. **If validation fails**, send the failure details back to a subagent to
   fix, with the same `model` and `effort` as the step's subagent (none if
   the plan has no model-tiers rule). If the same failure happens twice —
   including when `worker` already stopped after hitting the same error
   twice internally — follow rule 6 failure handling: stop, mark the step
   `blocked` in the progress log with what was tried, and report to the
   user.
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

When the next step belongs to a parallel group, run the group this way
instead of § 3 points 1–4: from point 1 if all its steps are `todo`, from
point 5 if any is `in progress` or `blocked`.

1. **Start.**
   - Check `git version` is 2.38 or later (`git merge-tree --write-tree`
     needs it). If not, say so and run the group's steps sequentially.
   - Note your own checkout, `git rev-parse --show-toplevel` (`<main>`).
   - If `git check-ignore -q .claude/worktrees/` fails, add
     `.claude/worktrees/` to the file `git rev-parse --git-path
     info/exclude` prints, so worktrees are never committed as embedded
     repositories.
   - `git status --porcelain --untracked-files=all` must list nothing but
     the plan file. If it lists anything else, stop and ask the user; don't
     commit, stash or discard it yourself.
   - Note the base, `git rev-parse HEAD`, in a Log line. Mark every step of
     the group `in progress`, and set **Next step** to the group.
2. **Spawn** one subagent per step, all in the same message, each with
   `isolation: "worktree"` and the step's tier. Besides the usual brief, tell
   it to:
   - first check it is in its own worktree: `git rev-parse --git-dir` must
     differ from `git rev-parse --git-common-dir`, and
     `git rev-parse --show-toplevel` must differ from `<main>`. Otherwise,
     run nothing else and report it;
   - read every path in the brief as relative to the repository root, and
     work only inside its worktree, never under `<main>`. The one exception:
     the plan file is at `<main>/<plan path>` — read it there if needed,
     never edit it;
   - run `git reset --hard <base>` and check that `git rev-parse HEAD`
     prints `<base>` (a new worktree may start from the default branch);
   - run the plan's worktree setup command, if any;
   - touch only the step's **Files / areas**;
   - when done, commit its work in the worktree as a **single** commit on
     top of `<base>`, and report the commit (`git rev-parse HEAD`), the
     branch (`git branch --show-current`, may be empty) and the worktree
     path (`git rev-parse --show-toplevel`) along with the usual report.

   Record each step's commit, branch and path in its **Notes** as soon as
   it is reported.
3. **Integrate one step at a time, in plan order**, once all have reported.
   For each step, with `<ref>` the commit recorded in its Notes:
   1. **Worker stopped** — it reported a decision the plan doesn't cover,
      or stopped after the same error twice: don't re-run it. Handle it as
      in the sequential flow (§ 3 point 3 failure handling, or stop and ask
      for an uncovered decision).
      **No work to bring back** — the worker reported it wasn't in its own
      worktree, `<ref>` doesn't exist, or `git rev-parse <ref>~1` is not
      `<base>` (no commit, more than one, or not started from the base —
      merging it could bring unrelated commits): go to point 3.4.
   2. **Check** that it merges cleanly without touching the working tree:
      `git merge-tree --write-tree HEAD <ref>`. Exit code 0 = clean, 1 =
      conflict; any other code: stop and report it.
   3. **Clean:** `git merge --squash --ff <ref>` (`--ff` overrides a
      `merge.ff=only` setting); if it fails, stop and report it — don't try
      another merge command. Then validate the step (§ 3 point 2) in the
      main working tree, handle failures (§ 3 point 3, now
      sequentially in the main working tree), and update the progress log
      and apply rules 3 and 5 (§ 3 point 4).
   4. **Conflict, or no work to bring back:** don't resolve it by guessing.
      Run that step again sequentially, on top of what is already
      integrated, with § 3 points 1–4. If it fails the same way again,
      follow rule 6 failure handling.
4. **Clean up** each worktree once its step is committed or re-run — only a
   path under `<main>/.claude/worktrees/` reported by a worker that was in
   its own worktree, never `<main>` itself: run `git worktree unlock <path>`
   if it is locked, `git worktree remove --force <path>`, then
   `git branch -D <branch>` if a branch was reported. Skip a path that is
   no longer a worktree (`git worktree list`). Then replace the worktree
   details in the step's Notes with `worktree removed`.
5. **Resume after an interruption.**
   - Changes left by an interrupted integration (a squash not yet
     committed) show up in the orient check: stop and ask, as it says.
   - Go through the group in plan order from its first step not `done`,
     whether `in progress` or `blocked` (a `blocked` one only once the user
     has resolved it). For each: if `git log` already has the step's commit
     (a local plan commits before logging), mark it `done`; else if the
     commit in its Notes still exists and has the worker's work, integrate
     it (point 3, with the base from the Log); otherwise run the step again
     sequentially.
   - Steps already `done` whose Notes still record a worktree: clean it up
     (point 4).
   - Worktrees under `.claude/worktrees/` that no step's Notes records (a
     worker that never reported): list them to the user, don't delete them.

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
