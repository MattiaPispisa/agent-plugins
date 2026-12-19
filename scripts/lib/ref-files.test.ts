import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

import { fakeSkillNames, listMeasuredFiles } from "./ref-files.ts";

test("listMeasuredFiles finds references and templates in stable order", () => {
  const dir = mkdtempSync(join(tmpdir(), "ref-files-test-"));
  try {
    for (const f of [
      "references/b.md",
      "references/a.md",
      "references/ignored.txt",
      "skills/s2/templates/t.md",
      "skills/s1/references/r.md",
      "skills/s1/SKILL.md",
      "skills/s1/other/x.md",
    ]) {
      mkdirSync(dirname(join(dir, f)), { recursive: true });
      writeFileSync(join(dir, f), "x");
    }
    assert.deepEqual(listMeasuredFiles(dir), [
      "references/a.md",
      "references/b.md",
      "skills/s1/references/r.md",
      "skills/s2/templates/t.md",
    ]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("listMeasuredFiles returns empty list without folders", () => {
  const dir = mkdtempSync(join(tmpdir(), "ref-files-test-"));
  try {
    assert.deepEqual(listMeasuredFiles(dir), []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("fakeSkillNames assigns unique names and a reverse map", () => {
  const { nameByFile, fileByName } = fakeSkillNames(["a.md", "b.md"]);
  assert.equal(nameByFile.get("a.md"), "f001");
  assert.equal(nameByFile.get("b.md"), "f002");
  assert.equal(fileByName.get("f002"), "b.md");
});
