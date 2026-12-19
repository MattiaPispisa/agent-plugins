# Parallel review and exploration

Read by blueprint (Phase 2 for parallel exploration, Phase 6 for the
parallel review of standard plans) and by orchestrate, when they say so.

## Common rules

- Launch all agents of a group in **one message** (several `Agent` calls in
  parallel). At most 8 agents per message; beyond that, work in batches.
- Give each agent a self-contained brief: its angle (or area), what to read,
  and the output schema below to use.
- In blueprint the agents are `agentic-workflow:explorer` (read-only).

## Finding schema (reviews)

One entry per finding:
- `angle`: the reviewer's angle;
- `severity`: `blocker` | `major` | `minor`;
- `location`: plan section or step, or `file:line`;
- `problem`;
- `evidence`: quote or `file:line`;
- `suggested fix`;
- `needs user`: `yes` | `no`.

An agent that finds nothing writes exactly `No findings`.

## Exploration schema (exploration)

- **Answer**: direct answer to each question.
- **Evidence**: `file:line` for every claim.
- **Gaps**: what could not be confirmed.
- **Links to other areas**: calls, imports or data shared with other areas.

## Merge rules

The main session merges; there is no separate merger agent.

Reviews:
1. Merge findings with the same location and the same underlying problem:
   keep the highest severity and note every angle that raised it.
2. Verify each finding against the text before acting; drop those
   disproved.
3. Sort by severity.
4. Findings with `needs user: yes` become blueprint Phase 3 questions
   (Phase 4 for execution rules).

Exploration: merge the answers, resolve contradictions by reading the cited
lines, and list the gaps that remain.

## Use A — blueprint Phase 6, plan review (standard plans)

The parallel review of a plan: three reviewers, one per angle. Each gets
the plan path, its angle and the Finding schema (plus the file noted below
for risks), and reads the plan and the files it cites:
- **executability**: acting as the future executor, walk the steps in
  order: an agent with no context can execute each one (instructions,
  paths, "done when", validation, tier); paths and cited files exist and
  match the plan;
- **risks**: irreversible actions, missing checkpoints, order and
  dependencies, parallel group conditions, failure handling (give this
  reviewer the path of blueprint's `references/execution-rules.md` for the
  parallel group conditions);
- **coverage**: goal and steps match: the whole scope is covered and nothing
  is out of scope; Decisions are reflected in the steps; no contradictions
  between Decisions, rules and steps; concrete model names appear only in
  the tier table.

A round is clean when, after the merge, no finding requires a change.

## Use B — blueprint Phase 2, parallel exploration

When the area touches several independent modules or folders: one explorer
per area, each with the same questions and the Exploration schema, then
merge.

## Use C — orchestrate

<!-- Use C: defined by the orchestrate step (Step 5) -->
