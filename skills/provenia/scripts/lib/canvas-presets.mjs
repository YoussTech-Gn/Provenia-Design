import { readFileSync } from "node:fs";
import { join } from "node:path";
import { UsageError } from "./args.mjs";
import { SKILL_DIR } from "./envelope.mjs";

export const presets = () => JSON.parse(readFileSync(join(SKILL_DIR, "assets/data/canvas-presets.json"), "utf8")).presets;
export function getPreset(id) {
  const found = presets().find((p) => p.id === id);
  if (!found) throw new UsageError(`unknown preset ${id}; use ${presets().map((p) => p.id).join(", ")}`);
  return found;
}
export function parseSize(text) {
  const m = /^(\d{1,5})x(\d{1,5})$/.exec(text ?? "");
  if (!m || +m[1] < 16 || +m[2] < 16) throw new UsageError(`expected a size like 1080x1350, got ${JSON.stringify(text ?? null)}`);
  return { width: +m[1], height: +m[2] };
}
// "40" or "top,right,bottom,left"
export function parseInsets(text) {
  const n = String(text).split(",").map(Number);
  if (![1, 4].includes(n.length) || n.some((v) => !Number.isFinite(v) || v < 0)) throw new UsageError("--safe needs one number or top,right,bottom,left");
  return n.length === 1 ? [n[0], n[0], n[0], n[0]] : n;
}
