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
- If the plan has a model-tiers execution rule, spawn every subagent with
  the `model` and `effort` that rule maps the step's **Tier** to (no Tier:
  `strong`). When `/agentic-workflow:execute-plan` invokes you, you plan and verify on the
  session's model; the frontmatter `effort` may still override the
  session's effort for the rest of the turn (see `SKILL.md`). A plan with
  no model-tiers rule (or one marked "not used"): pass neither, so the
  agents' own defaults apply.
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

You read the plan, but the subagents don't need to. Each brief contains the
full text of the Decisions and Key facts cited in the step's **Refs**, plus
any Decision recorded later in the plan that affects the step, the plan's
out-of-scope list (Scope section, one line), and the plan path only for a
doubt: tell the subagent to open it only if the brief leaves a doubt, and to
read only the section it needs. If the step's Validation or Instructions cite an execution rule (e.g. "rule 2"), include
that rule's text (e.g. the validation commands). A plan whose
steps have no **Refs** field (written before 1.3.0): put in the brief the decisions and
Key facts that apply, as the plan's step and rules give them.
