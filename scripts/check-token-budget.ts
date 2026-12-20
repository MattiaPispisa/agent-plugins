// Fail if a plugin's token cost (claude plugin details) exceeds the budget.
//
// Budget file: scripts/token-budget.json. Exit codes: 0 ok, 1 over budget,
// 2 tooling/parse error.
import { spawnSync } from "node:child_process";
import { globSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { parsePluginDetails, type PluginDetails } from "./lib/plugin-details.ts";
import { compareBudgets, own, validateBudget, type Budget } from "./lib/budget.ts";
import { fakeSkillNames, listMeasuredFiles, listUnmeasuredFiles } from "./lib/ref-files.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BUDGET_FILE = join(ROOT, "scripts", "token-budget.json");

function die(msg: string): never {
  throw new Error(msg);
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

/** Run a command; die on a spawn error or a non-zero exit (signal reported if no status). */
function runOrDie(args: string[], env: NodeJS.ProcessEnv, what: string) {
  const res = run(args, env);
  if (res.error) {
    const code = (res.error as NodeJS.ErrnoException).code;
    return die(code === "ENOENT" ? `'${args[0]}' CLI not found on PATH (${what})` : `cannot run ${what}: ${res.error.message}`);
  }
  if (res.status !== 0) {
    return die(`${what} failed (exit ${res.status ?? res.signal}):\n${`${res.stdout ?? ""}${res.stderr ?? ""}`.trim()}`);
  }
  return res;
}

/** Run `claude --plugin-dir <dir> plugin details <name>` and parse it, or die. */
function pluginDetails(dir: string, name: string, env: NodeJS.ProcessEnv, what: string): PluginDetails {
  const res = runOrDie(["claude", "--plugin-dir", dir, "plugin", "details", name], env, `'plugin details ${name}' (${what})`);
  let parsed: PluginDetails | null;
  try {
    parsed = parsePluginDetails(res.stdout ?? "");
  } catch (e) {
    return die(`cannot parse 'plugin details ${name}' (${what}): ${e instanceof Error ? e.message : String(e)}`);
  }
  if (parsed === null) {
    return die(`'plugin details ${name}' (${what}) failed:\n${res.stdout ?? ""}${res.stderr ?? ""}`);
  }
  return parsed;
}

/** Measure each file as the body of a fake skill in a temporary plugin (one `plugin details` call). */
function measureFiles(pdir: string, files: string[], env: NodeJS.ProcessEnv): Record<string, number> {
  if (files.length === 0) {
    return {};
  }
  const tmp = mkdtempSync(join(tmpdir(), "refmeasure-"));
  try {
    mkdirSync(join(tmp, ".claude-plugin"));
    writeFileSync(
      join(tmp, ".claude-plugin", "plugin.json"),
      JSON.stringify({ name: "refmeasure", version: "0.0.0" }),
    );
    const { nameByFile, fileByName } = fakeSkillNames(files);
    for (const f of files) {
      const n = nameByFile.get(f)!;
      mkdirSync(join(tmp, "skills", n), { recursive: true });
      const body = readFileSync(join(pdir, f), "utf-8");
      writeFileSync(join(tmp, "skills", n, "SKILL.md"), `---\nname: ${n}\ndescription: x\n---\n${body}`);
    }
    const parsed = pluginDetails(tmp, "refmeasure", env, `files of ${pdir}`);
    const out: Record<string, number> = {};
    for (const [n, v] of Object.entries(parsed.components)) {
      const f = fileByName.get(n);
      if (f === undefined) {
        return die(`unexpected component ${n} in file measurement`);
      }
      out[f] = v;
    }
    for (const f of files) {
      if (!Object.hasOwn(out, f)) {
        die(`file ${f} missing from measurement output`);
      }
    }
    return out;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

function main(): void {
  const raw = readJson(BUDGET_FILE);
  let budget: Budget;
  try {
    budget = validateBudget(raw);
  } catch (e) {
    return die(`${BUDGET_FILE}: invalid budget file: ${e instanceof Error ? e.message : String(e)}`);
  }

  const cfg = mkdtempSync(join(tmpdir(), "token-budget-"));
  let failed = false;
  const rows: string[][] = [];
  try {
    const env = { ...process.env, CLAUDE_CONFIG_DIR: cfg };
    const ver = runOrDie(["claude", "--version"], env, "'claude --version'");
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
      const parsed = pluginDetails(pdir, name, env, `plugin ${name}`);
      const pb = own(budget.plugins, name);
      if (pb === undefined) {
        rows.push([name, "-", "-", "FAIL (no budget entry)"]);
        failed = true;
        continue;
      }
      const always = compareBudgets(
        name,
        { "always-on": parsed.alwaysOn },
        pb.always_on === undefined ? {} : { "always-on": pb.always_on },
      );
      const onInvoke = compareBudgets(name, parsed.components, pb.on_invoke);
      const measured = listMeasuredFiles(pdir);
      const files = compareBudgets(name, measureFiles(pdir, measured, env), pb.files);
      for (const c of [always, onInvoke, files]) {
        rows.push(...c.rows);
        failed ||= c.failed;
      }
      for (const f of listUnmeasuredFiles(pdir, measured)) {
        rows.push([`${name}/${f}`, "-", "-", "FAIL (not measured: outside the measured patterns)"]);
        failed = true;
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
  console.error(`ERROR: ${e instanceof Error ? e.message : String(e)}`);
  process.exit(2);
}
