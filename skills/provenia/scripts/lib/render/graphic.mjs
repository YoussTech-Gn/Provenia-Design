// render --target graphic --size 1080x1350 [--preset reels] [--safe top,right,bottom,left] <file.html|file.svg>
// Audits one fixed-size artboard: a poster, social image, slide or one-pager. Text over photos and
// gradients is measured from the painted pixels, where the web audit can only skip it.
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { UsageError } from "../args.mjs";
import { finish, projectPath } from "../artifact-io.mjs";
import { resolveBackend } from "../browser.mjs";
import { getPreset, parseInsets, parseSize } from "../canvas-presets.mjs";
import { evaluate } from "../cdp.mjs";
import { composite, contrastRatio } from "../color.mjs";
import { createEnvelope, addCheck, addMeasurement, skipAll, writeEnvelope, exitCodeFor, EXIT } from "../envelope.mjs";
import { sha256 } from "../hash.mjs";
import { decodePng } from "../png.mjs";
import { layoutProbe } from "./probes.mjs";
import { serveLocal } from "./server.mjs";
import { openStill } from "./still.mjs";

export const GRAPHIC_CHECKS = Object.freeze(["graphic-size", "graphic-visible", "graphic-bounds", "graphic-safe-zone", "graphic-min-text", "render-clipped-text", "render-contrast-text", "render-font-fallback", "render-font-load-failed", "render-broken-images"]);
const KEPT = new Set(["render-font-load-failed", "render-broken-images", "render-arabic-typography"]);
const PHONE = 375; // A feed image is usually seen at about this many CSS px wide.
const MIN_SEEN = 9;

