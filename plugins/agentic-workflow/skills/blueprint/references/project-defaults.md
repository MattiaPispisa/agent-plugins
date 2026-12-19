# The project defaults file

Read by blueprint when `.claude/agentic-workflow.md` exists (Phase 4 of
`SKILL.md`, or § 4 of `references/small-tasks.md`) and when saving or updating it
(*Save the project defaults* in `SKILL.md`). Rule numbers are those of
`references/execution-rules.md`; paths are relative to the blueprint skill folder.

`.claude/agentic-workflow.md` in the project root holds the project's
recommended values, one section per rule, titled by topic (Agent management,
Step validation, Next step, Final validation, Plan file in git, Complex or
delicate steps, Model tiers) plus optional Notes. An absent or empty section
means the rule is not defined there; a section holding only HTML comments
(e.g. the template's examples) counts as empty. Notes are context for
proposing values (e.g. preferences, constraints), not a rule: they are not
copied into the plan as a rule. Only `/agentic-workflow:blueprint` reads
the file; `/agentic-workflow:execute-plan` and `/agentic-workflow:orchestrate`
never do, so every value goes into the plan as an explicit value — the plan
never points to the file.

The file has priority, but if a command or value in it no longer matches
the project (e.g. a script missing from `package.json`, a CI command that
changed), say so in the question and propose the current one.

**Adapt each value to this task** before proposing it:
- Complex or delicate steps: the file holds a policy (e.g. "always
  orchestrate auth steps"); apply it to the drafted steps to get the
  candidate list for Rule 6, still with a reason per step. In a small task,
  a drafted step matching the policy is a complex or delicate step, so the
  task fails the small criteria (Phase 2b of `SKILL.md`): re-size it to
  standard (`references/small-tasks.md` § 2 Re-sizing) — unless the user
  kept `small` by override (`references/small-tasks.md` § 1 Override): then
  keep it small and settle Rule 6 for that step, as
  `references/small-tasks.md` § 1 Override says.
- Agent management: a preference for parallel groups applies only when the
  plan is standard and at least 2 independent steps would run in subagents
  (Rule 1's default); small plans stay sequential. In that case read
  `references/parallel-steps.md` now and, if its conditions hold, propose
  concrete groups.
- Model tiers: the file's table becomes the Rule 7 mapping; give each step
  its tier as usual.
- Other rules: use the value as written, with exact commands.
- If a value can't apply to this task (e.g. parallel groups with no
  independent steps, a small plan), say so in the question and propose
  what applies instead.

Propose all the adapted values in one question ("Using the project
defaults: …"): confirm (recommended), customise some, or the "discuss"
option. On "customise", ask which rules to change and settle them one at a
time. Ask the rules the file doesn't define one at a time, as usual.

**Save rules** (the save/update proposal in `SKILL.md`, between Phase 6 and
Phase 7). Save only project-level rules: no step numbers, parallel groups
or per-step checkpoints. Save complex or delicate steps as a policy (e.g.
"orchestrate migration steps; human checkpoint after data migrations"),
and parallel groups at most as a preference ("offer parallel groups when
possible"). Write a new file starting from
`templates/project-defaults-template.md` (relative to the blueprint skill
folder), removing the example comments of the sections you fill and leaving
the others empty.

On update, compare at project level: turn the plan's agreed rules into
what would be saved (the same transformation as in the save rules above:
policies and preferences, no step numbers or concrete groups) and compare
that with the file. Rules the plan didn't settle or marked "not used" (e.g.
Rule 6 in a small plan, Rule 7 when Rule 1 keeps all work in the main
session) are not differences and never erase or empty the file's sections.
Ask the update question only if a project-level value really differs, or
the plan settled a rule the file lacks; it covers just those rules. Change
those sections, adding the missing ones when the user agrees, and keep the
rest of the file as it is. Blueprint writes the file but doesn't commit it:
at hand-off, tell the user to commit it (or remove it) before running
`/agentic-workflow:execute-plan`, whose clean-tree checks would otherwise
stop on it. If `.claude/` (or the file) is git-ignored in the project, say
that too at hand-off: the file then won't be shared.
