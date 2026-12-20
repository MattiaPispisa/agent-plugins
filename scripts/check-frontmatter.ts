// Strictly validate skill/agent YAML frontmatter. Run from the repo root.
import { globSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { checkFrontmatter } from "./lib/frontmatter.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const paths = [
  ...globSync("plugins/*/skills/*/SKILL.md", { cwd: ROOT }).sort(),
  ...globSync("plugins/*/agents/*.md", { cwd: ROOT }).sort(),
];
if (paths.length === 0) {
  console.error("ERROR: no skill/agent files matched");
  process.exit(1);
}

const errors: string[] = [];
for (const path of paths) {
  errors.push(...checkFrontmatter(path, readFileSync(resolve(ROOT, path), "utf-8")));
}

for (const err of errors) {
  console.error(`ERROR: ${err}`);
}
if (errors.length > 0) {
  process.exit(1);
}
console.log(`Validated frontmatter of ${paths.length} skill/agent files.`);
