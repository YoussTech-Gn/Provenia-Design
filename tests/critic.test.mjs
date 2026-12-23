import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { settle } from "../skills/provenia/scripts/cmd/critic.mjs";
import { encodePng, decodePng } from "../skills/provenia/scripts/lib/png.mjs";
import { makeProjects } from "./fixtures/projects/make-projects.mjs";

const cli = fileURLToPath(new URL("../skills/provenia/scripts/provenia.mjs", import.meta.url));
const all = (v) => ({ fit: v, craft: v, impact: v });

test("the same picture must win from both sides; an answer that follows the side is a tie", () => {
  const sides = { first: "A", second: "B" }, results = (v) => settle(sides, v).map((r) => r.result);
  assert.deepEqual(results({ first: all("A"), second: all("B") }), ["candidate", "candidate", "candidate"]);
  assert.deepEqual(results({ first: all("B"), second: all("A") }), ["reference", "reference", "reference"]);
  assert.deepEqual(results({ first: all("A"), second: all("A") }), ["tie", "tie", "tie"]);
  assert.throws(() => settle(sides, { first: all("A"), second: all("8/10") }), /must be "A" or "B"/);
});

test("prepare hides the key, swaps the sides and stops after three rounds; a loss never moves the gate", (t) => {
  const base = mkdtempSync(join(tmpdir(), "prov-critic-"));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  makeProjects(base);
  const root = join(base, "verified"), run = (...args) => spawnSync(process.execPath, [cli, ...args], { cwd: root, encoding: "utf8" });
  const square = (v) => encodePng({ width: 4, height: 4, data: Buffer.alloc(64, v) });
  writeFileSync(join(root, "ours.png"), square(255)); writeFileSync(join(root, "bar.png"), square(100));
  assert.equal(run("critic", "prepare", "--candidate", "ours.png", "--reference", "bar.png").status, 0);
  const at = (p) => join(root, ".provenia/critic", p), key = JSON.parse(readFileSync(at("round-1.key.json"), "utf8"));
  assert.notEqual(key.sides.first, key.sides.second);
  for (const p of ["first", "second"]) assert.equal(decodePng(readFileSync(at(`round-1/${p}/${key.sides[p]}.png`))).data[0], 255);
  assert.doesNotMatch(readFileSync(at("round-1/ask.md"), "utf8"), /ours\.png|bar\.png/);
  assert.equal(run("critic", "prepare", "--candidate", "ours.png", "--reference", "bar.png").status, 2);
  assert.equal(run("critic", "prepare", "--candidate", "ours.png", "--reference", "bar.png", "--round", "4").status, 2);
  const lose = { first: all(key.sides.second), second: all(key.sides.first) };
  writeFileSync(join(root, "v.json"), JSON.stringify(lose));
  const judged = run("critic", "judge", "--verdicts", "v.json", "--json");
  assert.equal(judged.status, 0, judged.stderr);
  assert.ok(JSON.parse(judged.stdout).checks.every((c) => c.status === "FAIL" && c.certainty === "lead" && !c.blocking));
  assert.equal(run("gate").status, 0);
});
