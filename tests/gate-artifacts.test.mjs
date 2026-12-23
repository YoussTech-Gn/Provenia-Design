// Gate rules for file deliverables: surfaces without an adapter, G22, G23 and G24.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { makeProjects, envelope } from "./fixtures/projects/make-projects.mjs";
import { runGate } from "../skills/provenia/scripts/cmd/gate.mjs";
import { evaluate } from "../skills/provenia/scripts/lib/gate.mjs";
import { loadProject } from "../skills/provenia/scripts/lib/project.mjs";
import { ADAPTERS, adapterForSurface, requiredChecks } from "../skills/provenia/scripts/lib/adapters/index.mjs";
import { ARTIFACT_SURFACES, readVersion } from "../skills/provenia/scripts/lib/envelope.mjs";
import { sha256 } from "../skills/provenia/scripts/lib/hash.mjs";
import { assertOrder } from "../tools/build_portable.mjs";

function project(t) {
  const base = mkdtempSync(join(tmpdir(), "prov-artifacts-"));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  makeProjects(base);
  const root = join(base, "verified");
  const write = (rel, data) => { const p = join(root, rel); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, typeof data === "string" ? data : JSON.stringify(data)); };
  const edit = (rel, fn) => { const p = join(root, rel), d = JSON.parse(readFileSync(p, "utf8")); fn(d); write(rel, d); };
  const evidence = (surface, path, body = path, change = (c) => c) => {
    write(path, body);
    const ids = requiredChecks([adapterForSurface(surface)], "lite", {})[surface];
    write(`.provenia/runs/${surface}-${path.replace(/\W/g, "")}/x.json`, { ...envelope(surface === "graphic" ? "render" : "mark-audit", surface, { inputs: [{ path, sha256: sha256(body) }], checks: ids.map((id) => change({ id, status: "PASS", blocking: false, certainty: "certain", evidence: {} })) }), target: path });
  };
  return { root, write, edit, evidence, gate: () => runGate(root).out };
}
const list = (...items) => (c) => { c.surfaces = [...new Set(["web", ...items.map(([s]) => s)])]; c.deliverables = items.map(([surface, path]) => ({ surface, path })); };

test("a surface nobody can check caps the project and is named (it was silently ignored before)", (t) => {
  const p = project(t), loaded = loadProject(p.root);
  loaded.config.surfaces = ["web", "hologram"];
  const r = evaluate(loaded);
  assert.equal(r.state, "UNVERIFIED_DRAFT");
  assert.ok(r.findings.some((f) => f.id === "surface-without-adapter" && f.surface === "hologram"));
  assert.equal(r.surfaces.web.state, "VERIFIED_FOR_REVIEW");
});

test("a new surface without evidence is never verified; every artifact surface has a producer", (t) => {
  const p = project(t);
  p.edit(".provenia/config.json", (c) => { c.surfaces = ["web", "mark"]; });
  const out = p.gate();
  assert.equal(out.state, "UNVERIFIED_DRAFT"); assert.match(out.line, /surfaces: web=VERIFIED_FOR_REVIEW mark=UNVERIFIED_DRAFT/);
  for (const s of ARTIFACT_SURFACES) assert.ok(adapterForSurface(s)?.producer, s);
  assert.equal(new Set(ADAPTERS.flatMap((a) => a.surfaces)).size, ADAPTERS.flatMap((a) => a.surfaces).length);
});

test("G22: each listed file needs its own evidence, and an edit makes it stale", (t) => {
  const p = project(t);
  p.evidence("mark", "logo.svg"); p.edit(".provenia/config.json", list(["mark", "logo.svg"], ["mark", "icon.svg"])); p.write("icon.svg", "icon");
  assert.match(p.gate().fixes.join("\n"), /icon\.svg: run mark-audit/);
  p.evidence("mark", "icon.svg");
  assert.equal(p.gate().state, "VERIFIED_FOR_REVIEW");
  p.write("logo.svg", "changed");
  assert.equal(p.gate().state, "UNVERIFIED_DRAFT");
});

test("a failed run on an unlisted draft is reported but does not count", (t) => {
  const p = project(t);
  p.evidence("mark", "logo.svg"); p.evidence("mark", "draft.svg", "draft", (c) => ({ ...c, status: "FAIL", blocking: true }));
  p.edit(".provenia/config.json", list(["mark", "logo.svg"]));
  const out = p.gate();
  assert.equal(out.state, "VERIFIED_FOR_REVIEW", out.fixes.join("\n")); assert.match(out.warnings.join("\n"), /not a listed deliverable/);
  p.edit(".provenia/config.json", list(["mark", "draft.svg"]));
  assert.equal(p.gate().state, "UNVERIFIED_DRAFT");
});

