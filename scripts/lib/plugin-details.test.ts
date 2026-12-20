import assert from "node:assert/strict";
import { test } from "node:test";

import { parsePluginDetails, toTokens } from "./plugin-details.ts";

// Real output of `claude plugin details agentic-workflow` (CLI 2.1.319).
const REAL = `agentic-workflow 1.2.0
  Description: Plan.
  Source: agentic-workflow@inline

Component inventory
  Skills (3)  blueprint, execute-plan, orchestrate
  Agents (3)  explorer, researcher, worker
  Hooks (0)
  MCP servers (0)
  LSP servers (0)

Projected token cost
  Always-on:   ~459 tok   added to every session

Per-component (rounded)
  component     always-on  on-invoke
  execute-plan       ~120      ~1.9k
  orchestrate         ~90      ~1.4k
  blueprint           ~90      ~3.5k
  explorer            ~50       ~370
  researcher          ~60       ~260
  worker              ~50       ~570

  On-invoke cost is paid each time a skill or agent fires.
  Token counts are estimates and may differ from actual usage.
`;

test("toTokens handles ~N, ~N.Nk and < N", () => {
  assert.equal(toTokens("~370"), 370);
  assert.equal(toTokens("~3.5k"), 3500);
  assert.equal(toTokens("< 20"), 20);
  assert.throws(() => toTokens("abc"), /cannot convert token value/);
});

test("parses real output", () => {
  const parsed = parsePluginDetails(REAL);
  assert.ok(parsed);
  assert.equal(parsed.alwaysOn, 459);
  assert.deepEqual({ ...parsed.components }, {
    "execute-plan": 1900,
    orchestrate: 1400,
    blueprint: 3500,
    explorer: 370,
    researcher: 260,
    worker: 570,
  });
});

test("always-on column may be '< 20'", () => {
  const out = REAL.replace(
    "  worker              ~50       ~570",
    "  worker            < 20       ~570",
  );
  const parsed = parsePluginDetails(out);
  assert.equal(parsed?.components["worker"], 570);
});

test("Always-on line may be '< 20 tok'", () => {
  const out = REAL.replace("Always-on:   ~459 tok", "Always-on:   < 20 tok");
  assert.equal(parsePluginDetails(out)?.alwaysOn, 20);
});

test("unreadable table row throws", () => {
  const out = REAL.replace("  worker              ~50       ~570", "  worker  garbage");
  assert.throws(() => parsePluginDetails(out), /unparseable line in component table/);
});

test("output without the expected sections returns null", () => {
  assert.equal(parsePluginDetails("nothing here"), null);
});

test("a component named __proto__ is kept", () => {
  const out = [
    "Always-on: ~100 tok",
    "",
    "component   always-on   on-invoke",
    "__proto__   ~10         ~42",
    "",
  ].join("\n");
  const r = parsePluginDetails(out);
  assert.ok(r);
  assert.equal(Object.hasOwn(r.components, "__proto__"), true);
  assert.equal(r.components["__proto__"], 42);
});
