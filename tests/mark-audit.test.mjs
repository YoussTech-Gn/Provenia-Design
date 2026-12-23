// mark-audit: the static table from the version 5 plan, then rendered checks in a real browser.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { staticMarkChecks } from "../skills/provenia/scripts/lib/svg/static-checks.mjs";
import { parseSvg, pathSegments } from "../skills/provenia/scripts/lib/svg/parse.mjs";
import { survival } from "../skills/provenia/scripts/lib/svg/pixels.mjs";
import { resolveBackend } from "../skills/provenia/scripts/lib/browser.mjs";
import { loadSchema, validate } from "../skills/provenia/scripts/lib/schema.mjs";

const cli = fileURLToPath(new URL("../skills/provenia/scripts/provenia.mjs", import.meta.url));
const browser = resolveBackend().backend !== "none";
const svg = (body, attrs = 'viewBox="0 0 256 256"') => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ${attrs}>${body}</svg>`;
const status = (source, id) => staticMarkChecks(source).checks.find((c) => c.id === id).status;

test("files that are not SVG, or are cut short, fail mark-svg-valid", () => {
  for (const bad of ['hello viewBox="0 0 1 1"', svg("<path d='M0 0'>").replace("</svg>", ""), "<svg viewBox='0 0 1 1'/>", "<html><svg/></html>", svg("<g></p>"), svg('<path d="a" d="b"/>'), svg("<path fill=red />"),
    `<!DOCTYPE svg [<!ENTITY a "b">]>${svg("")}`]) assert.equal(status(bad, "mark-svg-valid"), "FAIL", bad);
  assert.equal(status(`<?xml version="1.0"?><!DOCTYPE svg PUBLIC "x" "y">\n${svg("<path d='M0 0h9'/>")}`, "mark-svg-valid"), "PASS");
});

test("live text is found under any prefix and in foreignObject, but not in comments", () => {
  assert.equal(status(svg("<foreignObject><p xmlns='http://www.w3.org/1999/xhtml'>Hi</p></foreignObject>"), "mark-live-text"), "FAIL");
  assert.equal(status('<s:svg xmlns:s="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><s:text>Hi</s:text></s:svg>', "mark-live-text"), "FAIL");
  assert.equal(status(svg("<!-- <text>old</text> --><path d='M0 0h9'/>"), "mark-live-text"), "PASS");
});

test("rasters, scripts, handlers and references to other files fail; internal references pass", () => {
  assert.equal(status(svg("<image/>"), "mark-raster"), "FAIL");
  for (const bad of ["<script>1</script>", "<path onclick='x()'/>", "<use href='other.svg#a'/>", "<use xlink:href='https://example.com/a.svg#a'/>", "<path style='fill:url(https://example.com/p.svg#a)'/>", "<style>@import 'a.css';</style>", "<a href='javascript:x()'/>"])
    assert.equal(status(svg(bad), "mark-active-content"), "FAIL", bad);
  assert.equal(status(svg("<defs><path id='a' d='M0 0h9'/></defs><use href='#a' fill='url(#g)'/>"), "mark-active-content"), "PASS");
});

test("viewBox needs four numbers and a positive size", () => {
  for (const bad of ["", 'viewBox="0 0 0 10"', 'viewBox="0 0 10"', 'viewBox="a b c d"']) assert.equal(status(svg("", bad), "mark-viewbox"), "FAIL", bad);
  assert.equal(status(svg("", 'viewBox="0,0,24,24"'), "mark-viewbox"), "PASS");
});

test("implicit path segments and compact arc flags are counted", () => {
  assert.equal(pathSegments("M0 0" + " 1 1".repeat(600)), 601);
  assert.equal(pathSegments("M0 0a1 1 0 01.5.5 1 1 0 10-.5-.5z"), 4);
});

test("craft signals are leads and never block", () => {
  const checks = staticMarkChecks(svg("<filter id='f'/>" + ["red", "blue", "green", "gold"].map((c) => `<path fill="${c}" d="M0 0h9"/>`).join("") + `<path d="M0 0${" 1 1".repeat(900)}"/>`)).checks;
  for (const id of ["mark-effects", "mark-colours", "mark-complexity"]) { const c = checks.find((x) => x.id === id); assert.equal(c.status, "FAIL", id); assert.equal(c.certainty, "lead"); assert.equal(c.blocking, false); }
});

test("entities decode and undeclared prefixes are refused", () => {
  assert.equal(parseSvg(svg("<title>A &amp; B &#233;</title>")).root.children[0].text, "A & B é");
  assert.throws(() => parseSvg(svg("<x:path/>")), /prefix/);
});

test("survival reports a lost dot and a closed gap", () => {
  const grid = (n, on) => ({ width: n, height: n, values: Float32Array.from({ length: n * n }, (_, i) => on(i % n, Math.floor(i / n))) });
  const large = grid(64, (x, y) => ((x < 20 || (x >= 24 && x < 44)) && y < 30 ? 1 : x >= 56 && x < 60 && y >= 56 && y < 60 ? 1 : 0));
  const small = grid(8, (x, y) => (x < 5 && y < 4 ? 1 : x === 7 && y === 7 ? 0.25 : 0));
  const r = survival(large, small, { minArea: 4 });
  assert.equal(r.counts.shape, 3); assert.equal(r.lost.length, 1); assert.equal(r.merged.length, 1);
});

function audit(t, source, ...flags) {
  const dir = mkdtempSync(join(tmpdir(), "prov-mark-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, "logo.svg"), source);
  const r = spawnSync(process.execPath, [cli, "mark-audit", "logo.svg", "--json", "--out", "out", ...flags], { cwd: dir, encoding: "utf8" });
  const env = JSON.parse(r.stdout);
  assert.deepEqual(validate(env, loadSchema("envelope")), []);
  return { code: r.status, env, dir, get: (id) => env.checks.find((c) => c.id === id) };
}

test("without a browser the rendered checks are SKIPPED and the exit code is 3", (t) => {
  const r = audit(t, svg("<path d='M40 40h99v99z'/>"), "--backend", "none");
  assert.equal(r.code, 3);
  assert.equal(r.get("mark-visible").reason, "no-browser");
});

test("real browser: visible, clipped, white-on-white, reversed and one-colour cases", { skip: !browser && "no-browser", timeout: 120000 }, (t) => {
  const ok = audit(t, svg("<path d='M40 40h176v176h-176z'/>"));
  assert.equal(ok.code, 0); assert.equal(ok.get("mark-clipping").status, "PASS");
  assert.ok(existsSync(join(ok.dir, "out/mark-sheet.png")));
  assert.equal(ok.env.run.inputs[0].path, "logo.svg");
  assert.equal(audit(t, svg("<circle cx='250' cy='128' r='40'/>")).get("mark-clipping").status, "FAIL");
  const white = svg("<path fill='#fff' d='M40 40h176v176h-176z'/>");
  const lost = audit(t, white);
  assert.equal(lost.code, 1); assert.equal(lost.get("mark-visible").status, "FAIL");
  assert.equal(audit(t, white, "--background", "#111111").get("mark-visible").status, "PASS");
  const knockout = audit(t, svg("<path fill='#c00' d='M20 20h216v216h-216z'/><circle fill='#fff' cx='128' cy='128' r='50'/>"));
  assert.equal(knockout.get("mark-one-colour").status, "FAIL"); assert.equal(knockout.code, 0);
});

test("real browser: a fine gap fails the 16 px lead, a bold one does not", { skip: !browser && "no-browser", timeout: 120000 }, (t) => {
  const bars = (gap) => svg([0, 1, 2, 3].map((i) => `<rect x="${20 + i * (50 + gap)}" y="20" width="50" height="200"/>`).join(""), `viewBox="0 0 ${40 + 200 + gap * 3} 240"`);
  const fine = audit(t, bars(3)).get("mark-small-size"), bold = audit(t, bars(40)).get("mark-small-size");
  assert.equal(fine.status, "FAIL"); assert.equal(fine.certainty, "lead"); assert.ok(fine.evidence.merged.length >= 2);
  assert.equal(bold.status, "PASS");
});

test("CSS escapes do not hide an outside file", () => {
  assert.equal(status(svg("<style>.a{fill:u\\72l(https://example.com/a.svg#p)}</style><path class='a' d='M0 0h9'/>"), "mark-active-content"), "FAIL");
});

test("real browser: a speck is not a visible mark", { skip: !browser && "no-browser", timeout: 120000 }, (t) => {
  assert.match(audit(t, svg("<circle cx='128' cy='128' r='1'/>")).get("mark-visible").message, /pixels are drawn/);
});
