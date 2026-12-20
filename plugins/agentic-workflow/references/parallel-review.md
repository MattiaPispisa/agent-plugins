# Parallel review and exploration

Read by blueprint (Phase 2 for parallel exploration, Phase 6 for the
parallel review of standard plans) and by orchestrate (Use C), when they
say so. Paths in this file are relative to the plugin root (the parent of
this file's `references/` folder).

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

The parallel review of a plan. Round 1: three reviewers, one per angle.
Each gets the plan path, its angle and the Finding schema (plus the files noted below
for risks), and reads the plan and the files it cites:
- **executability**: acting as the future executor, walk the steps in
  order: an agent with no context can execute each one (instructions,
  paths, "done when", validation, tier); paths and cited files exist and
  match the plan; every Decision and Key fact ID cited in a step's Refs
  exists;
- **risks**: irreversible actions, missing checkpoints, order and
  dependencies, parallel group conditions, failure handling (the caller
  passes this reviewer the paths of blueprint's
  `skills/blueprint/references/execution-rules.md` for the rule definitions,
  plus `skills/blueprint/references/parallel-steps.md` for the parallel group
  conditions only when the plan's Rule 1 records parallel groups);
- **coverage**: goal and steps match: the whole scope is covered and nothing
  is out of scope; Decisions are reflected in the steps; no contradictions
  between Decisions, rules and steps; every step's Refs cite all the
  Decisions and Key facts its Instructions rely on; concrete model names
  appear only in the tier table.

From round 2 (delta review): one reviewer instead of three. The caller
passes a single `agentic-workflow:explorer` the plan path, the list of
sections changed since the last round with the reason for each change (the
list also includes every section affected by a change elsewhere, even if
its own text did not change: steps whose Refs cite a changed ID, and steps
affected by a changed execution rule, e.g. a parallel group added in Rule 1
or a tier renamed in Rule 7, or by changed dependencies; it also names
sections or IDs removed since the last round and the steps that relied on
them), the three angles above, the Finding schema and the risks-angle files
(`skills/blueprint/references/execution-rules.md`, plus
`skills/blueprint/references/parallel-steps.md` when the plan's Rule 1
records parallel groups at this round, even if round 1 had none), all as
absolute paths. It reviews only the changed
sections and their consistency with the rest of the plan. It covers all three
angles and tags each finding with the one angle it belongs to, so the Finding
schema and the Merge rules apply unchanged.

A round is clean when, after the merge, no finding requires a change.

From round 2 the delta review runs only if the fixes made since the last
fresh review (the self review's included) changed the structure: anything
that changes what a step, Decision, Key fact, execution rule, parallel
group or dependency says (the sections listed above). A fix is
wording-only when it only rewords text without changing what it says: no
step field (Mode, Tier, Refs, Depends on, Human checkpoint, instructions,
paths, commands, "done when", validation), Decision, Key fact, execution
rule, parallel group or dependency says anything different; anything else
is structural.
Wording-only fixes are checked by the self review, with no delta review. A
round whose fixes are all wording-only closes the loop, once the self
review has checked them and if no finding still needs the user's input
(those go back to Phase 3, as blueprint Phase 6 point 3 says): a second
clean exit next to the definition above.

## Use B — blueprint Phase 2, parallel exploration

When the area touches several independent modules or folders: one explorer
per area, each with the same questions and the Exploration schema, then
merge.

## Use C — orchestrate

- **Parallel delegation:** when there are **≥ 5 homogeneous subtasks**
  (same kind of work on different items, e.g. the same check on many
  files), delegate them in parallel with the same brief template and the
  same output schema, in batches of at most 8 agents per message.
  `agentic-workflow:explorer` and `agentic-workflow:researcher` run in
  parallel without the worker conditions below (the 8-per-message cap
  still applies). `agentic-workflow:worker` runs in parallel only if their
  files are disjoint **and** the brief forbids tests, builds and commands
  that write shared state (only checks limited to their own files, e.g.
  linting that file) and limits each worker to its listed files (if it
  needs to change any other file, it stops and reports instead); the main
  session runs the full suite once in orchestrate § 4. Otherwise delegate
  workers one after another.
- **Adversarial verification:** for delicate results (irreversible or
  risky, as in Rule 6 of `skills/blueprint/references/execution-rules.md`)
  or when the task asks for it: 2–3 read-only `agentic-workflow:explorer`
  agents, each with one angle (correctness, edge cases, regressions), try
  to refute the result and report in the Finding schema; merge per the
  Merge rules. In orchestrate a finding with `needs user: yes` is not a
  blueprint question: stop and report the fork to whoever invoked
  `/agentic-workflow:orchestrate` (the user, or
  `/agentic-workflow:execute-plan` for a plan step). It adds to the main
  session's own verification in orchestrate § 4, never replaces it.
- On a plan step whose plan has a model-tiers rule, all these agents get
  the `model` and `effort` of the step's tier; otherwise pass neither.
