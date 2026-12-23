// render --target graphic: fixed artboards, French and English copy, photos behind text, Arabic when configured.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { resolveBackend } from "../skills/provenia/scripts/lib/browser.mjs";
import { contrastOverPixels } from "../skills/provenia/scripts/lib/render/graphic.mjs";
import { presets, parseInsets } from "../skills/provenia/scripts/lib/canvas-presets.mjs";
import { decodePng } from "../skills/provenia/scripts/lib/png.mjs";
import { readFileSync } from "node:fs";

const cli = fileURLToPath(new URL("../skills/provenia/scripts/provenia.mjs", import.meta.url));
const none = resolveBackend().backend === "none" && "no-browser";
const poster = (body, css = "", lang = "fr") => `<!doctype html><html lang="${lang}"><meta charset="utf-8"><style>*{margin:0;box-sizing:border-box}body{width:1080px;height:1350px;position:relative;background:#f4efe6;color:#1a1a1a;font-family:"DejaVu Sans",sans-serif;overflow:hidden}h1{position:absolute;left:80px;top:200px;width:800px;font-size:90px;line-height:1.3}${css}</style><body>${body}</body></html>`;
function run(t, html, { flags = ["--size", "1080x1350"], config, name = "poster.html" } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "prov-graphic-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, name), html);
  if (config) { mkdirSync(join(dir, ".provenia")); writeFileSync(join(dir, ".provenia/config.json"), JSON.stringify(config)); }
  const r = spawnSync(process.execPath, [cli, "render", name, "--target", "graphic", "--json", "--out", "out", ...flags], { cwd: dir, encoding: "utf8" });
  const env = r.stdout.startsWith("{") ? JSON.parse(r.stdout) : null;
  return { code: r.status, stderr: r.stderr, env, dir, of: (id) => env.checks.filter((c) => c.id === id), bad: (id) => env.checks.some((c) => c.id === id && c.status === "FAIL") };
}

test("usage: a size or preset is needed, and graphic flags stay out of web renders", (t) => {
  assert.equal(run(t, "<p>x</p>", { flags: [] }).code, 2);
  assert.equal(run(t, "<p>x</p>", { flags: ["--preset", "nope"] }).code, 2);
  const web = spawnSync(process.execPath, [cli, "render", "x.html", "--size", "10x10"], { encoding: "utf8" });
  assert.equal(web.status, 2); assert.match(web.stderr, /requires --target graphic/);
  assert.deepEqual(parseInsets("4"), [4, 4, 4, 4]);
  for (const p of presets()) { assert.equal(p.safe.length, 4); assert.match(p.readAt, /^\d{4}-\d\d-\d\d$/); }
});

test("pixel contrast takes the worst part of an uneven background", () => {
  const img = { width: 20, height: 20, data: Buffer.alloc(1600, 255) };
  for (let y = 0; y < 20; y++) for (let x = 0; x < 10; x++) img.data.set([120, 120, 120, 255], (y * 20 + x) * 4);
  const r = contrastOverPixels([1, 1, 1, 1], 1, [{ x: 0, y: 0, width: 20, height: 20 }], img);
  assert.ok(r.worst < 1.01); assert.ok(r.median >= 1);
});

test("real browser: a correct French poster passes and is saved at the exact size", { skip: none, timeout: 120000 }, (t) => {
  const r = run(t, poster("<h1>L’été à cœur ouvert, « déjà » là !</h1>"));
  assert.equal(r.code, 0, JSON.stringify(r.env.checks.filter((c) => c.status === "FAIL")));
  const shot = decodePng(readFileSync(join(r.dir, "out", r.env.measurements[0].value.path)));
  assert.deepEqual([shot.width, shot.height], [1080, 1350]);
  assert.equal(r.env.run.inputs[0].path, "poster.html");
});

test("real browser: wrong size, text off the board, unsafe text, tiny text and a missing font are found", { skip: none, timeout: 120000 }, (t) => {
  assert.ok(run(t, poster("<h1>Un</h1>", "body{height:1200px}")).bad("graphic-size"));
  assert.ok(run(t, poster("<h1>Anticonstitutionnellement</h1>", "h1{white-space:nowrap}")).bad("graphic-bounds"));
  const story = run(t, poster("<h1>Offre du jour</h1><p style='position:absolute;left:80px;top:1700px;font-size:20px'>Voir le lien</p>", "body{height:1920px}h1{top:400px}"), { flags: ["--preset", "vertical"] });
  assert.equal(story.of("graphic-safe-zone")[0].evidence.offenders.length, 2); // the title starts at x 80, the zone at 120
  assert.equal(story.of("graphic-min-text")[0].status, "FAIL"); assert.equal(story.of("graphic-min-text")[0].certainty, "lead");
  assert.ok(run(t, poster("<h1>Bonjour</h1>", 'h1{font-family:"No Such Font",sans-serif}')).bad("render-font-fallback"));
});

