// provenia print-audit <file.pdf> --trim 210x297 [--bleed 3] [--min-ppi 300] [--root <dir>]
// Reads page boxes, fonts, images and output intent from a PDF through Poppler (pdfinfo, pdffonts,
// pdfimages). It is not a preflight: the gate also needs one that the user recorded (rule G23).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { constants, inflateSync } from "node:zlib";
import { spawnSync } from "node:child_process";
import { parseArgs, UsageError } from "../lib/args.mjs";
import { finish, inputFile } from "../lib/artifact-io.mjs";
import { createEnvelope, addCheck, addMeasurement, skipAll, writeEnvelope, exitCodeFor, EXIT } from "../lib/envelope.mjs";

export const PRINT_CHECKS = Object.freeze(["print-trim", "print-bleed", "print-fonts", "print-resolution", "print-colour"]);
const MM = 25.4 / 72;
const round = (n) => Math.round(n * 100) / 100;

// `pdfinfo -box -f 1 -l N` -> { pages: [{ TrimBox: [x0,y0,x1,y1], … }], subtype }
export function parseInfo(text) {
  const pages = [];
  for (const m of text.matchAll(/^Page\s+(\d+)\s+(MediaBox|CropBox|BleedBox|TrimBox|ArtBox):\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)/gm)) (pages[m[1] - 1] ??= {})[m[2]] = m.slice(3).map(Number);
  return { count: Number(/^Pages:\s+(\d+)/m.exec(text)?.[1] ?? 0), pages, subtype: /^PDF subtype:\s+(.+)$/m.exec(text)?.[1].trim() ?? null };
}
// Poppler prints fixed columns; the dashes under the header give their positions.
function table(text) {
  const lines = text.split(/\r?\n/), rule = lines.findIndex((l) => /^-{3,}/.test(l));
  return { lines: rule < 0 ? [] : lines.slice(rule + 1).filter((l) => l.trim()), rule: lines[rule] ?? "", header: lines[rule - 1] ?? "" };
}
export function parseFonts(text) {
  return table(text).lines.map((l) => { const m = /^(.*?)\s+(yes|no)\s+(yes|no)\s+(yes|no)\s+\d+\s+\d+\s*$/.exec(l); return m ? { name: m[1].trim().split(/\s{2,}/)[0], embedded: m[2] === "yes" } : null; }).filter(Boolean);
}
export function parseImages(text) {
  return table(text).lines.map((l) => { const c = l.trim().split(/\s+/); const [page, , type, width, height, color] = c; return { page: +page, type, width: +width, height: +height, color, ppi: Math.min(+c.at(-4), +c.at(-3)) }; }).filter((i) => i.type === "image" && Number.isFinite(i.ppi));
}

// The catalog may be plain or inside a compressed object stream, so both are searched.
export function hasOutputIntent(bytes) {
  if (bytes.includes("/OutputIntents")) return true;
  for (let at = bytes.indexOf("/ObjStm"); at >= 0; at = bytes.indexOf("/ObjStm", at + 7)) {
    const start = bytes.indexOf("stream", at) + 6, end = bytes.indexOf("endstream", start);
    if (start < 6 || end < 0) continue;
    const skip = bytes[start] === 13 ? 2 : 1;
    try { if (inflateSync(bytes.subarray(start + skip, end), { finishFlush: constants.Z_SYNC_FLUSH, maxOutputLength: 32 * 1024 * 1024 }).includes("/OutputIntents")) return true; } catch { /* Not Flate, or damaged. */ }
  }
  return false;
}

