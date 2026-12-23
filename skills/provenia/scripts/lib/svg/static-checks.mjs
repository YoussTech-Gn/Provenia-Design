// Checks on an SVG mark that need no renderer. Blocking checks are facts about the file (it will break,
// change or run code elsewhere). Craft signals such as path count are leads: a detailed crest is legal.
import { parseSvg, attr, pathSegments, SVG_NS, XLINK_NS } from "./parse.mjs";

export const STATIC_CHECKS = Object.freeze(["mark-svg-valid", "mark-viewbox", "mark-live-text", "mark-raster", "mark-active-content", "mark-effects", "mark-colours", "mark-complexity"]);
export const MAX_COLOURS = 3;
export const MAX_SEGMENTS = 500; // about the 99th percentile of 3,478 published brand icons (docs/RESEARCH_LOG.md)

// url(...) targets in a CSS or presentation value that leave the file.
// CSS escapes such as `u\72l(` are undone first, as a browser would.
const unescapeCss = (css) => css.replace(/\\([0-9a-f]{1,6})\s?/gi, (_, h) => { const n = parseInt(h, 16); return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : "\uFFFD"; });
const externalUrls = (value) => [...unescapeCss(value).matchAll(/url\(\s*(["']?)(.*?)\1\s*\)/gis)].map((m) => m[2].trim()).filter((u) => u && !u.startsWith("#"));
const styleOf = (el) => Object.fromEntries((attr(el, "style") ?? "").split(";").map((d) => [d.slice(0, d.indexOf(":")).trim().toLowerCase(), d.slice(d.indexOf(":") + 1).trim()]).filter(([k]) => k));

export function parseViewBox(text) {
  const n = String(text ?? "").trim().split(/[\s,]+/).map(Number);
  return n.length === 4 && n.every(Number.isFinite) && n[2] > 0 && n[3] > 0 ? n : null;
}

export function staticMarkChecks(source) {
  const checks = [], add = (id, offenders, { lead = false, message, evidence = {} } = {}) => checks.push({
    id, status: offenders.length ? "FAIL" : "PASS", blocking: !lead, certainty: lead ? "lead" : "certain",
    evidence: { ...evidence, offenders: offenders.slice(0, 20) }, ...(offenders.length && message ? { message } : {}) });
  let doc;
  try {
    doc = parseSvg(source);
    if (doc.root.name !== "svg" || doc.root.ns !== SVG_NS) throw new Error(`root element is <${doc.root.raw}>${doc.root.name === "svg" ? " without the SVG namespace" : ""}`);
  } catch (error) {
    checks.push({ id: "mark-svg-valid", status: "FAIL", blocking: true, certainty: "certain", evidence: { error: error.message }, message: `not a usable SVG: ${error.message}` });
    for (const id of STATIC_CHECKS.slice(1)) checks.push({ id, status: "SKIPPED", reason: "svg-invalid" });
    return { checks, viewBox: null, root: null };
  }
  const { root, elements } = doc;
  const svg = elements.filter((e) => e.ns === SVG_NS);
  add("mark-svg-valid", []);
  const viewBox = parseViewBox(attr(root, "viewBox"));
  add("mark-viewbox", viewBox ? [] : [attr(root, "viewBox") ?? "missing"], { message: "the root needs viewBox=\"minX minY width height\" with a positive size, or the mark cannot scale", evidence: { viewBox } });
  add("mark-live-text", svg.filter((e) => ["text", "tspan", "textPath", "foreignObject"].includes(e.name) && (e.name !== "tspan" || e.parent?.name !== "text")).map((e) => `<${e.raw}> ${JSON.stringify(e.text.trim().slice(0, 40))}`),
    { message: "convert lettering to paths; live text changes with the fonts on each machine" });
  add("mark-raster", svg.filter((e) => e.name === "image" || e.name === "feImage").map((e) => `<${e.raw}>`), { message: "a vector master must not embed or link a bitmap" });

  const active = [];
  for (const e of elements) {
    if (["script", "iframe", "object", "embed", "audio", "video", "handler"].includes(e.name)) active.push(`<${e.raw}>`);
    for (const a of e.attrs) {
      if (/^on/i.test(a.name) && !a.ns) active.push(`${a.name} on <${e.raw}>`);
      const link = a.name === "href" && (a.ns === "" || a.ns === XLINK_NS);
      if (link && !["a", "image", "feImage"].includes(e.name) && a.value.trim() && !a.value.trim().startsWith("#")) active.push(`external ${a.name} on <${e.raw}>`);
      if (link && /^\s*(javascript|data:text\/html)/i.test(a.value)) active.push(`script link on <${e.raw}>`);
      for (const u of externalUrls(a.value)) active.push(`url(${u.slice(0, 60)}) on <${e.raw}>`);
    }
    if (e.name === "style") {
      if (/@import/i.test(unescapeCss(e.text))) active.push("@import in <style>");
      for (const u of externalUrls(e.text)) active.push(`url(${u.slice(0, 60)}) in <style>`);
    }
  }
  add("mark-active-content", active, { message: "remove scripts, event handlers and references to other files" });

  add("mark-effects", svg.filter((e) => ["filter", "mask", "linearGradient", "radialGradient", "meshgradient", "animate", "animateTransform", "animateMotion", "set"].includes(e.name)).map((e) => `<${e.raw}>`),
    { lead: true, message: "check that the mark still reads without this effect: one-colour print, embroidery and engraving drop it" });

  const colours = new Set();
  const take = (v) => { const c = String(v ?? "").trim().toLowerCase(); if (c && !/^(none|inherit|currentcolor|transparent|context-(fill|stroke)|url\(.*)$/.test(c)) colours.add(/^#[\da-f]{3}$/.test(c) ? "#" + [...c.slice(1)].map((x) => x + x).join("") : c); };
  for (const e of svg) { const s = styleOf(e); for (const p of ["fill", "stroke", "stop-color"]) { take(attr(e, p)); take(s[p]); } }
  for (const e of svg.filter((x) => x.name === "style")) for (const m of e.text.matchAll(/(?:^|[;{\s])(?:fill|stroke|stop-color)\s*:\s*([^;}]+)/gi)) take(m[1]);
  add("mark-colours", colours.size > MAX_COLOURS ? [...colours] : [], { lead: true, evidence: { count: colours.size }, message: `more than ${MAX_COLOURS} colours: confirm that each one carries meaning` });

  const segments = svg.reduce((n, e) => n + (e.name === "path" ? pathSegments(attr(e, "d") ?? "") : ["polygon", "polyline"].includes(e.name) ? Math.floor((attr(e, "points") ?? "").trim().split(/[\s,]+/).length / 2) : 0), 0);
  add("mark-complexity", segments > MAX_SEGMENTS ? [`${segments} segments`] : [], { lead: true, evidence: { segments }, message: "looks like an unedited auto-trace; redraw it with fewer, deliberate nodes" });
  return { checks, viewBox, root };
}
