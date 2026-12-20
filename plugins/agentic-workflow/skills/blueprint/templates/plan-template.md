# Plan: <title>

<!-- Guidance comments like this one are for the author: delete them all. -->

- **Status:** draft <!-- draft | ready | in progress | blocked | done -->
- **Size:** standard
- **Created:** <YYYY-MM-DD>
- **Plan file:** `<path of this file>`
- **Execute with:** `/agentic-workflow:execute-plan <path of this file>`

## 1. Goal

<!-- What must be true when the work is done. Observable outcomes, not activities. -->

## 2. Context

### Sources (all verified readable)

<!-- Every item the request referred to: path / URL / image, one line on what it is. -->

### Key facts

<!-- Numbered list K1, K2, ... Only what can't be derived quickly from the
     code or the cited files: constraints, current behaviour, glossary terms.
     Cite repo documents by path and section instead of copying them.
     Steps cite these IDs in Refs; never copy their text into a step. -->

- **K1.** <fact>

## 3. Scope

- **In scope:**
- **Out of scope:**

## 4. Decisions

<!-- Every doubt resolved with the user, so nobody reopens it. Steps cite
     these IDs in Refs; never copy their text into a step. -->

| # | Question | Decision | Why |
| --- | --- | --- | --- |
| D1 | | | |

## 5. Execution rules

<!-- Agreed with the user, one question at a time. Write exact commands. -->

1. **Agent management:** <!-- if parallel: "Parallel groups: [2, 3], [5, 6] — each step in its own worktree. Worktree setup: <command | none>" -->
2. **Step validation:**
3. **Next step:**
4. **Final validation:**
5. **Plan file in git:** <!-- versioned with each step commit | local, not committed -->
6. **Failure handling:** a step whose validation fails gets at most 2 fix
   attempts. If the same failure happens twice, or validation still fails
   after the last allowed fix, stop, record the blocker in the progress log and
   report to the user. A decision this plan doesn't cover is also a reason to
   stop and ask; record the answer in Decisions.
7. **Model tiers:** <!-- if rule 1 keeps all work in the main session, write "not used" and drop the table and the Tier fields -->
   every step has a Tier; spawn its subagents with that
   tier's model and effort. A step with no Tier uses `balanced`, or
   `strong` if it runs via `/agentic-workflow:orchestrate`.

   | Tier | Model | Effort |
   | --- | --- | --- |
   | light | sonnet | low |
   | balanced | sonnet | medium |
   | strong | opus | medium |

## 6. Steps

### Step 1 — <title>

- **Goal:**
- **Mode:** subagent (`agentic-workflow:worker`) <!-- or: `/agentic-workflow:orchestrate` — why it is complex/delicate -->
- **Tier:** balanced <!-- light | balanced | strong (strong for orchestrate steps) — see execution rule 7; omit if rule 1 keeps all work in the main session -->
- **Depends on:** — <!-- step numbers -->
- **Files / areas:**
- **Refs:** <!-- IDs of the Decisions and Key facts this step relies on, e.g. D2, K1; — if none. The executor copies the cited texts in full into the brief, so don't repeat them in Instructions -->
- **Instructions:** <!-- what to do, with exact paths; together with the Refs texts it is a self-contained brief for an agent with no context. Don't copy Decision or Key fact text -->
- **Done when:**
- **Validation:** <!-- rule 2 + anything specific to this step -->
- **Human checkpoint:** no <!-- yes: before | after, and why -->

### Step 2 — <title>

<!-- same fields -->

## 7. Progress log

<!-- Updated by the executor after every step. The last line of the table and
     "Next step" must always tell a newcomer exactly where things stand. -->

| Step | Status | Commit / ref | Notes |
| --- | --- | --- | --- |
| 1 | todo | | |
| 2 | todo | | |

<!-- Status: todo | in progress | done | blocked | skipped
     Parallel group (2 to 4 steps; execute-plan runs a larger one of an
     older plan as parts of up to 4, each part counting as a group here):
     all its steps are `in progress` together; the Log records its base
     commit; Notes holds each step's worktree commit,
     branch and path until the worktree is cleaned up; "Next step" names the
     group (e.g. "Steps 2, 3 — parallel group"). -->

**Next step:** Step 1 — <title>

### Log

- <YYYY-MM-DD> — Plan written and reviewed; ready to execute.
