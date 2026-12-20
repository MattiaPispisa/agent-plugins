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
  `strong`). You keep your own model and effort for planning and
  verifying. A plan with no model-tiers rule (or one marked "not used"):
  pass neither, so the agents' own defaults apply.
- If the step turns out to need a decision the plan doesn't cover, stop and
  report the fork instead of guessing.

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
