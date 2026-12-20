# Parallel steps in isolated worktrees

Read by blueprint when offering parallel groups: the gate in Rule 1 (Agent
management) of `execution-rules.md`, `SKILL.md` Phase 4, the Agent
management adaptation in `project-defaults.md`, and `small-tasks.md` § 2
Re-sizing. Also read by the risks reviewer of the plan review for the
parallel group conditions. `execution-rules.md`, `project-defaults.md` and
`small-tasks.md` are in this same folder; `SKILL.md` is blueprint's
`SKILL.md`, one level up. Rule numbers are those of `execution-rules.md`
(not of a written plan); each rule is also named by topic.

Parallel workers sharing one working tree overwrite each other's files and
break each other's test runs. So steps run in parallel only in **groups**,
each step in its own git worktree, and the executor brings the results back
one by one.

Propose it only when all of these hold; otherwise don't offer it:
- at least 2 steps are **independent**: neither depends on the other
  (the steps' **Depends on** field) and their **Files / areas** fields don't
  overlap;
- the steps of a group are **consecutive** in plan order: the executor runs
  a whole group when it reaches its first step, so a step between them
  would run late;
- a group has **2 to 4 steps**: each costs a worktree, its setup and an
  integration. Split more independent consecutive steps into consecutive
  groups, e.g. `[2, 3, 4, 5], [6, 7]`; a lone leftover step stays out of
  any group and runs sequentially;
- none of them runs via `/agentic-workflow:orchestrate` (it runs in the main
  session) or has a human checkpoint;
- the project is a git repository with at least one commit, and the
  machine that executes has git 2.38 or later (the executor checks this
  and falls back to sequential steps if not);
- Rule 3 (Next step) commits after every step: a worktree only contains
  committed work, so everything a group builds on must be committed before
  it starts;
- the plan is **standard** (the plan's **Size:** field; Phase 2b of
  blueprint's `SKILL.md`): small plans stay sequential.

Rule 3 (Next step) and Rule 6 (complex or delicate steps) are settled
after Rule 1 (Agent management). Once they are, re-check these conditions
and drop any group that breaks them, telling the user.

Worktrees contain tracked files only: dependencies, `.env` and build output
are missing. If the workers need them to run their own checks, record a
**worktree setup** command (e.g. `npm ci`) for the brief, or suggest listing
those files in a `.worktreeinclude` at the repo root (gitignore syntax;
Claude Code copies matching ignored files into new worktrees). The main
session validates each step after bringing it back (Rule 2, Step
validation), in the main working tree, so validation itself needs nothing
extra.

Record the groups explicitly in the plan's Rule 1 (Agent management), in
plan order, e.g. "Parallel groups: [2, 3, 4]. Worktree setup: `npm ci`." —
the executor must not work out groups on its own. Steps not in a group run
sequentially, as usual. Parallel groups save time, not tokens.
