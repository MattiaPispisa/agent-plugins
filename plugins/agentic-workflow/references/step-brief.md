# Step brief

Read by `execute-plan` for every subagent it spawns for a step (fix
subagents included), and by `orchestrate` for the subagents of a plan step.
Rule numbers are the written plan's (rule 7 = model tiers).

## Brief

**Common part** (both skills). Every brief for a plan step carries:
- the full text of the Decisions and Key facts cited in the step's
  **Refs** (including IDs added during execution), plus any Decision
  recorded later in the plan that affects the step. A plan whose steps
  have no **Refs** field: the decisions and Key facts that apply, as the
  plan's step and rules give them;
- the plan's out-of-scope list (Scope section, one line);
- the text of every execution rule the step's Validation or Instructions
  cite (e.g. "rule 2" → its validation commands);
- the plan path, with the rule "open it only if the brief leaves a doubt,
  and read only the section you need (usually Decisions)".

**execute-plan only.** The brief is self-contained, built from the whole
step: goal, files, instructions, done-when, validation, plus the common
part. Ask for a short report back: what changed, what was run, open issues.

Orchestrate's subagents get instead the subtask briefs of `orchestrate`
`SKILL.md` § 2 points 1–4 plus the common part only, not the whole step's
goal, instructions and done-when.

## Tier

Every subagent spawned for a plan step (fix subagents, orchestrate's
subagents on the step and the agents of Use C in `parallel-review.md`
included) gets the `model` and `effort` that the plan's rule 7 (model
tiers) maps the step's **Tier** to. A step with no Tier uses `balanced`,
or `strong` if it runs via `/agentic-workflow:orchestrate` (its Mode, or
orchestrate invoked directly on the step, whatever its Mode). A plan with
no model-tiers rule, or one marked "not used": pass neither, so the agents'
own defaults apply. Work the main session does itself runs on the session's
model (for orchestrate's own model, see its `SKILL.md`).
