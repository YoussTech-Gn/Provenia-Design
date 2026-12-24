// provenia scene new <product|desk|interface> --to scene.py
// provenia scene still|draft|final <scene.py> [--at 40,85] [--frames 1-90] [--to <dir>] [--alpha] [--cpu] [--minutes 8] [--side 540] [--samples 16] [--blend]
// provenia scene sheet <video> [--to sheet.png]
// 3D scenes through Blender: one picture, then a small moving draft, then full size. Gives no gate evidence.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, resolve } from "node:path";
import { createHash } from "node:crypto";
import { parseArgs, UsageError } from "../lib/args.mjs";
import { finish, inputFile, projectPath } from "../lib/artifact-io.mjs";
import { STARTERS, findBlender, runScene } from "../lib/blender.mjs";
import { createEnvelope, addCheck, skipAll, writeEnvelope, exitCodeFor, EXIT } from "../lib/envelope.mjs";
import { encodeFrames, hasFfmpeg, motionSheet, probe } from "../lib/media.mjs";

// Short side in pixels and samples per pixel (DESIGNED: a draft frame should cost seconds on a processor).
export const QUALITY = Object.freeze({ still: { side: 720, samples: 48 }, draft: { side: 360, samples: 12 }, final: { side: null, samples: 32 } });
const MODES = Object.keys(QUALITY), even = (n) => Math.max(2, Math.round(n / 2) * 2);

export function frameSize([width, height], side) {
  const k = side ? Math.min(1, side / Math.min(width, height)) : 1;
  return { width: even(width * k), height: even(height * k) };
}
export function framesWanted(mode, { at, frames }, last) {
  const whole = (t) => { if (!/^\d+$/.test(t) || Number(t) < 1 || Number(t) > last) throw new UsageError(`frame ${t} is outside 1-${last}`); return Number(t); };
  if (mode === "still") return at ? [...new Set(at.split(",").map((t) => whole(t.trim())))] : [last];
  if (at) throw new UsageError("--at belongs to scene still; use --frames 1-40 here");
  const [, a, b] = frames ? /^(\d+)-(\d+)$/.exec(frames) ?? [] : [null, "1", String(last)];
  if (!a || whole(a) > whole(b)) throw new UsageError("--frames needs a range like 1-40");
  return Array.from({ length: b - a + 1 }, (_, i) => Number(a) + i);
}
// Finished frames are kept only while the script, its neighbours and the settings are the same.
export function sceneKey(script, settings) {
  const hash = createHash("sha256").update(JSON.stringify(settings));
  const dir = dirname(script);
  for (const name of readdirSync(dir).sort()) if (join(dir, name) === script || /\.(py|png|jpe?g|webp|svg|ttf|otf|exr|hdr)$/i.test(name)) { try { hash.update(name).update(readFileSync(join(dir, name))); } catch { /* A folder with a file-like name. */ } }
  return hash.digest("hex").slice(0, 12);
}

