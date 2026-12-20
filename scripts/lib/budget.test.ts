import assert from "node:assert/strict";
import { test } from "node:test";

import { compareBudgets, validateBudget } from "./budget.ts";

test("compareBudgets reports ok, over, no budget and stale budget", () => {
  const { rows, failed } = compareBudgets(
    "p",
    { "a.md": 100, "b.md": 200, "c.md": 50 },
    { "a.md": 100, "b.md": 150, "gone.md": 10 },
  );
  assert.deepEqual(rows, [
    ["p/a.md", "100", "100", "ok"],
    ["p/b.md", "200", "150", "FAIL (over budget)"],
    ["p/c.md", "50", "-", "FAIL (no budget)"],
    ["p/gone.md", "-", "10", "FAIL (stale budget: not measured)"],
  ]);
  assert.equal(failed, true);
});

test("compareBudgets passes when all match", () => {
  const { rows, failed } = compareBudgets("p", { "a.md": 1 }, { "a.md": 10 });
  assert.equal(failed, false);
  assert.deepEqual(rows, [["p/a.md", "1", "10", "ok"]]);
});

test("compareBudgets treats missing budget map as empty", () => {
  const { failed } = compareBudgets("p", { "a.md": 1 }, undefined);
  assert.equal(failed, true);
});

test("validateBudget accepts a valid file", () => {
  const raw = {
    claude_version: "1.0.0",
    plugins: { p: { always_on: 10, on_invoke: { s: 20 }, files: { "a.md": 30 } } },
  };
  assert.deepEqual(validateBudget(raw), raw);
});

test("validateBudget rejects invalid files", () => {
  const v = { claude_version: "1.0.0" };
  const cases: [unknown, RegExp][] = [
    [[], /must be a JSON object/],
    [null, /must be a JSON object/],
    [{}, /'claude_version' must be a non-empty string/],
    [{ claude_version: "" }, /'claude_version' must be a non-empty string/],
    [{ claude_version: 1 }, /'claude_version' must be a non-empty string/],
    [{ ...v, plugins: [] }, /'plugins' must be an object/],
    [{ ...v, plugins: { p: 1 } }, /plugins\.p must be an object/],
    [{ ...v, plugins: { p: { always_on: "10" } } }, /plugins\.p\.always_on must be a number/],
    [{ ...v, plugins: { p: { on_invoke: [] } } }, /plugins\.p\.on_invoke must be an object/],
    [{ ...v, plugins: { p: { on_invoke: { s: "x" } } } }, /plugins\.p\.on_invoke\.s must be a number/],
    [{ ...v, plugins: { p: { files: "x" } } }, /plugins\.p\.files must be an object/],
    [{ ...v, plugins: { p: { files: { "a.md": null } } } }, /plugins\.p\.files\.a\.md must be a number/],
  ];
  for (const [raw, re] of cases) {
    assert.throws(() => validateBudget(raw), re);
  }
});