// Runs in the page: the artboard box, and every line of text with its paint.
export function artboardProbe() {
  const board = document.querySelector("[data-artboard]") ?? (document.documentElement.tagName.toLowerCase() === "svg" ? document.documentElement : document.body);
  const r = board.getBoundingClientRect();
  const path = (el) => { const p = []; for (let n = el; n?.parentElement; n = n.parentElement) p.unshift(`${n.tagName.toLowerCase()}:nth-child(${Array.from(n.parentElement.children).indexOf(n) + 1})`); return p.join(" > "); };
  // A line box includes the font's own empty space above and below the letters. Only the letters matter
  // for a safe zone, so trim to them where the box is unrotated and unscaled.
  const pen = document.createElementNS("http://www.w3.org/1999/xhtml", "canvas").getContext("2d");
  const trim = (text, s, svg) => {
    if (svg || !pen) return null;
    pen.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    const m = pen.measureText(s.textTransform === "uppercase" ? text.toUpperCase() : text);
    return { line: m.fontBoundingBoxAscent + m.fontBoundingBoxDescent, top: Math.max(0, m.fontBoundingBoxAscent - m.actualBoundingBoxAscent), bottom: Math.max(0, m.fontBoundingBoxDescent - m.actualBoundingBoxDescent) };
  };
  const ink = (b, t) => t && Math.abs(b.height - t.line) <= 2 ? { x: b.x, y: b.y + t.top, width: b.width, height: b.height - t.top - t.bottom } : { x: b.x, y: b.y, width: b.width, height: b.height };
  const cutBy = (el, rects) => {
    for (let n = el; n && n !== board; n = n.parentElement) {
      const c = getComputedStyle(n), b = n.getBoundingClientRect();
      if (c.display === "inline") continue;
      const cutX = c.overflowX !== "visible", cutY = c.overflowY !== "visible";
      if (rects.some((q) => (cutX && (q.x < b.left - 1 || q.x + q.width > b.right + 1)) || (cutY && (q.y < b.top - 1 || q.y + q.height > b.bottom + 1)))) return path(n);
    }
    return null;
  };
  const texts = [], generated = [];
  // Words written in CSS `content` have no text node, so their box and contrast cannot be read.
  for (const el of [board, ...board.querySelectorAll("*")]) for (const pseudo of ["::before", "::after"]) {
    const s = getComputedStyle(el, pseudo), words = [...s.content.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]).join(" ");
    if (/[\p{L}\p{N}]{2,}/u.test(words) && s.display !== "none" && s.visibility === "visible" && !el.closest("[data-decorative],[aria-hidden=true]")) generated.push({ selector: path(el) + pseudo, text: words.slice(0, 60) });
  }
  const walker = document.createTreeWalker(board, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement;
    if (!node.textContent.trim() || ["SCRIPT", "STYLE", "TITLE", "DESC"].includes(el.tagName.toUpperCase())) continue;
    const s = getComputedStyle(el);
    if (s.visibility !== "visible" || s.display === "none") continue;
    let opacity = 1, effect = false;
    for (let n = el; n; n = n.parentElement) { const c = getComputedStyle(n); opacity *= Number(c.opacity); if (c.mixBlendMode !== "normal" || c.filter !== "none") effect = true; }
    if (opacity === 0) continue;
    const range = document.createRange(); range.selectNodeContents(node);
    const svg = el.namespaceURI === "http://www.w3.org/2000/svg", blank = trim(node.textContent, s, svg);
    const rects = Array.from(range.getClientRects()).filter((b) => b.width > 0 && b.height > 0).map((b) => ink(b, blank));
    if (!rects.length) continue;
    const scale = svg && el.getScreenCTM ? Math.hypot(el.getScreenCTM().a, el.getScreenCTM().b) : 1;
    const paint = svg ? s.fill : s.webkitTextFillColor;
    texts.push({ selector: path(el), text: node.textContent.trim().slice(0, 60), rects, cutBy: cutBy(el, rects), paint, opacity, fontSize: parseFloat(s.fontSize) * scale, bold: parseFloat(s.fontWeight) >= 700,
      complex: effect || s.backgroundClip === "text" || s.webkitBackgroundClip === "text" || (svg && /url\(/.test(s.fill)) || Boolean(el.closest("[data-decorative]")), decorative: Boolean(el.closest("[data-decorative],[aria-hidden=true]")) });
  }
  const key = Array.from(board.querySelectorAll("[data-key]")).map((el) => { const b = el.getBoundingClientRect(); return { selector: path(el), rects: [{ x: b.x, y: b.y, width: b.width, height: b.height }], text: el.getAttribute("data-key") || el.tagName.toLowerCase() }; });
  const doc = document.scrollingElement ?? document.documentElement;
  // Hidden overflow on the page itself is a bleed that nobody sees, although scrollWidth still counts it.
  const hides = (axis) => [document.documentElement, document.body].some((el) => el && /hidden|clip/.test(getComputedStyle(el)[axis]));
  return { box: { x: r.x, y: r.y, width: r.width, height: r.height }, scroll: { width: hides("overflowX") ? innerWidth : doc.scrollWidth, height: hides("overflowY") ? innerHeight : doc.scrollHeight }, texts, key, generated, canvases: board.querySelectorAll("canvas").length };
}

const rgba = (text) => { const m = /^rgba?\(([^)]+)\)$/.exec(text); if (!m) return null; const n = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); return n.length >= 3 && n.every(Number.isFinite) ? [n[0] / 255, n[1] / 255, n[2] / 255, n[3] ?? 1] : null; };

// Contrast of one text colour with the pixels behind it. The 5th percentile stands for "the worst part
// a reader meets" without letting one stray pixel decide.
export function contrastOverPixels(paint, opacity, rects, img, scale = 1) {
  const ratios = [];
  for (const r of rects) for (let y = Math.max(0, Math.floor(r.y * scale)); y < Math.min(img.height, Math.ceil((r.y + r.height) * scale)); y += 2) {
    for (let x = Math.max(0, Math.floor(r.x * scale)); x < Math.min(img.width, Math.ceil((r.x + r.width) * scale)); x += 2) {
      const i = (y * img.width + x) * 4, bg = [img.data[i] / 255, img.data[i + 1] / 255, img.data[i + 2] / 255, 1];
      ratios.push(contrastRatio(composite([...paint.slice(0, 3), paint[3] * opacity], bg), bg));
    }
  }
  ratios.sort((a, b) => a - b);
  return ratios.length ? { worst: ratios[Math.floor(ratios.length * 0.05)], median: ratios[ratios.length >> 1] } : null;
}

