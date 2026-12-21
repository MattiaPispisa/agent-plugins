# Orchestrate a plan step

Read by `orchestrate` `SKILL.md` when the task points at a plan file (for
example one written by the `blueprint` skill under `.claude/plans/`) and a
step of it.

The step is your whole task:
- Read the plan file first. Its **Goal**, **Decisions**, **Key facts** and
  **Execution rules** sections bind you: do not reopen decisions recorded
  there.
- Scope is that single step. Don't start the next one, and don't update the
  plan's progress log or run the "move to next step" rule (commit, push…):
  whoever invoked you (usually `execute-plan`) does that after validating
  your result.
- The step's **Done when** and **Validation** fields are your done check.
- Your subagents' `model` and `effort`: the Tier rule of
  `PLUGIN_ROOT/references/step-brief.md`. Your own: see `SKILL.md`.
- The fix limit (`SKILL.md` § 4) is per step within this invocation: 2 by
  default, or the limit the plan's rule 6 (failure handling) sets. A new
  invocation by `/agentic-workflow:execute-plan` (after an uncovered decision) starts its
  own count.
- A decision the plan doesn't cover, also when a worker reports it: stop as
  the plan's rule 6 (failure handling) says and report it to whoever invoked
  you, without asking the user and without recording anything (`SKILL.md`
  § 3). Choosing how to implement the step within the plan's Decisions, Key
  facts and Scope is planning, not an uncovered decision. It is a stop only
  for a choice the plan should have recorded: it changes the Goal, Scope or
  a Decision, or it is not covered and hard to reverse.

## Subagent briefs for a plan step

You read the plan, but the subagents don't need to. Each subtask brief
(`SKILL.md` § 2 points 1–4) adds the common part of
`PLUGIN_ROOT/references/step-brief.md`, not the whole step's goal,
instructions and done-when.
