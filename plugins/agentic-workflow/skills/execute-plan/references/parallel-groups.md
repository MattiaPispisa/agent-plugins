# Parallel groups

Read by `execute-plan` `SKILL.md` § 3 when the next step belongs to a parallel
group of at least 2 steps (after the split below), or such a group is
`in progress` or `blocked`, and for the single steps of rule (c);
followed instead of `SKILL.md` § 3 points 1–4.

**At most 4 steps per group** (the cap in blueprint's
`references/parallel-steps.md`). Run a group of more than 4 steps, in plan
order, as consecutive parts of 4 steps, the last possibly smaller:
`[2, 3, 4, 5, 6, 7]` → `[2, 3, 4, 5]`, `[6, 7]`. Don't change the plan's
rule 1. The first time any part starts or resumes (before point 1's git
check or point 5's first bullet), if the Log has no split line naming
this group and rule (c) doesn't apply, tell the user and write one, e.g.
"Parallel group [2–7] split into [2, 3, 4, 5], [6, 7] (at most 4 steps
per group)". On resume, split it again the same way. From here on,
"group" means each part; parts run one after another, in order. Choose
point 1 or point 5 on the part containing the next step. The last
base line naming no group (`execute-plan` 1.3.0) belongs to the whole
rule 1 group, before any split, that has steps `in progress` or `blocked`
in the progress table (only one group is open at a time): rule (c)
applies to it. If a Log line after it records a step outside that group,
it is an earlier group's base, and the open group has no base line.
- (a) A part of a single step doesn't use this file: it runs, and resumes
  if left `in progress` or `blocked`, as a normal sequential step
  (`SKILL.md` § 3 points 1–4), without `isolation` — unless rule (c)
  applies.
- (b) Each part has its own base: the Log line of point 1 names the part,
  and point 5 uses the base line of the part it resumes.
- (c) A run started before the split — more than 4 of the group's steps
  `in progress`, or one base line for the whole group and no split line
  for it in the Log (`execute-plan` 1.3.0) — resumes whole with point 5
  and that base; don't split it. So does a group declared with one step
  with a base line in the Log (also 1.3.0).
- (d) A part with a `blocked` step stays open until the user resolves it
  and the step is integrated or run again; the next part waits.
- (e) **Next step** names the part, e.g. "Steps 6, 7 — parallel group".

1. **Start.**
   - Check `git version` is 2.38 or later (`git merge-tree --write-tree`
     needs it). If not, say so and run the group's steps sequentially
     (point 5 resumes them the same way).
   - Note your own checkout, `git rev-parse --show-toplevel` (`<main>`).
   - If `git check-ignore -q .claude/worktrees/` fails, add
     `.claude/worktrees/` to the file `git rev-parse --git-path
     info/exclude` prints, so worktrees are never committed as embedded
     repositories.
   - `git status --porcelain --untracked-files=all` must list nothing but
     the plan file. If it lists anything else, stop and ask the user; don't
     commit, stash or discard it yourself.
   - Note the base, `git rev-parse HEAD`, in a Log line naming the group
     (e.g. "Base for parallel group [6, 7]: <sha>"). Mark every step of the
     group `in progress`, and set **Next step** to the group (rule (e)).
2. **Spawn** one subagent per step, all in the same message, each with
   `isolation: "worktree"` and the step's tier. Besides the usual brief
   (`SKILL.md` § 3 point 1), tell it to:
   - first check it is in its own worktree: `git rev-parse --git-dir` must
     differ from `git rev-parse --git-common-dir`, and
     `git rev-parse --show-toplevel` must differ from `<main>`. Otherwise,
     run nothing else and report it;
   - read every path in the brief as relative to the repository root, and
     work only inside its worktree, never under `<main>`. The one exception:
     the plan file is at `<main>/<plan path>`: open it only if the
     brief leaves a doubt, read only the section you need (usually
     Decisions), never edit it;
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
      or stopped after the same error twice: don't re-run it as is. An
      uncovered decision: follow the rule at the top of `SKILL.md`, but in every
      case (the user answered, or that rule settled the choice without
      asking: Decision missing from Refs, or implementation choice) run
      the step again as in point 3.4, without `isolation` — its worktree work is not
      brought back. A stop after the same error twice: `SKILL.md` § 3
      point 3. If the answer affects other steps of the group that already
      ran in their worktrees without it, run those again as in point 3.4
      instead of integrating them. If it affects steps already integrated,
      in this group or an earlier part of the same split group, treat it
      as a plan that turned out wrong
      (`SKILL.md` § 3, paragraph after point 4): explain and propose the
      amendment.
      **No work to bring back** — the worker reported it wasn't in its own
      worktree, `<ref>` doesn't exist, or `git rev-parse <ref>~1` is not
      `<base>` (no commit, more than one, or not started from the base —
      merging it could bring unrelated commits): go to point 3.4.
   2. **Check** that it merges cleanly without touching the working tree:
      `git merge-tree --write-tree HEAD <ref>`. Exit code 0 = clean, 1 =
      conflict; any other code: stop and report it.
   3. **Clean:** `git merge --squash --ff <ref>` (`--ff` overrides a
      `merge.ff=only` setting); if it fails, stop and report it — don't try
      another merge command. Then validate the step (`SKILL.md` § 3
      point 2) in the main working tree, handle failures (`SKILL.md` § 3
      point 3, now sequentially in the main working tree), and update the
      progress log and apply rules 3 and 5 (`SKILL.md` § 3 point 4).
   4. **Conflict, or no work to bring back:** don't resolve it by guessing.
      Run that step again sequentially, on top of what is already
      integrated, with `SKILL.md` § 3 points 1–4; its failures are handled
      by point 3, with its fix limit (no fix was spent before integration).
4. **Clean up** each worktree once its step is committed or re-run — only a
   path under `<main>/.claude/worktrees/` reported by a worker that was in
   its own worktree, never `<main>` itself: run `git worktree unlock <path>`
   if it is locked, `git worktree remove --force <path>`, then
   `git branch -D <branch>` if a branch was reported. Skip a path that is
   no longer a worktree (`git worktree list`). Then replace the worktree
   details in the step's Notes with `worktree removed`.
5. **Resume after an interruption.**
   - If the Log has no base line for this group (it ran sequentially: git
     older than 2.38, or it was never launched in worktrees), resume its
     steps as sequential steps (`SKILL.md` § 3 points 1–4) and skip the
     rest of this point.
   - Changes left by an interrupted integration (a squash not yet
     committed) show up in the orient check (`SKILL.md` § 2 point 4): stop and
     ask, as it says.
   - Go through the group in plan order from its first step not `done`,
     whether `in progress` or `blocked` (a `blocked` one only once the user
     has resolved it). For each: if `git log` already has the step's commit
     (a local plan commits before logging), mark it `done`; else if the
     commit in its Notes still exists and has the worker's work, integrate
     it (point 3, with the group's base line from the Log; for a run
     started before the split, the whole group and its single base, rule
     (c)); otherwise run the step again sequentially.
   - Steps already `done` whose Notes still record a worktree: clean it up
     (point 4).
   - Worktrees under `.claude/worktrees/` that no step's Notes records (a
     worker that never reported): list them to the user, don't delete them.
