# Plan: <title>

<!-- Template for small tasks (blueprint Phase 2b). Guidance comments like
     this one are for the author: delete them all. -->

- **Status:** draft <!-- draft | ready | in progress | blocked | done -->
- **Size:** small
- **Created:** <YYYY-MM-DD>
- **Plan file:** `<path of this file>`
- **Execute with:** `/agentic-workflow:execute-plan <path of this file>`

## 1. Goal

<!-- What must be true when the work is done. Observable outcomes, not activities. -->

## 2. Context

<!-- Sources (all verified readable), one line each. -->

### Key facts

<!-- Numbered list K1, K2, ... Only what can't be derived quickly from the
     code or the cited files; cite repo documents by path and section.
     Steps cite these IDs in Refs; never copy their text into a step. -->

- **K1.** <fact>

## 3. Scope

- **In scope:**
- **Out of scope:**

## 4. Decisions

<!-- Doubts resolved with the user, and details settled by default
     ("default" in the Why column). Steps cite these IDs in Refs; never copy
     their text into a step. -->

| # | Question | Decision | Why |
| --- | --- | --- | --- |
| D1 | | | |

## 5. Execution rules

<!-- Agreed with the user in a single question. Write exact commands. -->

1. **Agent management:**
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

<!-- At most 3 steps. Each step is run as execution rule 1 says. A complex
     or delicate step the user kept here by override also gets the Mode and
     Human checkpoint fields of plan-template.md. -->

Steps run in order, one at a time.

### Step 1 — <title>

- **Goal:**
- **Tier:** balanced <!-- light | balanced | strong (strong for orchestrate steps) — see execution rule 7; omit if rule 1 keeps all work in the main session -->
- **Files / areas:**
- **Refs:** <!-- IDs of the Decisions and Key facts this step relies on, e.g. D2, K1; — if none. The executor copies the cited texts in full into the brief, so don't repeat them in Instructions -->
- **Instructions:** <!-- what to do, with exact paths; together with the Refs texts it is a self-contained brief for an agent with no context. Don't copy Decision or Key fact text -->
- **Done when:**
- **Validation:** <!-- rule 2 + anything specific to this step -->

## 7. Progress log

<!-- Updated by the executor after every step. -->

| Step | Status | Commit / ref | Notes |
| --- | --- | --- | --- |
| 1 | todo | | |

<!-- Status: todo | in progress | done | blocked | skipped -->

**Next step:** Step 1 — <title>

### Log

- <YYYY-MM-DD> — Plan written and reviewed; ready to execute.
