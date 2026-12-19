#!/usr/bin/env bash
# Run every CI check locally. Runs all checks even if one fails.
set -uo pipefail
cd "$(dirname "$0")/.."

names=()
results=()
record() { names+=("$1"); results+=("$2"); }

run_check() {
  local name="$1"; shift
  echo "==> $name"
  if "$@"; then record "$name" PASS; else record "$name" FAIL; fi
}

run_check "validate marketplace" claude plugin validate --strict .
for plugin in plugins/*/; do
  run_check "validate $plugin" claude plugin validate --strict "$plugin"
done

if python3 -c 'import yaml' 2>/dev/null; then
  PY=python3
else
  if [ ! -x .venv-checks/bin/python ]; then
    python3 -m venv .venv-checks
  fi
  if ! .venv-checks/bin/python -c 'import yaml' 2>/dev/null; then
    .venv-checks/bin/pip install --quiet pyyaml
  fi
  PY=.venv-checks/bin/python
fi
run_check "frontmatter" "$PY" scripts/check_frontmatter.py

run_check "token budget" python3 scripts/check_token_budget.py

if command -v lychee >/dev/null 2>&1; then
  run_check "links" lychee --offline --no-progress --exclude-path .claude --exclude-path .venv-checks './**/*.md'
else
  echo "SKIP: links (lychee not installed)"
  record "links" SKIP
fi

echo
echo "==== Summary ===="
rc=0
for i in "${!names[@]}"; do
  printf '%-4s %s\n' "${results[$i]}" "${names[$i]}"
  [ "${results[$i]}" = FAIL ] && rc=1
done
exit $rc
