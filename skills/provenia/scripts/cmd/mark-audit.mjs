// provenia mark-audit <file.svg> [--background <hex>] [--root <dir>] [--backend auto|playwright|cdp|none]
// Audits one SVG mark: what the file contains, then what it looks like at 256, 64, 32 and 16 px.
// Writes mark.json and a contact sheet for the reviewer. It does not judge taste or check trademarks.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs, UsageError } from "../lib/args.mjs";
import { parseColor, relativeLuminance, toHex } from "../lib/color.mjs";
import { createEnvelope, addCheck, addMeasurement, skipAll, writeEnvelope, exitCodeFor, EXIT } from "../lib/envelope.mjs";
import { resolveBackend } from "../lib/browser.mjs";
import { projectPath, finish } from "../lib/artifact-io.mjs";
import { sha256 } from "../lib/hash.mjs";
import { decodePng } from "../lib/png.mjs";
import { staticMarkChecks } from "../lib/svg/static-checks.mjs";
import { alphaMap, inkContrast, inkMap, regions, survival } from "../lib/svg/pixels.mjs";
import { openStill, dataUri, escapeHtml } from "../lib/render/still.mjs";

export const RENDER_CHECKS = Object.freeze(["mark-visible", "mark-clipping", "mark-contrast", "mark-one-colour", "mark-small-size"]);
export const SIZES = Object.freeze([64, 32, 16]);
const BASE = 256;
const MIN_INK = 16; // Fewer pixels than this in a 256 px render is a speck, not a mark.

// Size the box so its longer side is `n`; wide wordmarks keep their proportions.
const box = ([, , w, h], n) => (w >= h ? { width: n, height: Math.max(1, Math.round(n * h / w)) } : { width: Math.max(1, Math.round(n * w / h)), height: n });
const page = (uri, { width, height }) => `<!doctype html><style>*{margin:0}img{display:block;width:${width}px;height:${height}px}</style><img src="${uri}">`;

