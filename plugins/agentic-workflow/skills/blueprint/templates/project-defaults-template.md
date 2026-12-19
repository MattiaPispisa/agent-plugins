# agentic-workflow project defaults

<!--
Project defaults for the execution rules of agentic-workflow plans.
Place this file at `.claude/agentic-workflow.md` in the project root.

Only /agentic-workflow:blueprint reads it, when it writes a plan: it proposes
these values as the defaults and copies the agreed values into each plan.
Plans never point to this file, so changing it does not change existing plans.

Each section is free text. An absent or empty section means the rule is not
defined here, and blueprint asks about it as usual. Write project-level rules
only: no step numbers, parallel groups or per-step checkpoints.
-->

## Agent management

<!-- Example: Spawn agentic-workflow:worker for each step; the main session
only validates. Offer parallel groups when possible. -->

## Step validation

<!-- Example: Tests written for the step, then `npm test` and `npm run lint`,
run by the main session. -->

## Next step

<!-- Example: One commit per step, Conventional Commits message. -->

## Final validation

<!-- Example: `npm test`, `npm run lint`, `npm run build` on the whole
project, then re-read the goal against the result. -->

## Plan file in git

<!-- Example: Versioned with the work. -->

## Complex or delicate steps

<!-- A policy, never step numbers. Example: Always run auth and database
migration steps via /agentic-workflow:orchestrate; human checkpoint after
data migrations. -->

## Model tiers

<!-- Example (the plugin's defaults; copy it out of this comment and edit
it if the project prefers other models or efforts):

| Tier | Model | Effort |
| --- | --- | --- |
| `light` | sonnet | low |
| `balanced` | sonnet | medium |
| `strong` | opus | medium |
-->

## Notes

<!-- Optional. Example: CI is slow; prefer local checks during steps. -->
