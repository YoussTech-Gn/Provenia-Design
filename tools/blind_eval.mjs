#!/usr/bin/env node
// Prepares and opens a blind comparison of two versions. Repository tool; not part of the skill.
//   node tools/blind_eval.mjs seal spec.json --out <page folder> --key <private file>
//   node tools/blind_eval.mjs open <private file> --seal <sha256> --answers "1A10 2B11 ..."
// spec: { title, lead, lang: "ar" | "en", pairs: [{ id, title, note, old: file, new: file }] }
// `seal` copies the works under random names, puts half of the old ones first at random and prints
// the SHA-256 to publish before anyone looks. `open` checks that hash before it counts anything.
import { createHash, randomBytes, randomInt } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const VIDEO = new Set([".mp4", ".webm", ".mov"]), IMAGE = new Set([".png", ".jpg", ".webp"]);
export const sealOf = ({ salt, key }) => createHash("sha256").update(`${salt}\n${JSON.stringify(key)}`).digest("hex");

function shuffle(list, pick) { for (let i = list.length - 1; i > 0; i--) { const j = pick(i + 1); [list[i], list[j]] = [list[j], list[i]]; } return list; }
// Each version stands first equally often; with an odd number the extra place is drawn too.
export function drawOrder(ids, { pick = randomInt, name = () => randomBytes(4).toString("hex") } = {}) {
  const extra = pick(2), first = shuffle(ids.map((_, i) => (i + extra) % 2 ? "new" : "old"), pick), used = new Set();
  const fresh = () => { let n; do n = name(); while (used.has(n)); used.add(n); return n; };
  return ids.map((id, i) => ({ id, first: first[i], files: [fresh(), fresh()] }));
}
export function checkSpec(spec, exists = existsSync) {
  const problems = [], ids = (spec.pairs ?? []).map((p) => p.id);
  if (!ids.length) problems.push("no pairs");
  if (new Set(ids).size !== ids.length) problems.push("two pairs have the same id");
  if (!["ar", "en"].includes(spec.lang)) problems.push("lang must be ar or en");
  for (const p of spec.pairs ?? []) for (const side of ["old", "new"]) {
    const kind = extname(p[side] ?? "").toLowerCase();
    if (!VIDEO.has(kind) && !IMAGE.has(kind)) problems.push(`${p.id} ${side}: not a video or picture`);
    else if (!exists(p[side])) problems.push(`${p.id} ${side}: file not found`);
  }
  for (const p of spec.pairs ?? []) if (VIDEO.has(extname(p.old ?? "").toLowerCase()) !== VIDEO.has(extname(p.new ?? "").toLowerCase())) problems.push(`${p.id}: one side is a video and the other a picture`);
  return problems;
}
// One answer: pair number, A, B or = for the better one, then 1 or 0 for "would publish" A and B.
export function count(key, answers) {
  const given = new Map([...answers.matchAll(/(\d+)([AB=])([01])([01])/g)].map((m) => [Number(m[1]), m]));
  const missing = key.map((_, i) => i + 1).filter((n) => !given.has(n));
  if (missing.length) throw new Error(`no answer for ${missing.join(", ")}`);
  const rows = key.map((pair, i) => {
    const [, , better, a, b] = given.get(i + 1), second = pair.first === "old" ? "new" : "old";
    return { id: pair.id, first: pair.first, chosen: better === "=" ? "none" : better === "A" ? pair.first : second, publish: { [pair.first]: a === "1", [second]: b === "1" } };
  });
  const sum = (test) => rows.filter(test).length;
  return { rows, chosen: { new: sum((r) => r.chosen === "new"), old: sum((r) => r.chosen === "old"), none: sum((r) => r.chosen === "none") }, publish: { new: sum((r) => r.publish.new), old: sum((r) => r.publish.old) } };
}

function ffmpeg(args) { const r = spawnSync("ffmpeg", ["-v", "error", "-y", ...args], { encoding: "utf8", windowsHide: true }); if (r.status !== 0) throw new Error(`ffmpeg: ${r.error?.message ?? r.stderr}`); }
// The same encoder settings and no metadata for both sides, so that the file tells nothing.
function place(file, out, name) {
  if (VIDEO.has(extname(file).toLowerCase())) {
    ffmpeg(["-i", file, "-map", "0:v:0", "-map", "0:a:0?", "-map_metadata", "-1", "-c:v", "libx264", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", join(out, `${name}.mp4`)]);
    ffmpeg(["-i", join(out, `${name}.mp4`), "-vf", "thumbnail=60", "-frames:v", "1", "-q:v", "4", join(out, `${name}.jpg`)]);
    return "video";
  }
  ffmpeg(["-i", file, "-map_metadata", "-1", "-frames:v", "1", join(out, `${name}.png`)]);
  return "picture";
}

function main(argv) {
  const { values, positionals: [command, file] } = parseArgs({ args: argv, allowPositionals: true, options: { out: { type: "string" }, key: { type: "string" }, seal: { type: "string" }, answers: { type: "string" } } });
  if (command === "seal" && file && values.out && values.key) {
    const base = dirname(resolve(file)), spec = JSON.parse(readFileSync(file, "utf8")), out = resolve(values.out);
    for (const p of spec.pairs ?? []) for (const side of ["old", "new"]) if (p[side]) p[side] = resolve(base, p[side]);
    const problems = checkSpec(spec);
    if (existsSync(values.key)) problems.push("the key file exists already; a comparison is sealed once");
    if (resolve(values.key).startsWith(out)) problems.push("the key must not lie in the page folder");
    if (problems.length) throw new Error(problems.join("; "));
    mkdirSync(out, { recursive: true });
    const sealed = { salt: randomBytes(16).toString("hex"), key: drawOrder(spec.pairs.map((p) => p.id)) };
    const pairs = sealed.key.map((k, i) => {
      const p = spec.pairs[i], kinds = [k.first, k.first === "old" ? "new" : "old"].map((side, n) => place(p[side], out, k.files[n]));
      return { title: p.title, note: p.note ?? "", files: k.files, kind: kinds[0] };
    });
    const page = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "blind_page.html"), "utf8");
    const data = JSON.stringify({ title: spec.title, lead: spec.lead ?? "", lang: spec.lang, pairs, store: sealed.key[0].files[0] }).replaceAll("<", "\\u003c");
    writeFileSync(join(out, "index.html"), page.replace("{{lang}}", spec.lang).replace("{{dir}}", spec.lang === "ar" ? "rtl" : "ltr").replace("{{title}}", spec.title.replace(/[<&]/g, "")).replace("{{data}}", () => data));
    writeFileSync(values.key, JSON.stringify(sealed));
    console.log(`seal: ${sealOf(sealed)}`);
    return 0;
  }
  if (command === "open" && file && values.seal && values.answers) {
    const sealed = JSON.parse(readFileSync(file, "utf8"));
    if (sealOf(sealed) !== values.seal.toLowerCase()) throw new Error("the key does not match the published seal");
    console.log(JSON.stringify({ seal: "matches", salt: sealed.salt, ...count(sealed.key, values.answers) }, null, 1));
    return 0;
  }
  console.error("usage: blind_eval.mjs seal <spec.json> --out <folder> --key <file> | open <key file> --seal <sha256> --answers <text>");
  return 2;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { try { process.exitCode = main(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exitCode = 1; } }
