// Design Tokens Format and Color modules 2025.10 (W3C Community Group final reports, not W3C
// Standards). Validates structure, values and references, and writes CSS custom properties.
// A type outside the format is reported, never guessed.
import { oklabToSrgb, toHex, parseColor } from "./color.mjs";
import { ledgerId } from "./lint/engine.mjs";

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isNumber = (v) => typeof v === "number" && Number.isFinite(v);
const WEIGHTS = { thin: 100, hairline: 100, "extra-light": 200, "ultra-light": 200, light: 300, normal: 400, regular: 400, book: 400, medium: 500, "semi-bold": 600, "demi-bold": 600, bold: 700, "extra-bold": 800, "ultra-bold": 800, black: 900, heavy: 900, "extra-black": 950, "ultra-black": 950 };
const LINES = ["solid", "dashed", "dotted", "double", "groove", "ridge", "outset", "inset"];
const unit = [0, 1], hue = [0, 360, true], percent = [0, 100], any = [-Infinity, Infinity], positive = [0, Infinity];
const SPACES = {
  srgb: [unit, unit, unit], "srgb-linear": [unit, unit, unit], "display-p3": [unit, unit, unit], "a98-rgb": [unit, unit, unit], "prophoto-rgb": [unit, unit, unit], rec2020: [unit, unit, unit],
  hsl: [hue, percent, percent], hwb: [hue, percent, percent], lab: [percent, any, any], lch: [percent, positive, hue], oklab: [unit, any, any], oklch: [unit, positive, hue],
  "xyz-d65": [unit, unit, unit], "xyz-d50": [unit, unit, unit],
};

