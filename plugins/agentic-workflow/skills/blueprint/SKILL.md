---
name: blueprint
description: >-
  Turn context and a goal into an agreed, executable Markdown plan under
  .claude/plans/. Verifies all referenced context is readable, sizes the
  task to scale the procedure, resolves doubts one question at a time,
  agrees execution rules, and refines the plan before hand-off. Plans only;
  execution is handled by /agentic-workflow:execute-plan.
argument-hint: "<context + goal>"
disable-model-invocation: true
---

# Blueprint

Request: $ARGUMENTS

Paths: `BLUEPRINT_DIR` = `${CLAUDE_SKILL_DIR}`, `PLUGIN_ROOT` =
`${CLAUDE_PLUGIN_ROOT}`. When you pass a path to a subagent or write it in a
plan, expand the prefix to the absolute path.

Your output is **one plan file** that a fresh session with no memory of this
conversation can execute step by step. You do not execute the work here: no
code edits outside the plan file, no commits of the work itself. Sole
exception: `.claude/agentic-workflow.md`, once the user agrees (*Save the
project defaults*).

Why this shape: every later step is run by agents that start cold. Anything
that lives only in this conversation — an answer the user gave, a constraint
you inferred, the reason behind a choice — is lost unless it is in the file.
So the plan is the single source of truth, and the questions you ask now are
cheaper than a wrong step later.

Write this skill's questions and the plan in the language the user wrote the
request in.

Work through the phases in order. Phases 3–6 form a loop; don't leave it while
doubts remain. Phase 2b sizes the task: a `small` task follows
`BLUEPRINT_DIR/references/small-tasks.md` where it differs, and uses a
shorter plan template; everything else is the same for both sizes.

## Phase 0 — Gate: context and goal

Gather the request from the Request line above and, when it is empty or refers
back to the chat, the conversation so far. It must contain at least:
- a **goal**: what should be true when the work is done;
- a **context**: what the work is about — text, files, folders, images, links,
  issues, docs, or an explicit pointer such as "the current repo, module X".

No fixed labels are required; recognise them by meaning. Everything relevant
from the chat must still be captured in the plan file, because later sessions
start cold. If either part is missing or too vague to plan from (e.g.
"improve the app"), **stop immediately**: say which part is missing, give one
short example of a request that would work, and wait. Don't explore the repo
to guess a goal the user didn't state.

## Phase 1 — Gate: every piece of context is reachable

List every item of context the request refers to, then actually open each one
with the right tool — read the file, view the image, list the folder, fetch
the URL, read the issue/PR with `gh api`, call the MCP resource. "I could
probably open it" doesn't count.

If **any** item can't be read (an image you can't see, a path that doesn't
exist, a link behind a login, a missing attachment, a tool you don't have),
**stop immediately** before analysing anything. Report a short table:

| Item | Reachable | Problem / how to fix |
| --- | --- | --- |

and wait for the user. Don't plan on partial context and don't decide on
their behalf that a missing item "probably doesn't matter": a plan built on
a context the user thinks you saw is worse than no plan.

## Phase 2 — Understand

Build a real understanding of both the context and the request before asking
anything:
- Read `CLAUDE.md` and `CONTEXT.md` (glossary) at the repo root if present,
  and reuse their terms.
- Explore the relevant code grep-first (narrow with Grep/Glob, read only what
  matters). For a large or unfamiliar area, delegate exploration to
  the `agentic-workflow:explorer` subagent; for external docs, to
  `agentic-workflow:researcher`. Give them self-contained briefs. When the
  area touches several independent modules or folders, run the parallel
  exploration of `PLUGIN_ROOT/references/parallel-review.md`
  (Use B) instead of a single explorer.
- Work out what "done" means, what is in and out of scope, the constraints,
  and the risks.

Every fact you can verify yourself is not a question for the user.

## Phase 2b — Size the task

Match the amount of procedure to the task.

**Trivial tasks first.** If the whole task is one obvious edit with no
doubts — something the user could simply ask for — a plan file may cost more
than the work. Say so and ask (one question): write the plan anyway, or stop
here so the user can ask for the change directly. Recommend stopping. Don't
do the work yourself either way. If the user wants the plan, size it below.

Classify the task as **small** only if all of these hold; otherwise, or when
unsure, it is **standard**:
- it fits in at most 3 steps, each one a single subagent can finish and
  verify in one go;
- it touches one area of the code (a module, a skill, a feature folder),
  a handful of files;
- no step is complex or delicate in the sense of
  `BLUEPRINT_DIR/references/execution-rules.md` § 7 (Rule 6 — complex
  or delicate steps): nothing that needs `/agentic-workflow:orchestrate` or
  a human checkpoint;
- no open doubt is about scope or architecture — at most details.

