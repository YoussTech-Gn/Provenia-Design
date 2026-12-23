// email-audit and print-audit. The Poppler text below is copied from real pdfinfo, pdffonts and
// pdfimages runs on a WeasyPrint file, so the parsers are tested without Poppler installed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { deflateSync } from "node:zlib";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { staticEmailChecks } from "../skills/provenia/scripts/cmd/email-audit.mjs";
import { hasOutputIntent, parseFonts, parseImages, parseInfo, printChecks } from "../skills/provenia/scripts/cmd/print-audit.mjs";
import { resolveBackend } from "../skills/provenia/scripts/lib/browser.mjs";

const cli = fileURLToPath(new URL("../skills/provenia/scripts/provenia.mjs", import.meta.url));
const none = resolveBackend().backend === "none" && "no-browser";
const email = (body, head = "") => `<!doctype html><html lang="fr"><head><meta charset="utf-8">${head}</head><body style="margin:0;background-color:#ffffff"><table role="presentation" width="100%" style="max-width:600px"><tr><td style="font-family:Arial,sans-serif;font-size:16px;color:#222222">${body}</td></tr></table></body></html>`;
const good = email('<img src="https://cdn.example.com/a.png" width="560" alt="Atelier"><p>Votre place est réservée pour samedi à 14 h.</p><a href="https://example.com/go" style="color:#0b4f6c">Voir le billet</a>');
const failed = (html) => staticEmailChecks(html).filter((c) => c.status === "FAIL").map((c) => c.id);

test("a table-based French email passes every static check", () => assert.deepEqual(failed(good), []));

test("client-hostile markup is found; comments and Outlook conditionals are read correctly", () => {
  const cases = [["<div style='display:flex'>a</div>", "email-layout"], ["<p style='position:absolute'>a</p>", "email-layout"], ["<script>x()</script>", "email-active-content"], ["<form></form>", "email-active-content"], ["<img src='https://a.example/x.png' width='10'>", "email-alt"], ["<img src='https://a.example/x.png' alt='' style='width:10px'>", "email-image-size"], ["<a href='#'>Voir</a>", "email-links"], ["<a href='/offres'>Voir</a>", "email-links"], ["<img src='a.png' width='10' alt=''>", "email-image-source"]];
  for (const [body, id] of cases) assert.ok(failed(good.replace("</td>", `${body}</td>`)).includes(id), `${id}: ${body}`);
  assert.deepEqual(failed(good.replace("</td>", "<!-- <script>old</script> --></td>")), []);
  assert.ok(failed(good.replace("</td>", "<!--[if mso]><div style='float:left'>a</div><![endif]--></td>")).includes("email-layout"));
  assert.ok(failed(good.replace("</head>", "<style>.row{display:grid}</style></head>")).includes("email-layout"));
  assert.ok(failed(good + " ".repeat(103 * 1024)).includes("email-size"));
});

test("real browser: images blocked, narrow screens and dark mode", { skip: none, timeout: 120000 }, (t) => {
  const dir = mkdtempSync(join(tmpdir(), "prov-email-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const run = (html) => { writeFileSync(join(dir, "mail.html"), html); const r = spawnSync(process.execPath, [cli, "email-audit", "mail.html", "--json", "--out", "out"], { cwd: dir, encoding: "utf8" }); const env = JSON.parse(r.stdout); return { code: r.status, get: (id) => env.checks.find((c) => c.id === id) }; };
  assert.equal(run(good).code, 0);
  const pictureOnly = run(email('<a href="https://example.com/go"><img src="https://cdn.example.com/all.png" width="560" alt=""></a>'));
  assert.equal(pictureOnly.get("email-images-blocked").status, "FAIL");
  assert.equal(run(good.replace("</td>", '<table role="presentation" width="600"><tr><td>x</td></tr></table></td>')).get("email-overflow-x").status, "FAIL");
  const dark = run(good.replace("</head>", "<style>@media (prefers-color-scheme:dark){td{color:#333!important}body{background-color:#111!important}}</style></head>"));
  assert.equal(dark.get("email-contrast").status, "PASS"); assert.equal(dark.get("email-contrast-dark").status, "FAIL");
});

const INFO = `Pages:           1
Page    1 MediaBox:     -8.50    -8.50   603.78   850.39
Page    1 CropBox:      -8.50    -8.50   603.78   850.39
Page    1 BleedBox:     -8.50    -8.50   603.78   850.39
Page    1 TrimBox:       0.00     0.00   595.28   841.89
`;
const FONTS = `name                                 type              encoding         emb sub uni object ID
------------------------------------ ----------------- ---------------- --- --- --- ---------
UWGIWA+DejaVu-Sans-Bold              CID TrueType      Identity-H       yes yes yes     13  0
Helvetica                            Type 1            WinAnsi          no  no  no       9  0
`;
const IMAGES = `page   num  type   width height color comp bpc  enc interp  object ID x-ppi y-ppi size ratio
--------------------------------------------------------------------------------------------
   1     0 image     300   200  rgb     3   8  image  yes       17  0    76    76 1283B 0.7%
   1     1 smask     300   200  gray    1   8  image  no        18  0    76    76  120B 0.2%
`;
const want = { trim: [210, 297], bleed: 3, minPpi: 300 };
const verdict = (data, w = want) => Object.fromEntries(printChecks(data, w).map((c) => [c.id, c.status]));

test("page boxes, fonts and images are read from Poppler's output", () => {
  const info = parseInfo(INFO);
  assert.deepEqual(info.pages[0].TrimBox, [0, 0, 595.28, 841.89]);
  assert.deepEqual(parseFonts(FONTS), [{ name: "UWGIWA+DejaVu-Sans-Bold", embedded: true }, { name: "Helvetica", embedded: false }]);
  assert.deepEqual(parseImages(IMAGES).map((i) => [i.width, i.ppi]), [[300, 76]]);
  assert.deepEqual(verdict({ info, fonts: parseFonts(FONTS), images: parseImages(IMAGES), hasIntent: false }), { "print-trim": "PASS", "print-bleed": "PASS", "print-fonts": "FAIL", "print-resolution": "FAIL", "print-colour": "FAIL" });
  assert.equal(verdict({ info, fonts: [], images: [], hasIntent: true }, { ...want, trim: [148, 210] })["print-trim"], "FAIL");
  const flush = parseInfo("Pages: 1\nPage 1 MediaBox: 0 0 595.28 841.89\nPage 1 TrimBox: 0 0 595.28 841.89\n");
  assert.equal(verdict({ info: flush, fonts: [], images: [], hasIntent: true })["print-bleed"], "FAIL");
});

test("an output intent is found in plain and compressed objects", () => {
  const packed = Buffer.concat([Buffer.from("1 0 obj <</Type /ObjStm>>\nstream\n"), deflateSync(Buffer.from("<</Type/Catalog/OutputIntents[3 0 R]>>")), Buffer.from("\nendstream")]);
  assert.equal(hasOutputIntent(Buffer.from("<</OutputIntents []>>")), true);
  assert.equal(hasOutputIntent(packed), true);
  assert.equal(hasOutputIntent(Buffer.from("%PDF-1.7 /ObjStm stream\nxx endstream")), false);
});

test("print-audit usage errors", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "prov-print-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, "a.pdf"), "not a pdf");
  for (const args of [["a.pdf"], ["a.pdf", "--trim", "210x297"], []]) assert.equal(spawnSync(process.execPath, [cli, "print-audit", ...args], { cwd: dir }).status, 2);
});