export async function main(argv) {
  const { flags, positionals } = parseArgs(argv, { root: { type: "string", default: "." }, to: { type: "string" }, at: { type: "string" }, frames: { type: "string" }, minutes: { type: "string" }, side: { type: "string" }, samples: { type: "string" },
    alpha: { type: "boolean", default: false }, cpu: { type: "boolean", default: false }, blend: { type: "boolean", default: false } });
  const [mode, given] = positionals;
  if (positionals.length !== 2 || !["new", "sheet", ...MODES].includes(mode)) throw new UsageError("use scene new <starter>, scene still|draft|final <scene.py>, or scene sheet <video>");
  if (mode === "new") return start(given, flags);
  if (mode === "sheet") return sheet(given, flags);
  const minutes = flags.minutes === undefined ? 0 : Number(flags.minutes);
  if (!Number.isFinite(minutes) || minutes < 0) throw new UsageError("--minutes needs a number");
  const chosen = (name, low, high) => { if (flags[name] === undefined) return undefined; const n = Number(flags[name]); if (!Number.isInteger(n) || n < low || n > high) throw new UsageError(`--${name} needs a whole number from ${low} to ${high}`); return n; };
  const quality = { ...QUALITY[mode] };
  for (const [name, low, high] of [["side", 180, 4320], ["samples", 4, 4096]]) quality[name] = chosen(name, low, high) ?? quality[name];
  if (extname(given) !== ".py") throw new UsageError("a scene is a Python file; make one with scene new product --to scene.py");
  const root = resolve(flags.root), { file, path, input } = inputFile(root, given), name = basename(file, ".py");
  const env = createEnvelope({ tool: "scene", target: path, surface: "none", argv, inputs: [input],
    limits: ["Working pictures. The gate does not read this file: check the finished film with media-audit, or the finished picture with render --target graphic."] });
  const home = join(root, ".provenia", "scene", name), out = resolve(root, flags.out ?? join(home, `${mode}.json`)), tool = findBlender();
  const end = (code) => { finish(env, writeEnvelope(env, { out, file: "" }), flags); return code; };
  if (!tool) {
    skipAll(env, ["scene-renders"], "no-blender");
    env.limits.push("No Blender found. Install it from blender.org, or `pip install bpy` for a Python version it supports, or set PROVENIA_BLENDER to the program.");
    if (!flags.quiet && !flags.json) process.stdout.write(`${env.limits.at(-1)}\n`);
    return end(EXIT.NO_CAPABILITY);
  }
  const add = (id, bad, message, evidence = {}) => addCheck(env, { id, status: bad ? "FAIL" : "PASS", blocking: bad, evidence, ...(bad ? { message } : {}) });
  let info = null;
  const asked = await runScene(tool, { script: file, mode: "info" }, (l) => { if (l.size) info = l; });
  if (!asked.ok || !info) { add("scene-renders", true, asked.error ?? "the scene does not set SIZE and FRAMES"); return end(EXIT.BLOCKING_FAIL); }

  const frames = framesWanted(mode, flags, info.frames), { side, samples } = quality, size = frameSize(info.size, side);
  const whole = frameSize(info.size, null), enlarged = mode === "final" && size.width < whole.width;
  if (enlarged) env.limits.push(`Rendered at ${size.width}x${size.height} and enlarged to ${whole.width}x${whole.height}; say so in the handoff.`);
  const settings = { ...size, samples, alpha: flags.alpha }, folder = join(home, `${mode}-${sceneKey(file, settings)}`);
  mkdirSync(folder, { recursive: true });
  const at = (f) => join(folder, `${String(f).padStart(4, "0")}.png`), pending = frames.filter((f) => !existsSync(at(f)));
  const times = []; let used = null, stopped = false;
  const say = (text) => { if (!flags.quiet && !flags.json) process.stdout.write(`${text}\n`); };
  if (pending.length < frames.length) say(`${frames.length - pending.length} of ${frames.length} frames are already there`);
  const result = pending.length ? await runScene(tool, { script: file, mode: "render", ...settings, frames: pending, out: folder, device: flags.cpu ? "cpu" : "auto", maxSeconds: minutes * 60, blend: flags.blend ? join(home, `${name}.blend`) : null }, (l) => {
    if (l.device) used = l.device;
    if (l.stopped) stopped = true;
    if (l.frame) { times.push(l.seconds); if (times.length === 2 || times.length % 20 === 0) say(`frame ${l.frame}: ${l.seconds} s; about ${Math.ceil((pending.length - times.length) * l.seconds / 60)} min left on ${used}`); }
  }) : { ok: true };
  const missing = frames.filter((f) => !existsSync(at(f)));
  add("scene-renders", !result.ok, result.error, { tool: tool.kind, blender: info.blender, device: used, rendered: times.length });
  if (!result.ok) return end(EXIT.BLOCKING_FAIL);
  add("scene-complete", missing.length > 0, `${missing.length} of ${frames.length} frames are missing${stopped ? " because --minutes ran out" : ""}; run the same command again to continue`, { missing: missing.length });
  const pace = times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length * 100) / 100 : null;
  env.summary = { frames: projectPath(root, folder), ...size, fps: info.fps, secondsPerFrame: pace };
  if (pace && mode !== "final") {
    // Time follows pixels and samples; a rough guide for planning, not a promise.
    const guess = (side, n) => { const s = frameSize(info.size, side); return Math.ceil(pace * s.width * s.height / (size.width * size.height) * n / samples * info.frames / 60); };
    env.summary.finalMinutesGuess = { fullSize: guess(null, QUALITY.final.samples), side540samples16: guess(540, 16) };
    say(`${pace} s per frame. All ${info.frames} frames: roughly ${env.summary.finalMinutesGuess.fullSize} min with scene final, ${env.summary.finalMinutesGuess.side540samples16} min with --side 540 --samples 16`);
  }
  if (missing.length) return end(exitCodeFor(env));
  const target = resolve(root, flags.to ?? home); mkdirSync(target, { recursive: true });
  if (mode === "still") for (const f of frames) { const picture = join(target, `${name}-${f}.png`); copyFileSync(at(f), picture); say(picture); }
  else if (!hasFfmpeg()) env.limits.push("FFmpeg is missing, so the frames were not joined into a film.");
  else {
    const film = join(target, `${name}-${mode}${flags.alpha ? ".webm" : ".mp4"}`);
    const joined = encodeFrames(folder, film, { fps: info.fps, first: frames[0], count: frames.length, alpha: flags.alpha, size: mode === "final" ? whole : null });
    add("scene-film", !joined, "FFmpeg could not join the frames", { frames: frames.length });
    if (joined) {
      env.summary.film = projectPath(root, film); say(film);
      const seen = probe(film), picture = join(target, `${name}-${mode}-sheet.png`);
      if (motionSheet(film, seen, picture)) { env.summary.motionSheet = projectPath(root, picture); say(picture); }
    }
  }
  // Older versions of the same scene go; the newest frames of each mode stay so that a run can continue.
  if (!missing.length) for (const old of readdirSync(home)) if (new RegExp(`^${mode}-[0-9a-f]{12}$`).test(old) && join(home, old) !== folder) rmSync(join(home, old), { recursive: true, force: true });
  return end(exitCodeFor(env));
}