test("real browser: text over a gradient is measured, not skipped; gradient lettering is skipped with a reason", { skip: none, timeout: 120000 }, (t) => {
  const over = (css) => run(t, poster("<h1>Hello there, good morning</h1>", css, "en"));
  const weak = over("body{background:linear-gradient(90deg,#fff,#000)}h1{color:#fff}");
  assert.equal(weak.of("render-contrast-text")[0].status, "FAIL");
  assert.equal(over("body{background:linear-gradient(90deg,#222,#000)}h1{color:#fff}").of("render-contrast-text")[0].status, "PASS");
  assert.equal(over("h1{background:linear-gradient(red,blue);-webkit-background-clip:text;color:transparent}").of("render-contrast-text")[0].status, "SKIPPED");
});

test("real browser: SVG artboards work, and Arabic checks run only when the project asks for them", { skip: none, timeout: 120000 }, (t) => {
  const svg = run(t, '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 540 675"><rect width="540" height="675" fill="#fff"/><text x="40" y="100" font-size="40" font-family="DejaVu Sans" fill="#111">Bonjour</text></svg>', { name: "poster.svg" });
  assert.equal(svg.code, 0, JSON.stringify(svg.env?.checks.filter((c) => c.status === "FAIL")) + svg.stderr);
  const arabic = "<h1 lang='ar' dir='rtl' style='line-height:1;height:60px;overflow:hidden'>أهلا وسهلا بكم</h1>";
  assert.equal(run(t, poster(arabic)).of("render-arabic-typography").length, 0);
  const rtl = run(t, poster(arabic), { config: { schema_version: "1.0", tier: "lite", locales: ["ar"], rtl: true, surfaces: ["graphic"] } });
  assert.ok(rtl.bad("render-arabic-typography")); assert.ok(rtl.bad("render-clipped-text"));
});

test("real browser: a cropped picture and tight headline spacing are fine, a cropped word is not", { skip: none, timeout: 120000 }, (t) => {
  const big = "<div style='position:absolute;right:-90px;bottom:-60px;width:700px;height:700px;background:#1f3d2b'></div>";
  // The line box starts at 58, above the zone at 60; the letters start lower.
  const good = run(t, poster(`<h1>Déposé ici,<br>reçu là-bas.</h1>${big}`, "h1{left:72px;top:72px;font-size:120px;line-height:1}"), { flags: ["--size", "1080x1350", "--safe", "60"] });
  assert.equal(good.code, 0, JSON.stringify(good.env.checks.filter((c) => c.status === "FAIL")));
  const cut = run(t, poster("<div style='position:absolute;left:80px;top:80px;width:300px;height:200px;overflow:hidden;white-space:nowrap;font-size:80px'>Livraison rapide</div>"));
  assert.match(cut.of("render-clipped-text")[0].message, /Livraison rapide/);
});

test("real browser: a blank board and words nobody can see fail; words in CSS content are skipped", { skip: none, timeout: 120000 }, (t) => {
  const seen = (html, css) => run(t, poster(html, css));
  assert.match(seen("").of("graphic-visible")[0].message, /one flat colour/);
  const photo = "<div style='position:absolute;left:0;top:900px;width:1080px;height:450px;background:#1f3d2b'></div>";
  const covered = seen(`${photo}<h1>Samedi 7 h</h1><div style='position:absolute;left:0;top:0;width:1080px;height:700px;background:#f4efe6'></div>`);
  assert.match(covered.of("graphic-visible")[0].message, /Samedi 7 h/);
  assert.ok(seen(`${photo}<h1>Samedi 7 h</h1>`, "h1{clip-path:inset(0 100% 0 0)}").bad("graphic-visible"));
  const css = seen("<h1>Pain</h1><p class='x'></p>", ".x::before{content:'Prix 5000 GNF';color:#f4efe6}");
  assert.equal(css.of("render-contrast-text").find((c) => c.status === "SKIPPED").reason, "text-in-css-content");
  const fine = seen("<h1>Pain</h1><i data-decorative style='font-size:200px'>PAIN</i>", "h1::before{content:'→ '}");
  assert.equal(fine.code, 0); assert.match(fine.env.limits.join(" "), /Marked as decoration[^]*PAIN/);
});
