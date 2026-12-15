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

Your output is **one plan file** that a fresh session with no memory of this
conversation can execute step by step. You do not execute the work here: no
code edits outside the plan file, no commits of the work itself.

Why this shape: every later step is run by agents that start cold. Anything
that lives only in this conversation — an answer the user gave, a constraint
you inferred, the reason behind a choice — is lost unless it is in the file.
So the plan is the single source of truth, and the questions you ask now are
cheaper than a wrong step later.

Write this skill's questions and the plan in the language the user wrote the
request in.

Work through the phases in order. Phases 3–6 form a loop; don't leave it while
doubts remain. Phase 2b sizes the task: a `small` task runs a lighter
version of Phases 3–6 (marked **Small** where it differs) and uses a shorter
plan template; everything else is the same for both sizes.

## Phase 0 — Gate: context and goal

Gather the request from `$ARGUMENTS` and, when `$ARGUMENTS` is empty or
refers back to the chat, the conversation so far. It must contain at least:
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
  `agentic-workflow:researcher`. Give them self-contained briefs.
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
  `${CLAUDE_SKILL_DIR}/references/execution-rules.md` § 7 (Rule 6 — complex
  or delicate steps): nothing that needs `/agentic-workflow:orchestrate` or
  a human checkpoint;
- no open doubt is about scope or architecture — at most details.

