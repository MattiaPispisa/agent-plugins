# agentic-workflow

Plan → execute → verify for coding agents. See the [CHANGELOG](CHANGELOG.md).

## /agentic-workflow:blueprint

Turns context and a goal into an agreed, self-contained plan in `.claude/plans/<slug>.md`; it plans only and executes nothing.
Execution rules start from the project's [defaults file](skills/blueprint/templates/project-defaults-template.md) `.claude/agentic-workflow.md`, if present.

```mermaid
flowchart TD
    A["/agentic-workflow:blueprint context + goal"] --> B{"Goal clear and every<br/>source readable?"}
    B -- no --> X["Stop: say what is missing"]
    B -- yes --> C["Understand the code<br/>(up to 5 parallel explorers for independent areas)"]
    C --> D["Size the task: small or standard"]
    D --> E["Clarify doubts, one question at a time"]
    E --> F["Agree execution rules<br/>(project defaults confirmed in one question)"]
    F --> G["Write the plan, with a tier per step"]
    G --> H["Self review + fresh review<br/>(standard: 3 parallel reviewers, then a delta review by 1<br/>only after structural fixes; small: 1 reviewer)"]
    H -- "needs your input" --> E
    H -- "not closed after round 3" --> S["One question: split the goal,<br/>keep refining, accept or discuss"]
    S -- split --> H
    S -- "keep refining<br/>(open questions first)" --> E
    S -- accept --> I
    S -- discuss --> E
    H -- clean --> I["Offer to save the project defaults"]
    I --> J["Hand off to /agentic-workflow:execute-plan"]
```

## /agentic-workflow:execute-plan

Optional, and started only by typing `/agentic-workflow:execute-plan <plan>` (Claude doesn't start it on its own): runs a plan step by step, one subagent per step on the step's model tier, with a self-contained brief (the step plus the Decisions and Key facts it cites), so workers don't read the whole plan, then validates each step itself (test-first, red-green, if the plan asks for it).
Moves on as the plan says (commit, PR, stop for review) and keeps the progress log, so work can resume at any time.
A failing step gets at most 2 fixes by default (a plan's rule 6 may set another limit), fewer if the same failure repeats; then the plan's failure handling stops the run and reports. A step run via orchestrate has 2 fixes inside orchestrate, plus 2 from execute-plan for checks orchestrate didn't cover.
Independent steps (2 to 4 per group) can run in parallel git worktrees; a larger parallel group in an existing plan runs as consecutive groups of up to 4; complex or delicate steps go through `/agentic-workflow:orchestrate`.

## /agentic-workflow:orchestrate

Runs one complex task, with or without a plan: the main session plans, delegates to subagents (in parallel, up to 5 agents at once, for many homogeneous subtasks), then verifies the result itself.
For delicate results, two read-only explorers (three for irreversible results or on request) also try to refute it; their findings add to the main session's verification, never replace it.
When `/agentic-workflow:execute-plan` invokes it, it plans and verifies on the session's model (its frontmatter `effort` may still override the session's effort for the rest of the turn).

```mermaid
flowchart LR
    P["Plan<br/>(main session)"] --> D["Delegate"]
    D --> EX["explorer<br/>reads, never edits"]
    D --> W["worker<br/>edits, runs tests/build"]
    D --> R["researcher<br/>docs, references"]
    EX --> V["Verify<br/>(main session)"]
    W --> V
    R --> V
```

## Ultracode

Parallel reviews and explorations use ordinary subagents, not dynamic workflows. Run plans with ultracode off (`/effort ultracode off`) to keep `/agentic-workflow:execute-plan`'s step-by-step validation.
