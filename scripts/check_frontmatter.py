#!/usr/bin/env python3
"""Strictly validate skill/agent YAML frontmatter. Run from the repo root.

The official validator tolerates malformed YAML frontmatter
(e.g. an unquoted `argument-hint: [x]`), so parse it strictly here.
"""
import glob
import os
import sys

import yaml

errors = []
paths = sorted(glob.glob("plugins/*/skills/*/SKILL.md")) + sorted(glob.glob("plugins/*/agents/*.md"))
for path in paths:
    text = open(path, encoding="utf-8").read()
    parts = text.split("---\n", 2)
    if not text.startswith("---\n") or len(parts) < 3:
        errors.append(f"{path}: missing or unclosed YAML frontmatter")
        continue
    try:
        fm = yaml.safe_load(parts[1])
    except yaml.YAMLError as e:
        errors.append(f"{path}: invalid YAML frontmatter ({e})")
        continue
    if not isinstance(fm, dict):
        errors.append(f"{path}: frontmatter must be a YAML mapping")
        continue
    for key in ("name", "description"):
        if not isinstance(fm.get(key), str) or not fm[key].strip():
            errors.append(f"{path}: '{key}' must be a non-empty string")
    if "argument-hint" in fm and not isinstance(fm["argument-hint"], str):
        errors.append(f"{path}: 'argument-hint' must be a string")
    expected = (
        os.path.basename(os.path.dirname(path))
        if os.path.basename(path) == "SKILL.md"
        else os.path.splitext(os.path.basename(path))[0]
    )
    if fm.get("name") != expected:
        errors.append(f"{path}: name '{fm.get('name')}' does not match '{expected}'")

for err in errors:
    print(f"ERROR: {err}", file=sys.stderr)
if errors:
    sys.exit(1)
print(f"Validated frontmatter of {len(paths)} skill/agent files.")
