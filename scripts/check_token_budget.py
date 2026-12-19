#!/usr/bin/env python3
"""Fail if a plugin's token cost (claude plugin details) exceeds the budget.

Budget file: scripts/token-budget.json. Exit codes: 0 ok, 1 over budget,
2 tooling/parse error.
"""
import glob
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BUDGET_FILE = os.path.join(ROOT, "scripts", "token-budget.json")


def die(msg):
    print(f"ERROR: {msg}", file=sys.stderr)
    sys.exit(2)


VAL = r"~\d+(?:\.\d+)?k?"


def to_int(s):
    try:
        s = s.lstrip("~")
        return round(float(s[:-1]) * 1000) if s.endswith("k") else int(float(s))
    except ValueError:
        die(f"cannot convert token value {s!r}")


def run(args, env):
    return subprocess.run(args, capture_output=True, text=True, env=env, cwd=ROOT)


def parse(output):
    m = re.search(rf"Always-on:\s+({VAL})\s+tok", output)
    if not m:
        return None
    comps = {}
    in_table = False
    row_re = re.compile(rf"\s*(\S+)\s+({VAL})\s+({VAL})\s*$")
    for line in output.splitlines():
        if re.match(r"\s*component\s+always-on\s+on-invoke", line):
            in_table = True
            continue
        if in_table:
            if line.strip() == "":
                break
            row = row_re.match(line)
            if not row:
                die(f"unparseable line in component table: {line!r}")
            comps[row.group(1)] = to_int(row.group(3))
    if not comps:
        return None
    return to_int(m.group(1)), comps


def main():
    if not shutil.which("claude"):
        die("'claude' CLI not found on PATH")
    try:
        with open(BUDGET_FILE, encoding="utf-8") as f:
            budget = json.load(f)
    except (OSError, ValueError) as e:
        die(f"cannot read {BUDGET_FILE}: {e}")

    with tempfile.TemporaryDirectory() as cfg:
        env = dict(os.environ, CLAUDE_CONFIG_DIR=cfg)
        ver = run(["claude", "--version"], env).stdout.split()
        version = ver[0] if ver else "unknown"
        if version != budget.get("claude_version"):
            print(f"WARNING: claude version {version} != budget version "
                  f"{budget.get('claude_version')}; measurements may differ")

        failed = False
        rows = []
        manifests = sorted(glob.glob(os.path.join(ROOT, "plugins", "*", ".claude-plugin", "plugin.json")))
        if not manifests:
            die("no plugin manifest found under plugins/*/.claude-plugin/plugin.json")
        seen = set()
        for manifest in manifests:
            pdir = os.path.dirname(os.path.dirname(manifest))
            try:
                with open(manifest, encoding="utf-8") as f:
                    name = json.load(f).get("name")
            except (OSError, ValueError) as e:
                die(f"cannot read {manifest}: {e}")
            if not isinstance(name, str) or not name:
                die(f"{manifest}: 'name' must be a non-empty string")
            seen.add(name)
            res = run(["claude", "--plugin-dir", pdir, "plugin", "details", name], env)
            parsed = parse(res.stdout)
            if res.returncode != 0 or parsed is None:
                die(f"cannot parse 'plugin details {name}' output:\n{res.stdout}{res.stderr}")
            always_on, comps = parsed
            pb = budget.get("plugins", {}).get(name)
            if pb is None:
                rows.append((f"{name}", "-", "-", "FAIL (no budget entry)"))
                failed = True
                continue
            checks = [(f"{name}/always-on", always_on, pb.get("always_on"))]
            for c, v in comps.items():
                checks.append((f"{name}/{c}", v, pb.get("on_invoke", {}).get(c)))
            for label, val, b in checks:
                if b is None:
                    status = "FAIL (no budget)"
                    failed = True
                elif val > b:
                    status = "FAIL (over budget)"
                    failed = True
                else:
                    status = "ok"
                rows.append((label, str(val), "-" if b is None else str(b), status))
            for c, b in pb.get("on_invoke", {}).items():
                if c not in comps:
                    rows.append((f"{name}/{c}", "-", str(b), "FAIL (stale budget: not measured)"))
                    failed = True

        for pname in budget.get("plugins", {}):
            if pname not in seen:
                rows.append((pname, "-", "-", "FAIL (stale budget: plugin not found)"))
                failed = True

    w = max([len(r[0]) for r in rows] + [9])
    print(f"{'component'.ljust(w)} | measured | budget | status")
    for r in rows:
        print(f"{r[0].ljust(w)} | {r[1].rjust(8)} | {r[2].rjust(6)} | {r[3]}")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
