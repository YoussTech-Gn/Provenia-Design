// mark-sheet: logo sketches on one page, in an order that a seed repeats.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { shuffle } from "../skills/provenia/scripts/cmd/mark-sheet.mjs";
import { resolveBackend } from "../skills/provenia/scripts/lib/browser.mjs";
import { decodePng } from "../skills/provenia/scripts/lib/png.mjs";

const cli = fileURLToPath(new URL("../skills/provenia/scripts/provenia.mjs", import.meta.url));
const browser = resolveBackend().backend !== "none";
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${body}</svg>`;

function project(count, run) {
  const root = mkdtempSync(join(tmpdir(), "provenia-sheet-"));
  try {
    const files = Array.from({ length: count }, (_, i) => { const f = join(root, `s${i}.svg`); writeFileSync(f, svg(`<rect width="${20 + 5 * i}" height="100" fill="#c00"/>`)); return f; });
    run({ root, files, sheet: (...args) => spawnSync(process.execPath, [cli, "mark-sheet", "--root", root, ...args], { encoding: "utf8" }) });
  } finally { rmSync(root, { recursive: true, force: true }); }
}

test("a seed repeats its order and keeps every sketch", () => {
  const items = [..."abcdefghi"];
  assert.deepEqual(shuffle(items, 7), shuffle(items, 7));
  assert.notDeepEqual(shuffle(items, 7), shuffle(items, 8));
  assert.deepEqual(shuffle(items, 7).sort(), items);
});

test("bad input is a named usage error and writes nothing", () => project(2, ({ root, files, sheet }) => {
  const bad = join(root, "bad.svg");
  writeFileSync(bad, "<svg");
  for (const [args, message] of [[[files[0]], /2 to 16/], [Array(17).fill(files[0]), /2 to 16/], [[files[0], files[0]], /twice/], [[files[0], join(root, "none.svg")], /cannot read/],
    [[files[0], bad], /bad\.svg/], [[...files, "--seed", "x"], /--seed/], [[...files, "--out", join(root, "sheet.jpg")], /\.png/]]) {
    const r = sheet(...args);
    assert.equal(r.status, 2, r.stderr);
    assert.match(r.stderr, message);
  }
  assert.equal(existsSync(join(root, ".provenia")), false);
}));

test("without a browser it exits 3 and writes nothing", () => project(2, ({ root, files, sheet }) => {
  assert.equal(sheet(...files, "--backend", "none").status, 3);
  assert.equal(existsSync(join(root, ".provenia")), false);
}));

test("the sheet has one cell per sketch, no colour, and a key beside it", { skip: !browser && "no browser" }, () => project(9, ({ root, files, sheet }) => {
  const r = sheet(...files, "--seed", "7");
  assert.equal(r.status, 0, r.stderr);
  const dir = join(root, ".provenia/sketches"), key = JSON.parse(readFileSync(join(dir, "sheet.json"), "utf8")), png = decodePng(readFileSync(join(dir, "sheet.png")));
  assert.deepEqual(readdirSync(dir).sort(), ["sheet.json", "sheet.png"]);
  assert.deepEqual([png.width, png.height], [1040, 780]);
  assert.deepEqual(key.order.map((o) => o.number), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual(key.order.map((o) => o.path), shuffle(files.map((_, i) => `s${i}.svg`), 7));
  const at = (x, y) => [...png.data.subarray((y * png.width + x) * 4, (y * png.width + x) * 4 + 3)];
  key.order.forEach((_, i) => { const [red, green, blue] = at((i % 4) * 260 + 40, Math.floor(i / 4) * 260 + 100); assert.ok(red < 128 && red === green && green === blue, `cell ${i + 1}`); });
  assert.deepEqual(at(260 + 40, 520 + 100), [255, 255, 255]);
}));