export function printChecks({ info, fonts, images, hasIntent }, { trim, bleed, minPpi }) {
  const mm = (b) => [round((b[2] - b[0]) * MM), round((b[3] - b[1]) * MM)], checks = [];
  const add = (id, offenders, message, evidence = {}, extra = {}) => checks.push({ id, status: offenders.length ? "FAIL" : "PASS", blocking: true, evidence: { ...evidence, offenders: offenders.slice(0, 20) }, ...(offenders.length ? { message } : {}), ...extra });
  const size = info.pages.map((p) => mm(p.TrimBox ?? p.CropBox ?? p.MediaBox));
  add("print-trim", info.pages.length ? size.flatMap((s, i) => (Math.abs(s[0] - trim[0]) <= 0.5 && Math.abs(s[1] - trim[1]) <= 0.5 ? [] : [`page ${i + 1}: ${s.join("x")} mm`])) : ["no page boxes"], `the trimmed page must be ${trim.join("x")} mm`, { expected: trim, pages: info.count });
  // Each side is measured from trim to bleed; without a BleedBox the media edge is the most there can be.
  add("print-bleed", info.pages.flatMap((p, i) => {
    const t = p.TrimBox ?? p.MediaBox, b = p.BleedBox ?? p.MediaBox, sides = [t[0] - b[0], t[1] - b[1], b[2] - t[2], b[3] - t[3]].map((v) => round(v * MM));
    return Math.min(...sides) >= bleed - 0.1 ? [] : [`page ${i + 1}: ${Math.min(...sides)} mm on the tightest side`];
  }), `artwork must continue ${bleed} mm past the trim on every side`, { expected: bleed });
  add("print-fonts", fonts.filter((f) => !f.embedded).map((f) => f.name), "embed every font or convert it to outlines; a missing font is replaced at the printer", { fonts: fonts.length });
  add("print-resolution", images.filter((i) => i.ppi < minPpi).map((i) => `page ${i.page}: ${i.width}x${i.height} at ${i.ppi} ppi`), `images must be at least ${minPpi} ppi at their printed size`, { images: images.length, minPpi });
  const rgb = images.filter((i) => i.color === "rgb").length;
  const offenders = hasIntent ? [] : ["no output intent: the file does not say which press or paper it was prepared for"];
  add("print-colour", offenders, "ask the printer for the ICC profile and export as PDF/X with it", { subtype: info.subtype, rgbImages: rgb });
  return checks;
}

export async function main(argv) {
  const { flags, positionals } = parseArgs(argv, { root: { type: "string", default: "." }, trim: { type: "string" }, bleed: { type: "string", default: "3" }, "min-ppi": { type: "string", default: "300" } });
  if (positionals.length !== 1) throw new UsageError("print-audit needs one PDF file");
  const trim = /^(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)$/.exec(flags.trim ?? "")?.slice(1).map(Number);
  if (!trim) throw new UsageError("--trim needs the finished size in millimetres, for example --trim 210x297");
  const bleed = Number(flags.bleed), minPpi = Number(flags["min-ppi"]);
  if (!(bleed >= 0) || !(minPpi > 0)) throw new UsageError("--bleed and --min-ppi must be positive numbers");
  const root = resolve(flags.root), { file, path, input } = inputFile(root, positionals[0]);
  if (readFileSync(file).subarray(0, 1024).indexOf("%PDF-") < 0) throw new UsageError(`${positionals[0]} is not a PDF`);
  const env = createEnvelope({ tool: "print-audit", target: path, surface: "print", argv, inputs: [input], scope: `${trim.join("x")}mm`,
    limits: ["Not a PDF/X conformance test and not a printer's preflight.", "Overprint, ink coverage, rich-black text and spot colours are not inspected."] });
  if (minPpi < 300 || bleed < 3) env.limits.push(`Checked against ${minPpi} ppi and ${bleed} mm bleed, below the usual 300 ppi and 3 mm; confirm these limits with the printer.`);
  const out = writeEnvelope(env, { out: flags.out, root, file: "print.json" });
  const tool = (name, args) => { const r = spawnSync(name, args, { encoding: "utf8", windowsHide: true, maxBuffer: 64 * 1024 * 1024 }); return r.error?.code === "ENOENT" ? null : r; };
  const first = tool("pdfinfo", [file]);
  if (!first) { skipAll(env, PRINT_CHECKS, "no-poppler"); finish(env, out, flags); return EXIT.NO_CAPABILITY; }
  if (first.status !== 0) throw new UsageError(`pdfinfo cannot read ${positionals[0]}: ${first.stderr.trim().split("\n")[0]}`);
  const count = parseInfo(first.stdout).count, boxes = tool("pdfinfo", ["-box", "-f", "1", "-l", String(count), file]), fonts = tool("pdffonts", [file]), images = tool("pdfimages", ["-list", file]);
  if (!fonts || !images) { skipAll(env, PRINT_CHECKS, "no-poppler"); finish(env, out, flags); return EXIT.NO_CAPABILITY; }
  const info = parseInfo(boxes.stdout);
  const hasIntent = hasOutputIntent(readFileSync(file)) || /PDF\/X/i.test(info.subtype ?? "");
  const list = printChecks({ info, fonts: parseFonts(fonts.stdout), images: parseImages(images.stdout), hasIntent }, { trim, bleed, minPpi });
  for (const c of list) addCheck(env, c);
  for (const [i, p] of info.pages.entries()) if (p.TrimBox) addMeasurement(env, { kind: "print-trim", value: [round((p.TrimBox[2] - p.TrimBox[0]) * MM), round((p.TrimBox[3] - p.TrimBox[1]) * MM)], unit: "mm", class: "MEASURED", source: { page: i + 1 }, method: "pdfinfo -box" });
  finish(env, out, flags);
  return exitCodeFor(env);
}
