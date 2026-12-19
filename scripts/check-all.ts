// Run every CI check locally. Runs all checks even if one fails.
import { spawnSync } from "node:child_process";
import { existsSync, globSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(ROOT);

if (!existsSync("node_modules")) {
  console.error("ERROR: node_modules/ is missing; run `npm ci` first");
  process.exit(1);
}

type Result = "PASS" | "FAIL" | "SKIP";
const results: [string, Result][] = [];

function runCheck(name: string, cmd: string, args: string[]): void {
  console.log(`==> ${name}`);
  const res = spawnSync(cmd, args, { stdio: "inherit" });
  results.push([name, res.status === 0 ? "PASS" : "FAIL"]);
}

function commandExists(cmd: string): boolean {
  return !spawnSync(cmd, ["--version"], { stdio: "ignore" }).error;
}

/** Markdown files tracked or not ignored (includes new uncommitted ones) that exist on disk. */
function markdownFiles(): string[] | null {
  const res = spawnSync(
    "git",
    ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "*.md"],
    { encoding: "utf-8" },
  );
  if (res.status !== 0) {
    console.error(`ERROR: git ls-files failed: ${res.error?.message ?? res.stderr}`);
    return null;
  }
  return res.stdout.split("\0").filter((f) => f !== "" && existsSync(f));
}

runCheck("validate marketplace", "claude", ["plugin", "validate", "--strict", "."]);
for (const plugin of globSync("plugins/*/").sort()) {
  runCheck(`validate ${plugin.replace(/\/?$/, "/")}`, "claude", ["plugin", "validate", "--strict", plugin]);
}
runCheck("typecheck", "npm", ["run", "--silent", "typecheck"]);
runCheck("tests", "npm", ["test", "--silent"]);
runCheck("frontmatter", "node", ["scripts/check-frontmatter.ts"]);
runCheck("token budget", "node", ["scripts/check-token-budget.ts"]);

if (commandExists("lychee")) {
  // Pass an explicit file list (tracked and non-ignored Markdown: the CI checkout plus new
  // files), not a glob, so ignored dirs like node_modules/ and .claude/plans/ are skipped.
  console.log("==> links");
  const files = markdownFiles();
  if (files === null) {
    results.push(["links", "FAIL"]);
  } else if (files.length === 0) {
    console.error("ERROR: no Markdown files found");
    results.push(["links", "FAIL"]);
  } else {
    const res = spawnSync("lychee", ["--offline", "--no-progress", ...files], {
      stdio: ["ignore", "inherit", "inherit"],
    });
    results.push(["links", res.status === 0 ? "PASS" : "FAIL"]);
  }
} else {
  console.log("SKIP: links (lychee not installed)");
  results.push(["links", "SKIP"]);
}

console.log();
console.log("==== Summary ====");
for (const [name, result] of results) {
  console.log(`${result.padEnd(4)} ${name}`);
}
process.exit(results.some(([, r]) => r === "FAIL") ? 1 : 0);
