import assert from "node:assert/strict";
import { test } from "node:test";

import { checkFrontmatter } from "./frontmatter.ts";

const skillPath = "plugins/p/skills/my-skill/SKILL.md";

function doc(front: string): string {
  return `---\n${front}\n---\nBody\n`;
}

test("valid skill frontmatter has no errors", () => {
  const text = doc('name: my-skill\ndescription: Does things\nargument-hint: "[x]"');
  assert.deepEqual(checkFrontmatter(skillPath, text), []);
});

test("valid agent frontmatter: name matches the file name", () => {
  const text = doc("name: explorer\ndescription: Explores");
  assert.deepEqual(checkFrontmatter("plugins/p/agents/explorer.md", text), []);
});

test("missing frontmatter", () => {
  const errors = checkFrontmatter(skillPath, "# No frontmatter\n");
  assert.deepEqual(errors, [`${skillPath}: missing or unclosed YAML frontmatter`]);
});

test("unclosed frontmatter", () => {
  const errors = checkFrontmatter(skillPath, "---\nname: my-skill\n");
  assert.deepEqual(errors, [`${skillPath}: missing or unclosed YAML frontmatter`]);
});

test("invalid YAML: nested mapping in a plain scalar", () => {
  const errors = checkFrontmatter(skillPath, doc("name: my-skill\ndescription: a: b"));
  assert.equal(errors.length, 1);
  assert.match(errors[0]!, /^plugins\/p\/skills\/my-skill\/SKILL\.md: invalid YAML frontmatter \(/);
});

test("invalid YAML: unclosed quote", () => {
  const errors = checkFrontmatter(skillPath, doc('name: my-skill\ndescription: "oops'));
  assert.equal(errors.length, 1);
  assert.match(errors[0]!, /invalid YAML frontmatter/);
});

test("frontmatter must be a mapping", () => {
  const errors = checkFrontmatter(skillPath, doc("- a\n- b"));
  assert.deepEqual(errors, [`${skillPath}: frontmatter must be a YAML mapping`]);
});

test("name and description must be non-empty strings", () => {
  const errors = checkFrontmatter(skillPath, doc('name: my-skill\ndescription: "  "'));
  assert.deepEqual(errors, [`${skillPath}: 'description' must be a non-empty string`]);
});

test("name different from the folder", () => {
  const errors = checkFrontmatter(skillPath, doc("name: other\ndescription: d"));
  assert.deepEqual(errors, [`${skillPath}: name 'other' does not match 'my-skill'`]);
});

test("argument-hint that parses as a list is rejected", () => {
  const errors = checkFrontmatter(
    skillPath,
    doc("name: my-skill\ndescription: d\nargument-hint: [x]"),
  );
  assert.deepEqual(errors, [`${skillPath}: 'argument-hint' must be a string`]);
});

test("unquoted YAML 1.1 boolean (argument-hint: yes) is rejected", () => {
  const text = doc("name: my-skill\ndescription: Does things\nargument-hint: yes");
  assert.deepEqual(checkFrontmatter(skillPath, text), [
    `${skillPath}: 'argument-hint' must be a string`,
  ]);
});
