# Test-first (red-green)

Read by `execute-plan` `SKILL.md` § 2 when rule 2 of the plan asks for
test-first for any remaining step, and by `orchestrate` `SKILL.md` § 2 (when
delegating) and § 4 (when checking) when the plan or task asks for test-first. Read only the common section and the
section of the skill you are. Section pointers like `SKILL.md` § 3 refer to
the reading skill's own SKILL.md.

## Common

- A valid "red" fails because the behaviour or symbol under test is missing,
  not because of a typo or a broken test setup.
- Evidence: the report shows the red output first, then the green one.

## execute-plan

**Briefing** (`SKILL.md` § 3 point 1). If rule 2 asks for test-first for this
step (as rule 2 words it), every subagent brief for it, whatever the Mode,
says so and asks for the red output and then the green one in the report. A
step you do yourself (rule 1) you work red-green too, keeping both outputs as
the evidence for validation. Fix subagents of point 3a get the cited rule
text but are told its test-first part doesn't apply to the fix: the red
evidence was already checked in point 2.

**Validation** (`SKILL.md` § 3 point 2). Check that the red output fails for
the expected reason (see Common), that the test exists and that it now
passes. A missing red evidence can't be reconstructed reliably once the
implementation exists: don't send it to a fix subagent or retry; stop, record
it in the progress log as for other stops, and ask the user (e.g. accept the
step without red evidence, or redo it test-first).

## orchestrate

**Delegating** (`SKILL.md` § 2). Worker briefs include the test-first request
and ask for the red output and then the green one. Such workers run tests, so
delegate them one after another, never as parallel workers (Use C of
`parallel-review.md`, in this same folder), even when Use C's threshold for
parallel delegation is met. Edits you make yourself in such a task also go
red-green: test first, red, then implement.

**Checking** (`SKILL.md` § 4). Check that the red output fails for the
expected reason (see Common), that the test exists and that it now passes. If
a report lacks red evidence, don't ask for it in the same tree (the
implementation is there): stop and report it to whoever invoked orchestrate
(the user, or `/agentic-workflow:execute-plan` for a plan step).