// Each validator returns null or a sentence. Parts of composite values may be references; those are
// resolved before the validator runs.
const only = (v, names) => { const extra = Object.keys(v).filter((k) => !names.includes(k)); return extra.length ? `unexpected ${extra.join(", ")}` : null; };
const measure = (units) => (v) => (isObject(v) && isNumber(v.value) && units.includes(v.unit) ? only(v, ["value", "unit"]) : `needs { "value": number, "unit": ${units.map((u) => `"${u}"`).join(" or ")} }`);
const composite = (required, optional = {}) => (v) => {
  if (!isObject(v)) return `needs an object with ${Object.keys(required).join(", ")}`;
  for (const [k, type] of Object.entries({ ...required, ...optional })) {
    if (!(k in v)) { if (k in required) return `lacks ${k}`; continue; }
    const problem = VALUES[type](v[k]);
    if (problem) return `${k} ${problem}`;
  }
  return only(v, [...Object.keys(required), ...Object.keys(optional)]);
};
const shadow = composite({ color: "color", offsetX: "dimension", offsetY: "dimension", blur: "dimension", spread: "dimension" }, { inset: "boolean" });
const VALUES = {
  color(v) {
    if (!isObject(v)) return "must be an object with colorSpace and components; a hex string is not a 2025.10 colour (put it in the optional hex member)";
    const ranges = SPACES[v.colorSpace];
    if (!ranges) return `has unknown colorSpace ${JSON.stringify(v.colorSpace)}`;
    if (!Array.isArray(v.components) || v.components.length !== 3) return "needs three components";
    for (const [i, c] of v.components.entries()) {
      const [min, max, open] = ranges[i];
      if (c !== "none" && !(isNumber(c) && c >= min && (open ? c < max : c <= max))) return `component ${i + 1} (${JSON.stringify(c)}) is outside ${min}–${max} for ${v.colorSpace}`;
    }
    if ("alpha" in v && !(isNumber(v.alpha) && v.alpha >= 0 && v.alpha <= 1)) return "alpha must be 0–1";
    if ("hex" in v && !/^#[\da-f]{6}$/i.test(v.hex)) return "hex must have six digits";
    return only(v, ["colorSpace", "components", "alpha", "hex"]);
  },
  dimension: measure(["px", "rem"]), duration: measure(["ms", "s"]),
  fontFamily: (v) => ((typeof v === "string" && v) || (Array.isArray(v) && v.length && v.every((x) => typeof x === "string" && x)) ? null : "must be a font name or a list of names"),
  fontWeight: (v) => ((isNumber(v) && v >= 1 && v <= 1000) || (typeof v === "string" && v in WEIGHTS) ? null : "must be 1–1000 or a listed weight name"),
  number: (v) => (isNumber(v) ? null : "must be a number"),
  boolean: (v) => (typeof v === "boolean" ? null : "must be true or false"),
  cubicBezier: (v) => (Array.isArray(v) && v.length === 4 && v.every(isNumber) && [v[0], v[2]].every((x) => x >= 0 && x <= 1) ? null : "must be four numbers with both x values in 0–1"),
  strokeStyle: (v) => (LINES.includes(v) || (isObject(v) && Array.isArray(v.dashArray) && v.dashArray.length && v.dashArray.every((d) => !VALUES.dimension(d)) && ["round", "butt", "square"].includes(v.lineCap)) ? null : "must be a line keyword or { dashArray, lineCap }"),
  border: composite({ color: "color", width: "dimension", style: "strokeStyle" }),
  transition: composite({ duration: "duration", delay: "duration", timingFunction: "cubicBezier" }),
  shadow: (v) => (Array.isArray(v) ? (v.length ? v.map(shadow).find(Boolean) ?? null : "needs at least one shadow") : shadow(v)),
  gradient: (v) => (Array.isArray(v) && v.length && v.every((s) => isObject(s) && isNumber(s.position) && !VALUES.color(s.color)) ? null : "must be a list of { color, position }"),
  typography: composite({ fontFamily: "fontFamily", fontSize: "dimension", fontWeight: "fontWeight", letterSpacing: "dimension", lineHeight: "number" }),
};

// -> { tokens: [{ path, type, value, alias }], errors: [{ check, path, message }] }
export function readTokens(doc) {
  const errors = [], raw = new Map(), groups = new Map();
  const err = (check, path, message) => errors.push({ check, path: path.join(".") || "(root)", message });
  if (!isObject(doc)) { err("tokens-structure", [], "the file must be a JSON object"); return { tokens: [], errors }; }
  (function walk(node, path, inherited) {
    const type = node.$type ?? inherited;
    if ("$type" in node && !(node.$type in VALUES && node.$type !== "boolean")) err("tokens-structure", path, `unknown $type ${JSON.stringify(node.$type)}`);
    const token = "$value" in node || "$ref" in node;
    const children = Object.entries(node).filter(([k]) => !k.startsWith("$") || k === "$root");
    for (const k of Object.keys(node)) if (k.startsWith("$") && !["$value", "$ref", "$type", "$description", "$extensions", "$deprecated", "$extends", "$root", "$schema"].includes(k)) err("tokens-structure", [...path, k], "names must not start with $");
    if (token) {
      if (children.length) err("tokens-structure", path, `a token cannot contain other tokens (${children.map(([k]) => k).join(", ")})`);
      raw.set(path.join("."), { path, type, node });
      return;
    }
    groups.set(path.join("."), node);
    if ("$extends" in node) err("tokens-structure", path, "$extends is not supported by this command; write the tokens out");
    for (const [k, v] of children) {
      if (/[{}.]/.test(k)) err("tokens-structure", [...path, k], "names must not contain { } or .");
      if (!isObject(v)) { err("tokens-structure", [...path, k], "expected a token or a group"); continue; }
      walk(v, [...path, k], type);
    }
  })(doc, [], undefined);

  // References: "{group.token}" for a whole token, { "$ref": "#/a/b/$value" } for any part.
  const fail = (message) => { throw Object.assign(new Error(message), { reference: true }); };
  const resolveToken = (key, trail) => {
    if (trail.includes(key)) fail(`circular reference ${[...trail, key].join(" → ")}`);
    const t = raw.get(key);
    if (!t) fail(groups.has(key) ? `{${key}} is a group, not a token` : `{${key}} does not exist`);
    return { ...expand("$value" in t.node ? t.node.$value : { $ref: t.node.$ref }, [...trail, key]), type: t.type, key };
  };
  const pointer = (ref, trail) => {
    if (typeof ref !== "string" || !ref.startsWith("#/")) fail(`$ref ${JSON.stringify(ref)} must point inside this file (#/…)`);
    const steps = ref.slice(2).split("/").map((s) => decodeURIComponent(s).replaceAll("~1", "/").replaceAll("~0", "~"));
    const at = steps.indexOf("$value"), key = steps.slice(0, at < 0 ? undefined : at).join(".");
    const target = resolveToken(key, trail);
    let value = target.value;
    for (const s of at < 0 ? [] : steps.slice(at + 1)) { value = value?.[s]; if (value === undefined) fail(`$ref ${ref} does not exist`); }
    return { value, type: at < 0 || at === steps.length - 1 ? target.type ?? target.targetType : undefined, key };
  };
  function expand(value, trail) {
    if (typeof value === "string") {
      const m = /^\{([^{}]+)\}$/.exec(value);
      if (!m) return { value };
      const t = resolveToken(m[1], trail);
      return { value: t.value, targetType: t.type ?? t.targetType, alias: t.key };
    }
    if (isObject(value) && "$ref" in value) { const t = pointer(value.$ref, trail); return { value: t.value, targetType: t.type, alias: t.key }; }
    if (Array.isArray(value)) return { value: value.map((v) => expand(v, trail).value) };
    if (isObject(value)) return { value: Object.fromEntries(Object.entries(value).map(([k, v]) => [k, expand(v, trail).value])) };
    return { value };
  }
  const tokens = [];
  for (const [key, t] of raw) {
    let r;
    try { r = expand("$value" in t.node ? t.node.$value : { $ref: t.node.$ref }, [key]); }
    catch (e) { if (!e.reference) throw e; err("tokens-aliases", t.path, e.message); continue; }
    const type = t.type ?? r.targetType;
    if (!type) { err("tokens-values", t.path, "has no $type here, on a parent group or on the token it references"); continue; }
    if (t.type && r.targetType && t.type !== r.targetType) { err("tokens-aliases", t.path, `is ${t.type} but references a ${r.targetType}`); continue; }
    if (!(type in VALUES)) continue; // Already reported on the node that declares it.
    const problem = VALUES[type](r.value);
    if (problem) err("tokens-values", t.path, `${type} ${problem}`);
    else tokens.push({ path: t.path, type, value: r.value, alias: r.alias ?? null });
  }
  const names = new Map();
  for (const t of tokens) { const n = cssName(t.path); if (names.has(n)) err("tokens-structure", t.path, `gives the same CSS name ${n} as ${names.get(n)}`); else names.set(n, t.path.join(".")); }
  return { tokens, errors };
}

export const cssName = (path) => "--" + path.filter((p) => p !== "$root").join("-").replace(/([a-z\d])([A-Z])/g, "$1-$2").toLowerCase().replace(/[^a-z\d-]+/g, "-");
const num = (n) => String(Math.round(n * 1e5) / 1e5);
function cssColor(v) {
  const a = v.alpha ?? 1, tail = a < 1 ? ` / ${num(a)}` : "", c = v.components.map((x) => (x === "none" ? x : num(x)));
  if (v.colorSpace === "srgb" && !v.components.includes("none")) return toHex([...v.components, a], a < 1).toLowerCase();
  if (["hsl", "hwb"].includes(v.colorSpace)) return `${v.colorSpace}(${c[0]} ${c[1]}${c[1] === "none" ? "" : "%"} ${c[2]}${c[2] === "none" ? "" : "%"}${tail})`;
  if (["lab", "lch", "oklab", "oklch"].includes(v.colorSpace)) return `${v.colorSpace}(${c.join(" ")}${tail})`;
  return `color(${v.colorSpace} ${c.join(" ")}${tail})`;
}
const family = (v) => [v].flat().map((f) => (/^[a-z-]+$/i.test(f) ? f : JSON.stringify(f))).join(", ");
const CSS = {
  color: cssColor, dimension: (v) => `${num(v.value)}${v.unit}`, duration: (v) => `${num(v.value)}${v.unit}`, fontFamily: family,
  fontWeight: (v) => String(WEIGHTS[v] ?? v), number: num, cubicBezier: (v) => `cubic-bezier(${v.map(num).join(", ")})`, strokeStyle: (v) => (typeof v === "string" ? v : "dashed"),
  border: (v) => `${CSS.dimension(v.width)} ${CSS.strokeStyle(v.style)} ${cssColor(v.color)}`,
  transition: (v) => `${CSS.duration(v.duration)} ${CSS.cubicBezier(v.timingFunction)} ${CSS.duration(v.delay)}`,
  shadow: (v) => [v].flat().map((s) => `${s.inset ? "inset " : ""}${["offsetX", "offsetY", "blur", "spread"].map((k) => CSS.dimension(s[k])).join(" ")} ${cssColor(s.color)}`).join(", "),
  gradient: (v) => v.map((s) => `${cssColor(s.color)} ${num(Math.min(1, Math.max(0, s.position)) * 100)}%`).join(", "),
};

// Aliases stay aliases (var(--…)), so a change to one primitive reaches every semantic token.
export function toCss(tokens, source) {
  const known = new Set(tokens.map((t) => t.path.join("."))), lines = [];
  for (const t of tokens) {
    const name = cssName(t.path);
    if (t.alias && known.has(t.alias)) lines.push(...(t.type === "typography" ? Object.keys(t.value).map((k) => `${name}${cssName([k]).slice(1)}: var(${cssName(t.alias.split("."))}${cssName([k]).slice(1)});`) : [`${name}: var(${cssName(t.alias.split("."))});`]));
    else if (t.type === "typography") for (const [k, type] of [["fontFamily", "fontFamily"], ["fontSize", "dimension"], ["fontWeight", "fontWeight"], ["letterSpacing", "dimension"], ["lineHeight", "number"]]) lines.push(`${name}${cssName([k]).slice(1)}: ${CSS[type](t.value[k])};`);
    else lines.push(`${name}: ${CSS[t.type](t.value)};`);
  }
  return `/* Generated from ${source} by provenia tokens css. Edit the token file, not this one. */\n:root {\n${lines.map((l) => `  ${l}`).join("\n")}\n}\n`;
}

// The sRGB hex a colour token shows as, or null when this file cannot convert its space.
export function srgbHex(v) {
  if (v.components.includes("none")) return v.hex?.toUpperCase() ?? null;
  const [a, b, c] = v.components;
  if (v.colorSpace === "srgb") return toHex(v.components);
  if (v.colorSpace === "hsl") return toHex(parseColor(`hsl(${a} ${b}% ${c}%)`));
  if (v.colorSpace === "oklab") return toHex(oklabToSrgb([a, b, c]));
  if (v.colorSpace === "oklch") return toHex(oklabToSrgb([a, b * Math.cos(c * Math.PI / 180), b * Math.sin(c * Math.PI / 180)]));
  return v.hex?.toUpperCase() ?? null;
}
export const tokenLedgerId = (path) => ledgerId(cssName(path));