State the size in one line with the reason, and that the user can ask for
the other size at any time (e.g. "Sized as small: one file, two steps, no
risky changes — say so if you want the full procedure"). This is not a
question: go on with the next phase.

If the task is sized small, read
`BLUEPRINT_DIR/references/small-tasks.md` now; if the size changes later
(the user asks for the other size, or a later phase shows a small task fails a
criterion), read it then, before switching. It overrides Phases 3–7 where it
says so.

## Phase 3 — Clarify the work, one question at a time

Make a private list of open doubts: anything where two reasonable readings
would lead to different steps. Order it by impact (scope and architecture
first, details last). Then ask them **one at a time**:
- Use `AskUserQuestion` when available (one question per call); otherwise ask
  in a plain message and wait for the reply.
- Each question stands on its own: say briefly what you found that raises it.
  Offer 2–3 concrete options, your recommendation first and marked
  "(Recommended)", each with its trade-off. Add a final option to discuss the
  doubt in chat, labelled in the user's language (e.g. "Let's discuss"). It
  needs no trade-off: the recommended option stays first. In a plain message,
  end the question with a line saying the user can also answer freely to
  discuss it. Multi-select questions are exempt from the "discuss" option and
  the 3-option cap, since it would mix with the choices and cut the list — up
  to 4 options in `AskUserQuestion` (use a plain message if more than 4
  apply); for them, only the "Other" trigger below applies.
- After every answer, re-evaluate the list: answers often close other doubts
  or open new ones. If the answer contains a question or a simple request for
  clarification, answer that first and re-ask if needed. If the answer puts
  the doubt itself in question, see the subsection below.
- Record each decision (question, choice, why) for the plan's **Decisions**
  section.

### When a doubt needs a conversation

A one-line choice isn't always enough. The doubt may be badly posed, the
options may miss the point, or the user may need to rethink the question.

- **Enter** when the user picks the "discuss" option, or when the answer shows
  the doubt itself is in question: it challenges the premise, reframes the
  problem, replies with a fundamental question, or writes in "Other" something
  that fits none of the options.
- On entering, read `BLUEPRINT_DIR/references/discussion.md` now: it says how to
  hold the conversation, close it and resume the questions.

Stop asking when no remaining doubt would change the plan. Then draft the
step breakdown privately: each step small enough for a single subagent to
finish and verify in one go, with an observable "done when", and a tier
(Rule 7 in `BLUEPRINT_DIR/references/execution-rules.md`).

**Small:** see `BLUEPRINT_DIR/references/small-tasks.md` § 3.

## Phase 4 — Agree how the work will be executed

Once the work is well defined, agree the execution rules — again one question
at a time, each with a recommended default derived from the context. The
"discuss" option and the rules of Phase 3 apply here too, including *When a
doubt needs a conversation*. Read
`BLUEPRINT_DIR/references/execution-rules.md` now: it lists
the rules to settle, the defaults, and where to look in the project for better
defaults. If `.claude/agentic-workflow.md` exists, read it and
`BLUEPRINT_DIR/references/project-defaults.md` now, and propose the rules it
defines, adapted per `BLUEPRINT_DIR/references/project-defaults.md`, in **one**
question (confirm (Recommended) / customise some / "discuss"); ask the rest
one at a time.
In short:

1. **Agent management** — default: the main session doesn't do the work; for
   each step it spawns a subagent, then validates and moves on. Only when the
   plan is standard and at least 2 independent steps would run in subagents
   (Rule 1's default), offer running them as parallel groups in isolated worktrees: read `BLUEPRINT_DIR/references/parallel-steps.md` now
   for the conditions.
2. **Step validation** — default: automated tests written for the step.
3. **Next step** — default: a commit.
4. **Final validation** — default: same as step validation, on the whole result.
5. **Plan file in git** — versioned with the work or kept local.
6. **Complex or delicate steps** — propose running them via
   `/agentic-workflow:orchestrate`.
7. **Model tiers** — default: `light` → sonnet/low, `balanced` →
   sonnet/medium, `strong` → opus/medium; show the tier proposed for each
   step (`strong` for steps run via orchestrate). Skip it if Rule 1 keeps
   all the work in the main session.

If the user's request already states a rule, record it and don't ask again.

**Small:** see `BLUEPRINT_DIR/references/small-tasks.md` § 4.

## Phase 5 — Write the plan

- **Path**: the one the user gave; otherwise `.claude/plans/<slug>.md` in the
  project root (`<slug>` = short kebab-case of the goal). If the file exists,
  don't overwrite it: ask, or add a numeric suffix.
- **Structure**: copy `BLUEPRINT_DIR/templates/plan-template.md`
  (standard) or `BLUEPRINT_DIR/templates/plan-template-small.md`
  (small) and fill every section. Delete the template's guidance comments.
- Each step's **Instructions** plus the Decisions and Key facts cited in its
  **Refs** must form a self-contained brief for an agent with no context:
  exact paths (relative to the repository root), what to hand back. Don't copy
  the cited entries into the step.
- Initialise the **Progress log** at the bottom: all steps `todo`, next step =
  Step 1. Keep the status `draft` until Phase 6 passes.

## Phase 6 — Re-read and refine (loop)

1. **Self review.** Re-read the whole file against the goal and check:
   - coverage: doing all the steps achieves the goal and nothing out of scope;
   - coherence: no contradictions between Decisions, Execution rules and
     Steps; dependencies run in a valid order; every parallel group meets
     the conditions in `BLUEPRINT_DIR/references/parallel-steps.md`
     (consecutive, independent steps; no orchestrate step or human
     checkpoint; Rule 3 commits after every step; a standard plan);
   - executability: every step has instructions, "done when" and validation
     an agent can act on without this conversation; every cited ID exists and
     each step's Refs cite all the Decisions and Key facts its Instructions
     rely on; and — unless Rule 7 is "not used" — a tier the mapping
     defines (`strong` for orchestrate
     steps unless the user chose otherwise); concrete model names appear
     only in the tier mapping, not in steps, Decisions or other rules;
   - project defaults are explicit values in the plan, not a pointer;
   - doubts: nothing still decided "by assumption" that the user should own
     (small plans: see `BLUEPRINT_DIR/references/small-tasks.md` § 5).
2. **Fresh review.** For a standard plan, run the parallel review of
   `PLUGIN_ROOT/references/parallel-review.md` (Use A). Round 1: 3
   `agentic-workflow:explorer` agents, each given the plan path, its angle
   and the Finding schema (the risks one also
   `BLUEPRINT_DIR/references/execution-rules.md`, plus
   `BLUEPRINT_DIR/references/parallel-steps.md` only when the plan's Rule 1
   records parallel groups). From round 2, the delta review of Use A, when Use A
   says it runs (one explorer on the changed and affected sections). Expand
   the plan path and the reference paths to absolute paths. Then merge per the reference. Treat
   the findings as input, not verdict (small plans:
   `BLUEPRINT_DIR/references/small-tasks.md` § 5).
3. Fix what needs no new information. For anything that needs the user, go
   back to Phase 3 (or Phase 4 for execution rules), one question at a time,
   update the plan, and run this phase again.

Leave the loop only when both reviews come back clean (for a standard plan,
the fresh review is clean, or closed by wording-only fixes, as Use A
defines); then set the status to `ready`.

**The three-round stop.** If the loop hasn't closed after round 3 (a round
is one pass of this phase; a round 3 whose fixes are all wording-only does
not stop: the self review checks them and the loop closes, as Use A
defines), stop and ask ONE question (AskUserQuestion) that
lists the doubts still open, with these options:
- **split the goal (Recommended)**: the plan stays `draft`; propose the
  split into parts, one line each; the user picks the part this plan keeps;
  the rest goes to Out of scope, to plan with a new blueprint; remove the
  Steps, Decisions and Key facts only the dropped parts need, and the Refs
  citing them; narrow the Goal and the Scope (In scope) to the part kept;
  the round count restarts;
- **keep refining**: the loop goes on and the question comes back after 3
  more rounds (at round 6, 9, ...);
- **accept**: every open doubt goes into Decisions as an explicit entry
  (open doubt, accepted at round N) with an ID like the other Decisions,
  saying what the executor should do about it (e.g. the assumption
  taken); its ID goes into the Refs of every step it affects; the self
  review checks those entries and Refs first (no new fresh review), then
  the status becomes `ready`;
- plus the "discuss" option, like every Phase 3 question.

Every pass of this phase counts as a round, including one run again after
a Phase 3 (or 4) question; the user questions themselves are not capped.

**Small:** see `BLUEPRINT_DIR/references/small-tasks.md` § 5.

### Save the project defaults

Once the plan is `ready` (both sizes), ask one question. No
`.claude/agentic-workflow.md`: save the agreed rules there (save
(Recommended) / not now / "discuss")? Read
`BLUEPRINT_DIR/references/project-defaults.md` only before writing. It exists:
read that reference first; if the plan's rules differ from the file or
settle rules it lacks (per the reference), ask: update it, or keep them for
this plan only (Recommended: deviations depend on the task)? Either way,
write per its save rules, from
`BLUEPRINT_DIR/templates/project-defaults-template.md`.

## Phase 7 — Hand off

Report briefly: the plan path, the size, the steps in one line each with
their tier (marking those that run via `/agentic-workflow:orchestrate`), the
execution rules agreed, the decisions taken as defaults (small), whether
the project defaults were saved (commit them before executing), and how to
start:

```
/agentic-workflow:execute-plan <plan path>
```

If the plan has steps run via `/agentic-workflow:orchestrate`, suggest
starting `/agentic-workflow:execute-plan` in a session whose model and effort suit planning
and verifying them: orchestrate runs on the session's model when
`execute-plan` invokes it.

Don't start executing.