State the size in one line with the reason, and that the user can ask for
the other size at any time (e.g. "Sized as small: one file, two steps, no
risky changes — say so if you want the full procedure"). This is not a
question: go on with the next phase.

**Override.** If the user asks for the other size, switch and record it in
**Decisions**. If they ask for `small` on a task that fails a criterion, say
which one once, then follow their choice — but a complex or delicate step
keeps its safeguards: give it the **Mode** and **Human checkpoint** fields
of `plan-template.md` and settle Rule 6 for it in Phase 4.

**Re-sizing.** If a later phase shows that a `small` task fails a criterion
(more steps, a delicate step, an architectural doubt), say so. If you chose
the size, switch to `standard`; if the user chose it, ask whether to switch.
When switching to `standard`:
- keep every answer already given, including the execution rules agreed in
  the single Phase 4 question;
- ask what `small` skipped:
  - Rule 6, then revisit the tiers of the steps it marks;
  - parallel groups (Rule 1), if at least 2 steps are independent and
    subagents run the steps; if Rule 7 was "not used" and subagents now run
    steps, settle it too;
  - the Decisions marked "default", as Phase 3 questions;
- if the plan is already written, move it onto `plan-template.md`, adding
  the fields the small template lacks (Mode, Depends on, Human checkpoint).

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
- **During**, stay on that doubt. Don't ask other questions from the list:
  they may depend on how this one closes, and would start from a premise about
  to change. Use normal messages, not `AskUserQuestion`: open questions, facts
  found in the code or context, a reformulation if the doubt was badly posed.
- **Close** when the discussion seems to have reached a conclusion: write it
  in 1–2 lines and ask for confirmation with `AskUserQuestion` (e.g.
  "Confirm" / "Keep discussing", in the user's language); without the tool,
  ask the same in a normal message. If the user wants to continue, continue.
- **After confirmation**, record the decision for **Decisions**. If the doubt
  was reformulated, record the new question, not the original. Then rebuild
  the list of doubts: drop those superseded, rewrite those whose premise
  changed, add new ones, reorder by impact. Then resume one question at a
  time.

Stop asking when no remaining doubt would change the plan. Then draft the
step breakdown privately: each step small enough for a single subagent to
finish and verify in one go, with an observable "done when", and a tier
(Rule 7 in `execution-rules.md`).

**Small:** ask only the doubts whose answer would change the steps. Settle
detail-level doubts with the project's conventions or the obvious default,
and record each in **Decisions** with "default" in the *Why* column, so the
user can see and change them at hand-off.

## Phase 4 — Agree how the work will be executed

Once the work is well defined, agree the execution rules — again one question
at a time, each with a recommended default derived from the context. The
"discuss" option and the rules of Phase 3 apply here too, including *When a
doubt needs a conversation*. Read
`${CLAUDE_SKILL_DIR}/references/execution-rules.md` now: it lists
the rules to settle, the defaults, and where to look in the project for better
defaults. In short:

1. **Agent management** — default: the main session doesn't do the work; for
   each step it spawns a subagent, then validates and moves on. When at
   least 2 steps are independent, offer running them as parallel groups in
   isolated worktrees, under the conditions in `execution-rules.md`.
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

**Small:** agree all the rules in **one** question instead of one per rule.
Still look for project-specific defaults as `execution-rules.md` § 1
describes, then show the full proposed set in the question (agent
management, step validation with exact commands, next step, final
validation, plan file in git, and model tiers with each step's tier unless
Rule 1 keeps all the work in the main session). Rule 6 is not part of it:
a small task has no complex or delicate steps, except one the user kept by
override (Phase 2b), for which Rule 6 is asked separately.
Options: confirm them all (recommended), customise some, and the "discuss"
option. On "customise", ask which rules to change and settle only those,
one at a time, as above.

## Phase 5 — Write the plan

- **Path**: the one the user gave; otherwise `.claude/plans/<slug>.md` in the
  project root (`<slug>` = short kebab-case of the goal). If the file exists,
  don't overwrite it: ask, or add a numeric suffix.
- **Structure**: copy `${CLAUDE_SKILL_DIR}/templates/plan-template.md`
  (standard) or `${CLAUDE_SKILL_DIR}/templates/plan-template-small.md`
  (small) and fill every section. Delete the template's guidance comments.
- Each step's **Instructions** must be a self-contained brief for an agent with
  no context: exact paths (relative to the repository root), decisions that
  apply, what to hand back.
- Initialise the **Progress log** at the bottom: all steps `todo`, next step =
  Step 1. Keep the status `draft` until Phase 6 passes.

## Phase 6 — Re-read and refine (loop)

1. **Self review.** Re-read the whole file against the goal and check:
   - coverage: doing all the steps achieves the goal and nothing out of scope;
   - coherence: no contradictions between Decisions, Execution rules and
     Steps; dependencies run in a valid order; every parallel group meets
     the conditions in `execution-rules.md` (consecutive, independent steps;
     no orchestrate step or human checkpoint; Rule 3 commits after every
     step; a standard plan);
   - executability: every step has instructions, "done when" and validation
     an agent can act on without this conversation, and — unless Rule 7 is
     "not used" — a tier the mapping defines (`strong` for orchestrate
     steps unless the user chose otherwise); concrete model names appear
     only in the tier mapping, not
     in steps, Decisions or other rules;
   - doubts: nothing still decided "by assumption" that the user should own.
     Decisions marked "default" (small) are not findings unless they would
     change the steps: the user reviews them at hand-off.
2. **Fresh review.** Spawn `agentic-workflow:explorer` with only the plan
   path. Brief it to act as the future executor, read the plan (and the files
   it cites), and report ambiguities, missing information, contradictions,
   steps it couldn't execute as written, and any concrete model name outside
   the tier mapping. Treat its report as input, not verdict.
3. Fix what needs no new information. For anything that needs the user, go
   back to Phase 3 (or Phase 4 for execution rules), one question at a time,
   update the plan, and run this phase again.

Leave the loop only when both reviews come back clean; then set the status to
`ready`. If three rounds pass and new doubts keep appearing, tell the user
so — the goal itself may need splitting.

**Small:** run the self review and the fresh review once. Tell the fresh
reviewer that Decisions marked "default" are intentional and worth reporting
only if they would change the steps. Fix in the plan what needs no new
information and don't review again for those fixes. Run this phase again
only if a finding needed the user's input (back to Phase 3 or 4), since the
answer may have changed the steps; the three-round limit above applies.
Then set the status to `ready`.

## Phase 7 — Hand off

Report briefly: the plan path, the size, the steps in one line each with
their tier (marking those that run via `/agentic-workflow:orchestrate`), the
execution rules
agreed, the decisions taken as defaults (small), and how to start:

```
/agentic-workflow:execute-plan <plan path>
```

Don't start executing.
