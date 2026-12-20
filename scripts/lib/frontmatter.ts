import { basename, dirname, extname } from "node:path";

import { parse } from "yaml";

/**
 * Strictly validate the YAML frontmatter of a skill or agent file.
 * Returns the list of error messages (empty when valid).
 *
 * The official validator tolerates malformed YAML frontmatter
 * (e.g. an unquoted `argument-hint: [x]`), so parse it strictly here.
 */
export function checkFrontmatter(path: string, text: string): string[] {
  const parts = text.split("---\n", 3);
  if (!text.startsWith("---\n") || parts.length < 3) {
    return [`${path}: missing or unclosed YAML frontmatter`];
  }

  let fm: unknown;
  try {
    fm = parse(parts[1]!, { version: "1.1" });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return [`${path}: invalid YAML frontmatter (${message})`];
  }
  if (fm === null || typeof fm !== "object" || Array.isArray(fm)) {
    return [`${path}: frontmatter must be a YAML mapping`];
  }
  const map = fm as Record<string, unknown>;

  const errors: string[] = [];
  for (const key of ["name", "description"]) {
    const value = map[key];
    if (typeof value !== "string" || value.trim() === "") {
      errors.push(`${path}: '${key}' must be a non-empty string`);
    }
  }
  if ("argument-hint" in map && typeof map["argument-hint"] !== "string") {
    errors.push(`${path}: 'argument-hint' must be a string`);
  }
  const file = basename(path);
  const expected = file === "SKILL.md" ? basename(dirname(path)) : basename(file, extname(file));
  if (map["name"] !== expected) {
    errors.push(`${path}: name '${String(map["name"])}' does not match '${expected}'`);
  }
  return errors;
}