// How many pixels inside these boxes differ between two pictures of the same size.
export function changedPixels(a, b, rects) {
  let changed = 0;
  for (const r of rects) for (let y = Math.max(0, Math.floor(r.y)); y < Math.min(a.height, Math.ceil(r.y + r.height)); y++) {
    for (let x = Math.max(0, Math.floor(r.x)); x < Math.min(a.width, Math.ceil(r.x + r.width)); x++) {
      const i = (y * a.width + x) * 4;
      if ([0, 1, 2].some((k) => Math.abs(a.data[i + k] - b.data[i + k]) > 4)) changed++;
    }
  }
  return changed;
}
const isBlank = ({ data }) => { for (let i = 4; i < data.length; i += 4) if ([0, 1, 2].some((k) => Math.abs(data[i + k] - data[k]) > 4)) return false; return true; };

const outside = (rects, [left, top, right, bottom]) => rects.some((b) => b.x < left - 1 || b.y < top - 1 || b.x + b.width > right + 1 || b.y + b.height > bottom + 1);
const round = (n) => Math.round(n * 100) / 100;

export async function renderGraphic(argv, flags, positionals, fontChecks) {
  if (positionals.length !== 1) throw new UsageError("render --target graphic needs one HTML or SVG file");
  const file = resolve(positionals[0]);
  if (!existsSync(file) || !statSync(file).isFile()) throw new UsageError(`cannot read ${positionals[0]}`);
  const preset = flags.preset ? getPreset(flags.preset) : null;
  if (!flags.size && !preset) throw new UsageError("render --target graphic needs --size <WxH> or --preset <id>");
  const { width, height } = flags.size ? parseSize(flags.size) : preset;
  if (width * height > 16e6) throw new UsageError("artboards are limited to 16 megapixels; audit a scaled copy");
  if (preset && (preset.width * height !== preset.height * width)) throw new UsageError(`--size ${width}x${height} does not have the ${preset.id} aspect ratio`);
  const safe = flags.safe !== undefined ? parseInsets(flags.safe) : preset ? preset.safe.map((v) => v * width / preset.width) : [0, 0, 0, 0];
  const root = resolve(flags.root ?? process.cwd());
  const configPath = join(root, ".provenia/config.json");
  const config = existsSync(configPath) ? JSON.parse(readFileSync(configPath, "utf8")) : {};
  const resolution = resolveBackend(flags.backend), path = projectPath(root, file);
  const env = createEnvelope({ tool: "render", target: path, surface: "graphic", argv, backend: resolution.backend, inputs: [{ path, sha256: sha256(readFileSync(file)) }], scope: `${width}x${height}`,
    limits: ["One artboard at 1x in one browser. Composition and taste need a reviewer.", ...(preset ? [`Safe zone from preset ${preset.id}, read ${preset.readAt} (${preset.sourceKind}).`] : [])] });
  const out = writeEnvelope(env, { out: flags.out, root, file: "render-graphic.json" });
  const ids = [...GRAPHIC_CHECKS, ...(config.rtl ? ["render-arabic-typography"] : [])];
  if (resolution.backend === "none") { skipAll(env, ids, "no-browser"); finish(env, out, flags); return EXIT.NO_CAPABILITY; }
  const outsideRoot = relative(root, file).startsWith("..");
  const server = await serveLocal(file, outsideRoot ? undefined : root);
  let still;
  try {
    still = await openStill(resolution, { allow: [new URL(server.url).origin] });
    await still.features({});
    await still.size(width, height);
    await still.open(server.url);
    await evaluate(still.session, () => { const s = document.createElementNS("http://www.w3.org/1999/xhtml", "style"); s.textContent = "*,*::before,*::after{animation:none!important;transition:none!important}"; document.documentElement.append(s); });
    await still.settle();
    const { box, scroll, texts, key, generated, canvases } = await evaluate(still.session, artboardProbe);
    const context = { width, height };

    const exact = [box.x, box.y, box.width - width, box.height - height].every((d) => Math.abs(d) <= 0.5), spill = scroll.width > width || scroll.height > height;
    addCheck(env, { id: "graphic-size", status: exact && !spill ? "PASS" : "FAIL", blocking: true, evidence: { expected: context, artboard: box, page: scroll },
      ...(exact && !spill ? {} : { message: `the artboard is ${round(box.width)}x${round(box.height)} at ${round(box.x)},${round(box.y)} and the page is ${scroll.width}x${scroll.height}; expected exactly ${width}x${height}` }) });
    const meaning = [...texts.filter((t) => !t.decorative), ...key];
    const brief = (list) => list.map(({ selector, text, rects }) => ({ selector, text, rects }));
    const off = meaning.filter((t) => outside(t.rects, [0, 0, width, height]));
    addCheck(env, { id: "graphic-bounds", status: off.length ? "FAIL" : "PASS", blocking: true, evidence: { ...context, offenders: brief(off) }, ...(off.length ? { message: `text or a key element runs off the artboard: ${off.map((o) => JSON.stringify(o.text)).slice(0, 3).join(", ")}` } : {}) });
    if (safe.every((v) => v === 0)) addCheck(env, { id: "graphic-safe-zone", status: "NOT_APPLICABLE", reason: "no --safe or --preset was given", evidence: context });
    else {
      const inside = [safe[3], safe[0], width - safe[1], height - safe[2]], bad = meaning.filter((t) => outside(t.rects, inside));
      addCheck(env, { id: "graphic-safe-zone", status: bad.length ? "FAIL" : "PASS", blocking: true, evidence: { ...context, safe, offenders: brief(bad) }, ...(bad.length ? { message: `outside the safe zone: ${bad.map((o) => JSON.stringify(o.text)).slice(0, 3).join(", ")}` } : {}) });
    }
    // Cropped photos and shapes are normal in a graphic; only cropped words are a fault.
    const cut = texts.filter((t) => !t.decorative && t.cutBy);
    addCheck(env, { id: "render-clipped-text", status: cut.length ? "FAIL" : "PASS", blocking: true, evidence: { ...context, offenders: cut.map(({ selector, text, cutBy }) => ({ selector, text, cutBy })) }, ...(cut.length ? { message: `cut off by its container: ${cut.map((o) => JSON.stringify(o.text)).slice(0, 3).join(", ")}` } : {}) });
    const seen = meaning.filter((t) => t.fontSize).map((t) => ({ selector: t.selector, text: t.text, fontSize: round(t.fontSize), seenAt: round(t.fontSize * PHONE / width) })).filter((t) => t.seenAt < MIN_SEEN);
    addCheck(env, { id: "graphic-min-text", status: seen.length ? "FAIL" : "PASS", certainty: "lead", evidence: { viewedAtWidth: PHONE, threshold: MIN_SEEN, offenders: seen }, ...(seen.length ? { message: `on a phone this text is under ${MIN_SEEN} px; ignore this for artboards never seen on a phone` } : {}) });

    const layout = await evaluate(still.session, layoutProbe, { rtl: Boolean(config.rtl), arabic: config.arabic });
    for (const c of layout.checks.filter((x) => KEPT.has(x.id))) addCheck(env, { ...c, evidence: { ...context, ...c.evidence } });
    await fontChecks(still.session, layout.fontNodes, env, context);

    const picture = await still.shot({ width, height });
    const name = `${path.split("/").at(-1).replace(/\.[^.]+$/, "")}-${width}x${height}.png`;
    writeFileSync(join(dirname(out), name), picture);
    addMeasurement(env, { kind: "screenshot", value: { path: name, sha256: sha256(picture), width, height }, unit: "png", class: "MEASURED", method: "Chromium Page.captureScreenshot, device scale factor 1" });

    // The same picture without its text shows exactly what lies behind each line.
    await evaluate(still.session, () => { const s = document.createElementNS("http://www.w3.org/1999/xhtml", "style"); s.textContent = "*,*::before,*::after{-webkit-text-fill-color:transparent!important;text-shadow:none!important;-webkit-text-stroke-color:transparent!important;text-decoration-color:transparent!important}svg text,svg tspan,svg textPath{fill:transparent!important;stroke:transparent!important}"; document.documentElement.append(s); });
    await still.settle();
    const behind = decodePng(await still.shot({ width, height }));
    const read = texts.filter((t) => !t.decorative);
    const full = decodePng(picture), blank = isBlank(full);
    // Removing the text changed nothing, so nobody could see it: covered, clipped away or painted out.
    const hidden = read.filter((t) => !t.complex && !outside(t.rects, [0, 0, width, height]) && changedPixels(full, behind, t.rects) === 0);
    addCheck(env, { id: "graphic-visible", status: blank || hidden.length ? "FAIL" : "PASS", blocking: true, evidence: { ...context, blank, offenders: brief(hidden) },
      ...(blank ? { message: "the artboard is one flat colour; nothing was drawn" } : hidden.length ? { message: `in the file but not in the picture: ${hidden.map((o) => JSON.stringify(o.text)).slice(0, 3).join(", ")}` } : {}) });
    for (const g of generated) addCheck(env, { id: "render-contrast-text", status: "SKIPPED", reason: "text-in-css-content", evidence: g, message: `${JSON.stringify(g.text)} is written in CSS content and cannot be measured; put the words in the markup` });
    const texture = texts.filter((t) => t.decorative);
    if (texture.length) env.limits.push(`Marked as decoration and not checked as text: ${texture.slice(0, 5).map((t) => JSON.stringify(t.text)).join(", ")}${texture.length > 5 ? ` and ${texture.length - 5} more` : ""}.`);
    if (canvases) env.limits.push("Lettering drawn on a canvas is not read; look at the picture.");
    if (!read.length && !generated.length) addCheck(env, { id: "render-contrast-text", status: "NOT_APPLICABLE", reason: "no-visible-text", evidence: context });
    for (const t of read) {
      const paint = rgba(t.paint), large = t.fontSize >= 24 || (t.fontSize >= 18.66 && t.bold), threshold = large ? 3 : 4.5;
      const result = paint && !t.complex ? contrastOverPixels(paint, t.opacity, t.rects, behind) : null;
      if (!result) { addCheck(env, { id: "render-contrast-text", status: "SKIPPED", reason: t.complex || !paint ? "text-paint-not-a-plain-colour" : "text-off-canvas", evidence: { selector: t.selector, text: t.text } }); continue; }
      const ok = result.worst >= threshold;
      addCheck(env, { id: "render-contrast-text", status: ok ? "PASS" : "FAIL", blocking: true, evidence: { selector: t.selector, text: t.text, ratio: round(result.worst), median: round(result.median), threshold, method: "5th percentile over the painted background pixels" }, ...(ok ? {} : { message: `${JSON.stringify(t.text)} reaches only ${round(result.worst)}:1 where the background is worst (needs ${threshold}:1)` }) });
    }
    if (still.refused.size) env.limits.push(`Remote files were not loaded: ${[...still.refused].slice(0, 5).join(", ")}. Use local copies.`);
    env.run.inputs = [...server.inputs.values()].map((i) => ({ ...i, path: outsideRoot ? projectPath(root, join(server.root, i.path.split("/").join(sep))) : i.path })).sort((a, b) => a.path.localeCompare(b.path));
  } finally { await still?.close(); await server.close(); }
  finish(env, out, flags);
  return exitCodeFor(env);
}