test("G23: email and print need a check the user recorded for this exact file", (t) => {
  const p = project(t);
  p.evidence("email", "mail.html"); p.edit(".provenia/config.json", list(["email", "mail.html"]));
  assert.match(p.gate().fixes.join("\n"), /needs a test send/);
  const record = (extra) => p.edit(".provenia/proof.json", (d) => { d.externalChecks = [{ surface: "email", path: "mail.html", sha256: sha256("mail.html"), recordedBy: "user", method: "Test send opened in Gmail and Outlook", result: "PASS", date: "2026-12-23", ...extra }]; });
  record({ recordedBy: "agent" }); assert.equal(p.gate().state, "UNVERIFIED_DRAFT");
  record({ sha256: sha256("older version") }); assert.equal(p.gate().state, "UNVERIFIED_DRAFT");
  record({ result: "FAIL" }); assert.equal(p.gate().state, "UNVERIFIED_DRAFT");
  record({}); assert.equal(p.gate().state, "VERIFIED_FOR_REVIEW");
});

test("G24: a project that names brand tokens needs a current check of them", (t) => {
  const p = project(t);
  p.write("brand.tokens.json", "{}"); p.edit(".provenia/config.json", (c) => { c.brand = { tokens: "brand.tokens.json" }; });
  assert.equal(p.gate().state, "UNVERIFIED_DRAFT");
  p.write(".provenia/runs/t/tokens.json", envelope("tokens", "none", { inputs: [{ path: "brand.tokens.json", sha256: sha256("{}") }], checks: [{ id: "tokens-structure", status: "PASS", blocking: false, certainty: "certain", evidence: {} }] }));
  assert.equal(p.gate().state, "VERIFIED_FOR_REVIEW");
  p.edit(".provenia/runs/t/tokens.json", (e) => { e.inventory = { tokens: [{ name: "role.accent", ledgerId: "role-accent" }] }; });
  const lite = p.gate();
  assert.equal(lite.state, "VERIFIED_FOR_REVIEW");
  assert.ok(lite.findings.some((f) => f.id === "brand-ledger-coverage" && /role-accent/.test(f.message)));
  const loaded = loadProject(p.root); loaded.config.tier = "full"; loaded.proof.tier = "full";
  assert.ok(evaluate(loaded).fixes.some((f) => /brand tokens: no ledger entry.*role-accent/.test(f)));
});

test("the version is read with or without quotes, and a missing one is explained", () => {
  const skill = (v) => `---\nname: provenia\nmetadata:\n  ${v}\n---\nbody version: 9\n`;
  for (const v of ['version: "5.0.0"', "version: 5.0.0", "version: '5.0.0'"]) assert.equal(readVersion(skill(v)), "5.0.0");
  assert.throws(() => readVersion(skill("author: x")), /no metadata\.version/);
  assert.throws(() => assertOrder(["foundation", "new-topic"], ["foundation"]), /lacks new-topic/);
});

test("a listed file is required even when its surface is missing from config.surfaces", (t) => {
  const p = project(t);
  p.evidence("graphic", "post.html"); p.write("logo.svg", "logo");
  p.edit(".provenia/config.json", (c) => { list(["graphic", "post.html"], ["mark", "logo.svg"])(c); c.surfaces = ["web", "graphic"]; });
  const out = p.gate();
  assert.equal(out.state, "UNVERIFIED_DRAFT"); assert.match(out.line, /graphic=VERIFIED_FOR_REVIEW mark=UNVERIFIED_DRAFT/);
  p.evidence("mark", "logo.svg");
  assert.equal(p.gate().state, "VERIFIED_FOR_REVIEW");
});

test("a sound file is verified by its own check only, never as a video", (t) => {
  const p = project(t);
  p.write("tap.wav", "tap"); p.edit(".provenia/config.json", list(["audio", "tap.wav"]));
  const before = p.gate();
  assert.equal(before.state, "UNVERIFIED_DRAFT"); assert.match(before.fixes.join("\n"), /tap\.wav: run media-audit --audio/);
  p.evidence("audio", "tap.wav", "tap");
  assert.equal(p.gate().state, "VERIFIED_FOR_REVIEW");
  p.edit(".provenia/config.json", list(["video", "tap.wav"]));
  assert.equal(p.gate().state, "UNVERIFIED_DRAFT");
});
