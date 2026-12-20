import { globSync } from "node:fs";

const PATTERNS = ["references/*.md", "skills/*/references/*.md", "skills/*/templates/*.md"];

/** Paths matching `patterns` under `cwd`, relative to it with `/` separators (unsorted, unique). */
function globRel(patterns: string[], cwd: string): Set<string> {
  const out = new Set<string>();
  for (const p of patterns) {
    for (const f of globSync(p, { cwd })) {
      out.add(f.split("\\").join("/"));
    }
  }
  return out;
}

/** Files of a plugin folder to measure, as paths relative to it, sorted. */
export function listMeasuredFiles(pluginDir: string): string[] {
  return [...globRel(PATTERNS, pluginDir)].sort();
}

/** `.md` files in a `references/` or `templates/` folder at any depth not in `measured` (from `listMeasuredFiles`), sorted. */
export function listUnmeasuredFiles(pluginDir: string, measuredFiles: string[]): string[] {
  const measured = new Set(measuredFiles);
  return [...globRel(["**/references/**/*.md", "**/templates/**/*.md"], pluginDir)]
    .filter((f) => !measured.has(f))
    .sort();
}

/** Unique fake skill name per file (`f001`, `f002`, ...; fixed width so the wrapper length is stable) and the reverse map. */
export function fakeSkillNames(files: string[]): {
  nameByFile: Map<string, string>;
  fileByName: Map<string, string>;
} {
  const nameByFile = new Map<string, string>();
  const fileByName = new Map<string, string>();
  files.forEach((f, i) => {
    const n = `f${String(i + 1).padStart(3, "0")}`;
    nameByFile.set(f, n);
    fileByName.set(n, f);
  });
  return { nameByFile, fileByName };
}
