// provenia mark-sheet <a.svg> <b.svg> ... [--seed <n>] [--out <sheet.png>] [--root <dir>] [--backend auto|playwright|cdp|none]
// Puts 2 to 16 logo sketches on one numbered page, without colour and in a shuffled order, so that the
// choice is made on drawings. Sketches are not evidence: no envelope, no check, no effect on the gate.
import { randomInt } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs, UsageError } from "../lib/args.mjs";
import { projectPath } from "../lib/artifact-io.mjs";
import { resolveBackend } from "../lib/browser.mjs";
import { EXIT } from "../lib/envelope.mjs";
import { stableStringify } from "../lib/hash.mjs";
import { dataUri, openStill } from "../lib/render/still.mjs";
import { staticMarkChecks } from "../lib/svg/static-checks.mjs";

export const LIMITS = Object.freeze({ min: 2, max: 16 });
const CELL = 260, COLUMNS = 4, MAX_SEED = 2 ** 32;

// Fisher-Yates with mulberry32: the same seed always gives the same order.
export function shuffle(items, seed) {
  let a = seed >>> 0;
  const random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  return list;
}

function sheet(uris, columns) {
  const cells = uris.map((uri, i) => `<section><img class="large" src="${uri}"><img class="small" src="${uri}"><p>${i + 1}</p></section>`).join("");
  return `<!doctype html><meta charset="utf-8"><style>*{margin:0;box-sizing:border-box}body{width:${columns * CELL}px;display:grid;grid-template-columns:repeat(${columns},${CELL}px);background:#fff}
section{position:relative;height:${CELL}px;border:1px solid #ddd}img{position:absolute;object-fit:contain;filter:grayscale(1)}.large{left:30px;top:12px;width:200px;height:200px}.small{right:12px;bottom:10px;width:28px;height:28px}
p{position:absolute;left:12px;bottom:10px;font:600 15px/1 sans-serif;color:#222}</style>${cells}`;
}

export async function main(argv) {
  const { flags, positionals } = parseArgs(argv, { seed: { type: "string" }, root: { type: "string", default: "." }, backend: { type: "string", default: "auto" } });
  if (positionals.length < LIMITS.min || positionals.length > LIMITS.max) throw new UsageError(`mark-sheet needs ${LIMITS.min} to ${LIMITS.max} SVG files, got ${positionals.length}`);
  const seed = flags.seed === undefined ? randomInt(MAX_SEED) : Number(flags.seed);
  if (!Number.isInteger(seed) || seed < 0 || seed >= MAX_SEED || flags.seed === "") throw new UsageError("--seed must be a whole number from 0 to 4294967295");
  if (flags.out && !/\.png$/i.test(flags.out)) throw new UsageError("--out must end in .png");
  const root = resolve(flags.root), files = positionals.map((given) => resolve(given));
  if (new Set(files).size !== files.length) throw new UsageError("the same file is listed twice");
  const sketches = files.map((file, i) => {
    if (!existsSync(file)) throw new UsageError(`cannot read ${positionals[i]}`);
    const source = readFileSync(file, "utf8");
    const broken = staticMarkChecks(source).checks.find((c) => ["mark-svg-valid", "mark-viewbox"].includes(c.id) && c.status !== "PASS");
    if (broken) throw new UsageError(`${positionals[i]}: ${broken.message ?? broken.id}`);
    return { path: projectPath(root, file), uri: dataUri(source, "image/svg+xml") };
  });
  const resolution = resolveBackend(flags.backend);
  if (resolution.backend === "none") { process.stderr.write("mark-sheet: no browser found, so no sheet was drawn\n"); return EXIT.NO_CAPABILITY; }
  const order = shuffle(sketches, seed), columns = Math.min(COLUMNS, order.length);
  const out = flags.out ? resolve(flags.out) : join(root, ".provenia/sketches/sheet.png");
  const size = { width: columns * CELL, height: Math.ceil(order.length / columns) * CELL };
  // <img> never runs scripts and never loads other files, so an unsafe SVG stays inert here.
  const still = await openStill(resolution);
  let png;
  try {
    await still.size(size.width, size.height);
    await still.html(sheet(order.map((s) => s.uri), columns));
    png = await still.shot(size);
  } finally { await still.close(); }
  const key = { seed, order: order.map((s, i) => ({ number: i + 1, path: s.path })) };
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, png);
  writeFileSync(out.replace(/\.png$/i, ".json"), stableStringify(key) + "\n");
  if (flags.json) process.stdout.write(stableStringify(key) + "\n");
  else if (!flags.quiet) process.stdout.write(`mark-sheet: ${order.length} sketches; ${out}\nThe numbers are explained in the .json file beside it. Choose from the picture first.\n`);
  return 0;
}
