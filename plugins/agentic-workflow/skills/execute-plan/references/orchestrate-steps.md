# Orchestrate steps

Read by `execute-plan` `SKILL.md` § 2 when any remaining step has Mode
`/agentic-workflow:orchestrate`; applies to `SKILL.md` § 3 points 1, 2
and 3.

**Invoke** (point 1): invoke the `agentic-workflow:orchestrate` skill with the
plan path and the step number (e.g. `.claude/plans/x.md step 3`). Subagents
can't spawn subagents, so this runs in the main session.

**Validate** (point 2): if the step ran via `/agentic-workflow:orchestrate` in
this session, its verification already covers what it ran (its § 4 check of
the red evidence counts; don't ask for it again in its report; if it reports
the red evidence missing, stop and ask as in the execute-plan section of
`PLUGIN_ROOT/references/test-first.md`) — only run remaining rule 2 checks it
did not cover.

**Stops and failures** (point 3): each level has its own fix limit, never a
shared count.
- Orchestrate stopped at its own fix limit, or on the same failure twice:
  apply rule 6 (failure handling) at once, as `SKILL.md` § 3 point 3c says;
  send no fix of your own.
- Orchestrate reported success, but a rule 2 check it did not cover fails:
  an ordinary point 3 failure, with point 3b's fix limit.
- Orchestrate reports a choice the plan doesn't cover: follow the
  uncovered-decision rule at the top of `SKILL.md` (ask, record, invoke
  orchestrate again for the step). That invocation is not a fix attempt and
  starts with orchestrate's own fix limit.