// The same file with room around it, to see ink that the viewBox cuts off. Only the root start tag changes.
function withMargin(source, viewBox, share) {
  const [x, y, w, h] = viewBox, m = share * Math.max(w, h);
  const body = source.replace(/<!--[\s\S]*?-->/g, "");
  return body.replace(/<((?:[\w-]+:)?svg)\b((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/, (_, tag, attrs, end) =>
    `<${tag}${attrs.replace(/\s(?:viewBox|width|height|preserveAspectRatio)\s*=\s*(?:"[^"]*"|'[^']*')/g, "")} viewBox="${x - m} ${y - m} ${w + 2 * m} ${h + 2 * m}"${end}>`);
}

function contactSheet(name, uri, viewBox, background) {
  const img = (n, css = "") => { const b = box(viewBox, n); return `<img src="${uri}" style="width:${b.width}px;height:${b.height}px;${css}">`; };
  const row = (label, css, filter = "") => `<section style="${css}"><p>${label}</p><div>${[128, 64, 32, 16].map((n) => img(n, filter)).join("")}</div></section>`;
  return `<!doctype html><meta charset="utf-8"><style>*{margin:0;box-sizing:border-box}body{width:900px;font:12px/1.4 sans-serif;color:#222;background:#fff}
h1{font-size:14px;padding:16px 24px}main{display:grid;grid-template-columns:1fr 1fr}section{padding:16px 24px;height:190px}div{display:flex;align-items:center;gap:20px;margin-top:8px}</style>
<h1>${escapeHtml(name)}: 128, 64, 32 and 16 px</h1><main>
${row(`As drawn on ${background}`, `background:${background};color:${relativeLuminance(parseColor(background)) > 0.18 ? "#222" : "#ddd"}`)}
${row("As drawn on #111111", "background:#111;color:#ddd")}
${row("One colour", "background:#fff", "filter:brightness(0)")}
${row("Reversed", "background:#111;color:#ddd", "filter:brightness(0) invert(1)")}
${row("Blurred: does the outline hold?", "background:#fff", "filter:blur(3px)")}
${row("Mirrored: any unwanted reading?", "background:#fff", "transform:scaleX(-1)")}</main>`;
}

export async function main(argv) {
  const { flags, positionals } = parseArgs(argv, { background: { type: "string", default: "#FFFFFF" }, root: { type: "string", default: "." }, backend: { type: "string", default: "auto" } });
  if (positionals.length !== 1) throw new UsageError("mark-audit needs one SVG file");
  let background;
  try { background = parseColor(flags.background); } catch (e) { throw new UsageError(e.message); }
  if (background[3] !== 1) throw new UsageError("--background must be opaque");
  const hex = toHex(background), root = resolve(flags.root), file = resolve(positionals[0]);
  if (!existsSync(file)) throw new UsageError(`cannot read ${positionals[0]}`);
  const bytes = readFileSync(file), source = bytes.toString("utf8"), path = projectPath(root, file);
  const resolution = resolveBackend(flags.backend);
  const env = createEnvelope({ tool: "mark-audit", target: path, surface: "mark", argv, backend: resolution.backend, inputs: [{ path, sha256: sha256(bytes) }],
    limits: ["Checks the file and its legibility. Distinctiveness, taste and accidental readings need a reviewer.", "No trademark or similarity search was made.", "Small sizes are one browser's antialiasing at 1x; other renderers differ slightly."] });
  const result = staticMarkChecks(source);
  for (const c of result.checks) addCheck(env, c);
  const out = writeEnvelope(env, { out: flags.out, root, file: "mark.json" });
  const unsafe = result.checks.some((c) => ["mark-svg-valid", "mark-viewbox"].includes(c.id) && c.status !== "PASS");
  if (unsafe || resolution.backend === "none") {
    skipAll(env, RENDER_CHECKS, unsafe ? "svg-invalid" : "no-browser");
    finish(env, out, flags);
    return unsafe ? EXIT.BLOCKING_FAIL : exitCodeFor(env) || EXIT.NO_CAPABILITY;
  }
  // <img> never runs scripts and never loads other files, so an unsafe SVG stays inert here.
  const { viewBox } = result, uri = dataUri(source, "image/svg+xml");
  const still = await openStill(resolution);
  try {
    const render = async (src, size) => {
      await still.size(size.width, size.height);
      await still.html(page(src, size));
      return decodePng(await still.shot({ ...size, transparent: true }));
    };
    const large = await render(uri, box(viewBox, BASE)), map = inkMap(large, background);
    const contrast = inkContrast(large, background), strongest = contrast.max;
    // 1.25:1 is only "is anything there": the blank and white-on-white cases sit at 1.
    const visible = contrast.pixels >= MIN_INK && strongest >= 1.25;
    addCheck(env, { id: "mark-visible", status: visible ? "PASS" : "FAIL", blocking: true, evidence: { background: hex, inkPixels: contrast.pixels, strongestContrast: round(strongest) },
      ...(visible ? {} : { message: contrast.pixels > 0 && contrast.pixels < MIN_INK ? `only ${contrast.pixels} pixels are drawn at ${BASE} px; check the viewBox` : `nothing can be seen on ${hex}; pass --background for a reversed version` }) });
    if (!visible) skipAll(env, RENDER_CHECKS.slice(1), "mark-not-visible");
    else {
      const share = 0.1, wide = box([0, 0, viewBox[2] + 2 * share * Math.max(viewBox[2], viewBox[3]), viewBox[3] + 2 * share * Math.max(viewBox[2], viewBox[3])], Math.round(BASE * (1 + 2 * share)));
      const outer = await render(dataUri(withMargin(source, viewBox, share), "image/svg+xml"), wide);
      const m = share * BASE; // viewBox edge in the wider picture, in pixels
      let cut = 0;
      for (let y = 0; y < outer.height; y++) for (let x = 0; x < outer.width; x++) {
        const outside = x < m - 1.5 || y < m - 1.5 || x > outer.width - m + 0.5 || y > outer.height - m + 0.5;
        if (outside && outer.data[(y * outer.width + x) * 4 + 3] > 64) cut++;
      }
      addCheck(env, { id: "mark-clipping", status: cut > 4 ? "FAIL" : "PASS", blocking: true, evidence: { pixelsOutsideViewBox: cut, renderedAt: BASE }, ...(cut > 4 ? { message: "part of the drawing lies outside the viewBox and is cut off" } : {}) });
      addMeasurement(env, { kind: "mark-contrast", value: round(contrast.ratio), unit: "ratio", class: "MEASURED", method: `median WCAG contrast of opaque pixels on ${hex} at ${BASE} px` });
      addCheck(env, { id: "mark-contrast", status: contrast.ratio >= 3 ? "PASS" : "FAIL", blocking: false, evidence: { background: hex, ratio: round(contrast.ratio), threshold: 3, basis: "Provenia policy; WCAG 1.4.11 exempts logos" },
        ...(contrast.ratio >= 3 ? {} : { message: `most of the mark is below 3:1 on ${hex}; prepare a version for this background` }) });

      const minArea = Math.max(4, Math.round(large.width * large.height * 0.0002));
      const count = (x) => [true, false].map((ink) => regions(x, ink).list.filter((r) => r.pixels.length >= minArea && (ink || !r.border)).length);
      const drawn = count(map), stencil = count(alphaMap(large)), same = drawn.join() === stencil.join();
      addCheck(env, { id: "mark-one-colour", status: same ? "PASS" : "FAIL", certainty: "lead", evidence: { asDrawn: { shapes: drawn[0], counters: drawn[1] }, asStencil: { shapes: stencil[0], counters: stencil[1] } },
        ...(same ? {} : { message: "a flat one-colour version would lose or join parts that only colour separates; draw that version deliberately" }) });

      let small = null;
      for (const n of SIZES) {
        const r = survival(map, inkMap(await render(uri, box(viewBox, n)), background, map.peak), { minArea });
        const parts = r.counts.shape + r.counts.counter, gone = r.lost.length + r.merged.length;
        addMeasurement(env, { kind: "mark-parts-kept", value: parts - gone, unit: `of ${parts} at ${n}px`, class: "MEASURED", method: "connected shapes and counters of the 256 px render that stay separate at the 50% level" });
        if (n === 16) small = { parts, ...r, share: parts ? gone / parts : 0 };
      }
      const weak = small.share >= 0.5;
      addCheck(env, { id: "mark-small-size", status: weak ? "FAIL" : "PASS", certainty: "lead", evidence: { size: 16, parts: small.parts, lost: small.lost.slice(0, 12), merged: small.merged.slice(0, 12) },
        ...(weak ? { message: "at 16 px at least half of the parts vanish or fuse; draw a simplified small version. Positions are percentages from the top left." } : {}) });
    }
    await still.size(900, 620);
    await still.html(contactSheet(path, uri, viewBox, hex));
    writeFileSync(join(dirname(out), out.endsWith("mark.json") ? "mark-sheet.png" : "sheet.png"), await still.shot({ width: 900, height: 620 }));
    env.summary = { contactSheet: out.endsWith("mark.json") ? "mark-sheet.png" : "sheet.png" };
  } finally { await still.close(); }
  finish(env, out, flags);
  return exitCodeFor(env);
}
const round = (n) => Math.round(n * 10) / 10;
