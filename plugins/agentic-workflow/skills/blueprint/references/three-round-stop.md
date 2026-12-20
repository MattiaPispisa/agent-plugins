# The three-round stop

Read by blueprint when Phase 6 hasn't closed after round 3 (or after
rounds 6, 9, ...), and only then.

Stop and ask ONE question (AskUserQuestion) that lists the doubts still
open, plus the findings of the last round that need the user's input
(they go into this question, not back to Phase 3 one by one), with these
options:
- **split the goal (Recommended)**: the plan stays `draft`; propose the
  split into parts, one line each; the user picks the part this plan keeps;
  the rest goes to Out of scope, to plan with a new blueprint; remove the
  Steps, Decisions and Key facts only the dropped parts need, and the Refs,
  dependencies, Progress log rows and Rule 1 parallel groups citing them
  (fix the Next step line too); narrow the Goal and the Scope (In scope) to the part kept;
  the round count restarts;
- **keep refining**: the findings that need the user go back to Phase 3
  (or 4), one question at a time; the loop goes on and the question comes
  back after 3 more rounds (at round 6, 9, ...);
- **accept**: every open doubt goes into Decisions as an explicit entry
  (open doubt, accepted at round N) with an ID like the other Decisions,
  saying what the executor should do about it (e.g. the assumption
  taken); its ID goes into the Refs of every step it affects; the self
  review checks those entries and Refs first (no new fresh review) and
  doesn't flag them again as doubts the user should own; a problem it
  finds in them is fixed before the status becomes `ready` (no new
  round, no fresh review); then the status
  becomes `ready`;
- plus the "discuss" option, like every Phase 3 question.
