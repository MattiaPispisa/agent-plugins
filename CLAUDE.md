# House rules

Everything (skills, READMEs, CHANGELOG, scripts, commits) is written in English. Use the terms in [CONTEXT.md](CONTEXT.md).

## Layout
- Marketplace: `.claude-plugin/marketplace.json`.
- Plugins: `plugins/<name>/` with `skills/`, `agents/`, `CHANGELOG.md`, `README.md`, `.claude-plugin/plugin.json`.
- Check scripts: `scripts/`.

## Release flow
- Issue -> branch `feat/N` -> PR to `epic/x.y.0` -> release PR to `main`. `main` is protected and requires a PR.
- Before merging the release PR, do release review rounds. Commit each as `Release review round N: <summary>`.
- Commits: English, `<area>: <summary>` plus a short body.

## Versioning
- `version` in `plugin.json` equals the top entry of the plugin's `CHANGELOG.md` (Keep a Changelog + SemVer).
- The plugin description is identical in `plugin.json` and `.claude-plugin/marketplace.json`. The root `README.md` carries the same content (Markdown formatting, plus the pointer to the plugin README). Change all three together.

## Local checks
Run `scripts/check-all.sh` before pushing. It runs every check even if one fails, then prints a summary:
- `claude plugin validate --strict` on the marketplace and on each plugin;
- `scripts/check_frontmatter.py` (strict frontmatter); it uses system `pyyaml` or creates `.venv-checks/` with it;
- `scripts/check_token_budget.py` (token budget);
- `lychee --offline` link check on `*.md`. `lychee` is optional locally (reported as SKIP); CI always runs it.

## Token budget
- Budgets live in `scripts/token-budget.json`. `scripts/check_token_budget.py` measures via `claude plugin details` with a clean temporary `CLAUDE_CONFIG_DIR`.
- The file records the CLI version. CI installs that exact version; a local mismatch prints a WARNING.
- Budget = measurement + 10%, rounded up to the next ten. Every component must have a budget.
- Update it deliberately and say so in the commit. Never raise it just to make CI green.

## Skill conventions
- Files inside a skill: `${CLAUDE_SKILL_DIR}/...`.
- Files shared between skills live in `plugins/<name>/references/` and are referenced as `${CLAUDE_PLUGIN_ROOT}/references/...`.
- Always namespace commands and agents: `/agentic-workflow:blueprint`, `agentic-workflow:explorer`.
- Concrete model names appear only in the tier mapping tables.
- Rarely used parts go in `references/`, loaded only when needed.
- Frontmatter is strict YAML: quote values containing `: ` or starting with `[`.

## Rule numbering pitfall
Two numberings exist. Always say which one you mean.
- `plugins/agentic-workflow/skills/blueprint/references/execution-rules.md`: Rule 1-7, where Rule 6 = complex or delicate steps (orchestrate) and Rule 7 = model tiers. Failure handling is an unnumbered fixed rule (section 9).
- Written plans (templates in `plugins/agentic-workflow/skills/blueprint/templates/`): rule 6 = failure handling, rule 7 = model tiers. There is no orchestrate rule in a written plan.
