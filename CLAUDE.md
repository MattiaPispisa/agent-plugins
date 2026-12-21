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
- `version` in `plugin.json` equals the top entry of the plugin's `CHANGELOG.md` (SemVer). Each version has only `### Major changes`, `### Minor changes`, `### Patch changes` (in this order, each only if non-empty), each a bullet list; an item ends with `thx to @nickname` for an external contributor, then `[#N](issue URL)`, when they apply.
- The plugin description is identical in `plugin.json` and `.claude-plugin/marketplace.json`. The root `README.md` carries the same content (Markdown formatting, plus the pointer to the plugin README). Change all three together.

## Local checks
Scripts are TypeScript run natively by Node (>=24, no build). Run `npm ci` once, then `npm run check` before pushing. It runs every check even if one fails, then prints a summary:
- `claude plugin validate --strict` on the marketplace and on each plugin;
- `npm run typecheck` (`tsc --noEmit`) and `npm test` (`node:test` unit tests in `scripts/lib/*.test.ts`);
- `scripts/check-frontmatter.ts` (strict frontmatter, parsed with `yaml`);
- `scripts/check-token-budget.ts` (token budget);
- `lychee --offline` link check on the Markdown files (an explicit file list, so `node_modules/` is never scanned). `lychee` is optional locally (reported as SKIP); CI always runs it.

Pure logic lives in `scripts/lib/` (`frontmatter.ts`, `plugin-details.ts`, `ref-files.ts`, `budget.ts`); the entrypoints only do I/O.

## Token budget
- Budgets live in `scripts/token-budget.json`. `scripts/check-token-budget.ts` measures via `claude plugin details` with a clean temporary `CLAUDE_CONFIG_DIR`.
- The file records the CLI version. CI installs that exact version; a local mismatch prints a WARNING.
- Budget = measurement + 10%, rounded up to the next ten. Every component must have a budget.
- Files in `references/` and `templates/` (`references/*.md`, `skills/*/references/*.md`, `skills/*/templates/*.md`) are measured too: each is copied as the body of a skill in a temporary plugin and measured with one `plugin details` call. Their budgets live under `files` (path relative to the plugin folder) in `token-budget.json`.
- Every measured file has a budget; a file without a budget, a budget for a missing file, or a `.md` file in a `references/` or `templates/` folder outside those patterns fails the check.
- Update it deliberately and say so in the commit. Never raise it just to make CI green.

## Skill conventions
- Files inside a skill: in a SKILL.md citing several internal files, `${CLAUDE_SKILL_DIR}` appears only once, in a line defining a prefix named per skill (`<SKILL>_DIR` = `${CLAUDE_SKILL_DIR}`, e.g. `BLUEPRINT_DIR`; unique across the plugin's skills, because skills can run in the same session and one skill's prefix would shadow another's); paths are then written `<SKILL>_DIR/...`. The same line says to expand the prefix to the absolute path when passing a path to a subagent or writing it in a plan. `$ARGUMENTS` appears only once; the rest of the text says "the request above".
- Files shared between skills live in `plugins/<name>/references/`. In a SKILL.md citing several internal files (skill or shared), `PLUGIN_ROOT` = `${CLAUDE_PLUGIN_ROOT}` is defined once on the same prefix line and paths are written `PLUGIN_ROOT/references/...`; otherwise `${CLAUDE_PLUGIN_ROOT}/references/...` inline is fine.
- Always namespace commands and agents: `/agentic-workflow:blueprint`, `agentic-workflow:explorer`.
- Concrete model names appear only in the tier mapping tables.
- Rarely used parts go in `references/`, loaded only when needed.
- Frontmatter is strict YAML: quote values containing `: ` or starting with `[`.

## Rule numbering pitfall
Two numberings exist. Always say which one you mean.
- `plugins/agentic-workflow/skills/blueprint/references/execution-rules.md`: Rule 1-7, where Rule 6 = complex or delicate steps (orchestrate) and Rule 7 = model tiers. Failure handling is an unnumbered fixed rule (section 9).
- Written plans (templates in `plugins/agentic-workflow/skills/blueprint/templates/`): rule 6 = failure handling, rule 7 = model tiers. There is no orchestrate rule in a written plan.
