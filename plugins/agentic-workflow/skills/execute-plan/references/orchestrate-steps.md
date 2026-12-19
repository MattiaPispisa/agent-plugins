# Orchestrate steps

Read by `execute-plan` `SKILL.md` § 2 when any remaining step has Mode
`/agentic-workflow:orchestrate`; applies to `SKILL.md` § 3 points 1 and 2.

**Invoke** (point 1): invoke the `agentic-workflow:orchestrate` skill with the
plan path and the step number (e.g. `.claude/plans/x.md step 3`). Subagents
can't spawn subagents, so this runs in the main session.

**Validate** (point 2): if the step ran via `/agentic-workflow:orchestrate` in
this session, its verification already covers what it ran (its § 4 check of
the red evidence counts; don't ask for it again in its report; if it reports
the red evidence missing, stop and ask as in the execute-plan section of
`PLUGIN_ROOT/references/test-first.md`) — only run remaining rule 2 checks it
did not cover.