function start(name, flags) {
  const known = readdirSync(STARTERS).filter((f) => f.endsWith(".py")).map((f) => f.slice(0, -3));
  if (!known.includes(name)) throw new UsageError(`starters: ${known.join(", ")}`);
  const to = resolve(flags.root, flags.to ?? "scene.py");
  if (existsSync(to)) throw new UsageError(`${to} exists already; choose another name with --to`);
  mkdirSync(dirname(to), { recursive: true });
  writeFileSync(to, readFileSync(join(STARTERS, `${name}.py`)));
  if (!flags.quiet) process.stdout.write(`${to}\n`);
  return EXIT.OK;
}

function sheet(given, flags) {
  const { file } = inputFile(resolve(flags.root), given), to = resolve(flags.root, flags.to ?? `${given.replace(/\.\w+$/, "")}-sheet.png`);
  if (!hasFfmpeg()) { process.stderr.write("FFmpeg is needed to read the film\n"); return EXIT.NO_CAPABILITY; }
  const info = probe(file), made = info && motionSheet(file, info, to);
  if (!made) { process.stderr.write("the film could not be read\n"); return EXIT.BLOCKING_FAIL; }
  if (!flags.quiet) process.stdout.write(`${to}\nframes: ${made.frames.map((f) => `${f.frame}${f.why === "fast" ? "*" : ""}`).join(" ")}   (* = fastest moments)\n`);
  return EXIT.OK;
}
