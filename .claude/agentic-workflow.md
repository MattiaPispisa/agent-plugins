# agentic-workflow project defaults

## Agent management

Spawn `agentic-workflow:worker` for each step; the main session does no work
itself, only validates and moves on. Steps run sequentially by default.

## Step validation

Run by the main session, never trusting the worker's report:
- `npm run check` from the repo root (exit 0);
- re-read the step's diff against its "Done when";
- check every cross-reference the step touched (internal paths, "§ N" /
  "Phase N" / "Rule N" references, section names, relative Markdown links);
- `git add -N <new files>`, then `/code-review medium` on the uncommitted
  diff; fix confirmed findings, then re-run `npm run check` and
  `/code-review medium` once.
Steps that change the check scripts (`scripts/`) work test-first
(red-green) with `node:test`, run by `npm test`.

## Next step

One commit per validated step on the release branch `epic/x.y.0`, with only
the step's files, message `<area>: <summary>` plus a short body, in English.
No push during the steps.

## Final validation

`npm run check`; `/code-review high main` on the release branch; re-read the
goal point by point and check README, CHANGELOG, `plugin.json`,
`marketplace.json`, `CLAUDE.md` and `CONTEXT.md` agree. Fixes go in
`Release review round N: <summary>` commits (at most 3 rounds). Then ask the
user before pushing and opening the release PR to `main`, and watch its CI
checks.

## Plan file in git

Local, not committed (`.claude/plans/` is git-ignored).

## Complex or delicate steps

Run via `/agentic-workflow:orchestrate` the steps that split or move text
across skill files with many cross-references, and offer a human checkpoint
after them.

## Model tiers

| Tier | Model | Effort |
| --- | --- | --- |
| `light` | sonnet | low |
| `balanced` | sonnet | medium |
| `strong` | opus | medium |

## Notes

Everything written in the repo is in English. Token budgets follow
`CLAUDE.md` § Token budget.
