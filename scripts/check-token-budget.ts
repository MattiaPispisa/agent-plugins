// Fail if a plugin's token cost (claude plugin details) exceeds the budget.
//
// Budget file: scripts/token-budget.json. Exit codes: 0 ok, 1 over budget,
// 2 tooling/parse error.
import { spawnSync } from "node:child_process";
import { globSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { parsePluginDetails } from "./lib/plugin-details.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BUDGET_FILE = join(ROOT, "scripts", "token-budget.json");

interface PluginBudget {
  always_on?: number;
  on_invoke?: Record<string, number>;
}
interface Budget {
  claude_version?: string;
  plugins?: Record<string, PluginBudget>;
}

class DieError extends Error {}

function die(msg: string): never {
  throw new DieError(msg);
}

function run(args: string[], env: NodeJS.ProcessEnv) {
  return spawnSync(args[0]!, args.slice(1), { encoding: "utf-8", env, cwd: ROOT });
}

function readJson(path: string): unknown {
  try {
    return JSON.parse(readFileSync(path, "utf-8"));
  } catch (e) {
    return die(`cannot read ${path}: ${e instanceof Error ? e.message : String(e)}`);
  }
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function validateBudget(raw: unknown): Budget {
  const f = `${BUDGET_FILE}: invalid budget file`;
  if (!isObject(raw)) {
    die(`${f}: must be a JSON object`);
  }
  if (raw.plugins !== undefined) {
    if (!isObject(raw.plugins)) {
      die(`${f}: 'plugins' must be an object`);
    }
    for (const [name, pb] of Object.entries(raw.plugins)) {
      if (!isObject(pb)) {
        die(`${f}: plugins.${name} must be an object`);
      }
      if (pb.always_on !== undefined && typeof pb.always_on !== "number") {
        die(`${f}: plugins.${name}.always_on must be a number`);
      }
      if (pb.on_invoke !== undefined) {
        if (!isObject(pb.on_invoke)) {
          die(`${f}: plugins.${name}.on_invoke must be an object`);
        }
        for (const [c, v] of Object.entries(pb.on_invoke)) {
          if (typeof v !== "number") {
            die(`${f}: plugins.${name}.on_invoke.${c} must be a number`);
          }
        }
      }
    }
  }
  return raw as Budget;
}

function own<T>(obj: Record<string, T> | undefined, key: string): T | undefined {
  return obj !== undefined && Object.hasOwn(obj, key) ? obj[key] : undefined;
}

function main(): void {
  const budget = validateBudget(readJson(BUDGET_FILE));

  const cfg = mkdtempSync(join(tmpdir(), "token-budget-"));
  let failed = false;
  const rows: string[][] = [];
  try {
    const env = { ...process.env, CLAUDE_CONFIG_DIR: cfg };
    const ver = run(["claude", "--version"], env);
    if (ver.error) {
      die("'claude' CLI not found on PATH");
    }
    const version = ver.stdout.trim().split(/\s+/)[0] || "unknown";
    if (version !== budget.claude_version) {
      console.log(
        `WARNING: claude version ${version} != budget version ${budget.claude_version}; measurements may differ`,
      );
    }

    const manifests = globSync("plugins/*/.claude-plugin/plugin.json", { cwd: ROOT }).sort();
    if (manifests.length === 0) {
      die("no plugin manifest found under plugins/*/.claude-plugin/plugin.json");
    }
    const seen = new Set<string>();
    for (const rel of manifests) {
      const manifest = join(ROOT, rel);
      const pdir = dirname(dirname(manifest));
      const name = (readJson(manifest) as { name?: unknown }).name;
      if (typeof name !== "string" || name === "") {
        die(`${manifest}: 'name' must be a non-empty string`);
      }
      seen.add(name);
      const res = run(["claude", "--plugin-dir", pdir, "plugin", "details", name], env);
      if (res.status !== 0) {
        die(`cannot parse 'plugin details ${name}' output:\n${res.stdout}${res.stderr}`);
      }
      let parsed;
      try {
        parsed = parsePluginDetails(res.stdout);
      } catch (e) {
        die(e instanceof Error ? e.message : String(e));
      }
      if (parsed === null) {
        die(`cannot parse 'plugin details ${name}' output:\n${res.stdout}${res.stderr}`);
      }
      const pb = own(budget.plugins, name);
      if (pb === undefined) {
        rows.push([name, "-", "-", "FAIL (no budget entry)"]);
        failed = true;
        continue;
      }
      const checks: [string, number, number | undefined][] = [
        [`${name}/always-on`, parsed.alwaysOn, pb.always_on],
      ];
      for (const [c, v] of Object.entries(parsed.components)) {
        checks.push([`${name}/${c}`, v, own(pb.on_invoke, c)]);
      }
      for (const [label, val, b] of checks) {
        let status: string;
        if (b === undefined) {
          status = "FAIL (no budget)";
          failed = true;
        } else if (val > b) {
          status = "FAIL (over budget)";
          failed = true;
        } else {
          status = "ok";
        }
        rows.push([label, String(val), b === undefined ? "-" : String(b), status]);
      }
      for (const [c, b] of Object.entries(pb.on_invoke ?? {})) {
        if (!Object.hasOwn(parsed.components, c)) {
          rows.push([`${name}/${c}`, "-", String(b), "FAIL (stale budget: not measured)"]);
          failed = true;
        }
      }
    }

    for (const pname of Object.keys(budget.plugins ?? {})) {
      if (!seen.has(pname)) {
        rows.push([pname, "-", "-", "FAIL (stale budget: plugin not found)"]);
        failed = true;
      }
    }
  } finally {
    rmSync(cfg, { recursive: true, force: true });
  }

  const w = Math.max(...rows.map((r) => r[0]!.length), 9);
  console.log(`${"component".padEnd(w)} | measured | budget | status`);
  for (const r of rows) {
    console.log(`${r[0]!.padEnd(w)} | ${r[1]!.padStart(8)} | ${r[2]!.padStart(6)} | ${r[3]}`);
  }
  process.exit(failed ? 1 : 0);
}

try {
  main();
} catch (e) {
  if (e instanceof DieError) {
    console.error(`ERROR: ${e.message}`);
    process.exit(2);
  }
  console.error(`ERROR: ${e instanceof Error ? e.message : String(e)}`);
  process.exit(2);
}
