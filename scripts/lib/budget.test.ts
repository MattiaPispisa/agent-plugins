import assert from "node:assert/strict";
import { test } from "node:test";

import { compareBudgets } from "./budget.ts";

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
