// provenia media-audit <file> (--size WxH | --aspect 9:16 | --preset vertical) [--captions <srt|vtt>]
//   [--lang fr] [--no-speech] [--loop] [--alpha] [--root <dir>]
// provenia media-audit <file> --audio [--root <dir>]
// Technical checks on a finished video or looping animation. It cannot tell whether the story works.
import { readFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { parseArgs, UsageError } from "../lib/args.mjs";
import { finish, inputFile } from "../lib/artifact-io.mjs";
import { getPreset, parseSize } from "../lib/canvas-presets.mjs";
import { checkCaptions, longestGap, parseCaptions } from "../lib/captions.mjs";
import { createEnvelope, addCheck, addMeasurement, skipAll, writeEnvelope, exitCodeFor, EXIT } from "../lib/envelope.mjs";
import { MAX_FOLD_LOSS, MAX_PHONE_LOSS, SILENT, auditSound } from "../lib/sound-audit.mjs";
import { anchorDrift, contactSheet, frames, hasFfmpeg, loopSeam, probe, scan } from "../lib/media.mjs";

export const MEDIA_CHECKS = Object.freeze(["media-decodes", "media-dimensions", "media-codec", "media-frame-rate", "media-black-frames", "media-opening", "media-frozen", "media-loudness", "media-true-peak", "media-mono-fold", "media-small-speaker", "media-captions"]);
const SOUND_CHECKS = ["media-loudness", "media-true-peak", "media-mono-fold", "media-small-speaker"];
const TARGET_LUFS = -14, round = (n) => Math.round(n * 100) / 100;
const total = (spans) => spans.reduce((n, [a, b]) => n + b - a, 0);

export async function main(argv) {
  const { flags, positionals } = parseArgs(argv, {
    root: { type: "string", default: "." }, size: { type: "string" }, aspect: { type: "string" }, preset: { type: "string" }, captions: { type: "string" }, lang: { type: "string" },
    "no-speech": { type: "boolean", default: false }, loop: { type: "boolean", default: false }, alpha: { type: "boolean", default: false }, audio: { type: "boolean", default: false },
  });
  if (positionals.length !== 1) throw new UsageError("media-audit needs one video file, or one sound file with --audio");
  if (flags.audio) return auditSound(positionals[0], flags, argv);
  if ([flags.size, flags.aspect, flags.preset].filter((v) => v !== undefined).length !== 1) throw new UsageError("say what the frame should be with one of --size 1080x1920, --aspect 9:16 or --preset vertical");
  if (flags.captions && flags["no-speech"]) throw new UsageError("--captions and --no-speech contradict each other");
  if (flags.captions && !flags.lang) throw new UsageError("--captions needs --lang, for example --lang fr or --lang en");
  const preset = flags.preset ? getPreset(flags.preset) : null, size = flags.size ? parseSize(flags.size) : null;
  const ratio = flags.aspect ? /^(\d+):(\d+)$/.exec(flags.aspect)?.slice(1).map(Number) : preset ? [preset.width, preset.height] : null;
  if (flags.aspect && !(ratio?.[0] && ratio[1])) throw new UsageError("--aspect needs a ratio like 9:16");
  const root = resolve(flags.root), { file, path, input } = inputFile(root, positionals[0]);
  const captions = flags.captions ? inputFile(root, flags.captions) : null;
  const env = createEnvelope({ tool: "media-audit", target: path, surface: "video", argv, inputs: [input, ...(captions ? [captions.input] : [])],
    limits: ["Technical checks only. Story, pacing, voice and rights need a reviewer.", "Text burned into the picture is not read; check its spelling and safe zone on the contact sheet.",
      ...(flags["no-speech"] ? ["The command was told that nobody speaks in this video; it did not listen."] : []), ...(preset ? [`Safe zone from preset ${preset.id}, read ${preset.readAt} (${preset.sourceKind}).`] : [])] });
  const out = writeEnvelope(env, { out: flags.out, root, file: "media.json" });
  const loopIds = flags.loop ? ["media-loop-seam", "media-anchor-drift"] : [];
  if (!hasFfmpeg()) { skipAll(env, [...MEDIA_CHECKS, ...loopIds], "no-ffmpeg"); finish(env, out, flags); return EXIT.NO_CAPABILITY; }
  const add = (id, bad, message, evidence = {}, { lead = false, blocking = true } = {}) => addCheck(env, { id, status: bad ? "FAIL" : "PASS", blocking: blocking && !lead, certainty: lead ? "lead" : "certain", evidence, ...(bad ? { message } : {}) });
  const lead = { lead: true }, info = probe(file), seen = info && scan(file, info);
  add("media-decodes", !seen?.ok, info ? `the file breaks while decoding: ${seen.error}` : "no readable video stream", { error: seen?.error ?? null });
  if (!seen?.ok) { skipAll(env, [...MEDIA_CHECKS.slice(1), ...loopIds], "video-unreadable"); finish(env, out, flags); return EXIT.BLOCKING_FAIL; }

  const fits = size ? info.width === size.width && info.height === size.height : Math.abs(info.width / info.height - ratio[0] / ratio[1]) < 0.005;
  add("media-dimensions", !fits || !info.square, `the frame is ${info.width}x${info.height}${info.square ? "" : " with non-square pixels"}; expected ${size ? flags.size : ratio.join(":")}`, { width: info.width, height: info.height, expected: size ?? ratio });
  const shortSide = Math.min(info.width, info.height);
  add("media-resolution", shortSide < 720, `the short side is ${shortSide} px; platforms enlarge it and it looks soft (1080 is usual)`, { shortSide, minimum: 720 }, lead);
  const web = { h264: ["yuv420p", "yuvj420p"], hevc: null, vp9: null, vp8: null, av1: null, webp: null, apng: null }, known = info.codec in web;
  const codec = !known ? `${info.codec} is an editing or legacy format; deliver H.264, HEVC, VP9 or AV1${info.codec === "gif" ? " (GIF has 256 colours and hard edges)" : ""}`
    : web[info.codec] && !web[info.codec].includes(info.pixels) && !flags.alpha ? `${info.codec} with ${info.pixels} does not play on many phones and browsers; export yuv420p` : flags.alpha && !info.alpha ? "no transparency in this file" : null;
  add("media-codec", Boolean(codec), codec, { codec: info.codec, pixels: info.pixels, alpha: info.alpha, container: info.container });
  add("media-frame-rate", !info.fps || Math.abs(info.fps - info.baseFps) > 0.02 * info.baseFps, "the frame rate varies; editors and platforms may drift the sound", { average: round(info.fps), base: round(info.baseFps) }, lead);
  const black = total(seen.black), first = seen.black.find(([a]) => a < 0.05);
  add("media-black-frames", black >= info.duration * 0.5, "at least half of the video is black; the export probably failed", { spans: seen.black.slice(0, 20), seconds: round(black) });
  add("media-opening", Boolean(first), "the first frame is black, so the feed preview is empty; open on a picture", { blackUntil: first?.[1] ?? 0 }, lead);
  const frozen = seen.frozen.filter(([a, b]) => b - a >= 1.5);
  add("media-frozen", frozen.length > 0, "the picture stands still; confirm each hold is meant", { spans: frozen.slice(0, 20) }, lead);
  if (!seen.loudness) for (const id of SOUND_CHECKS) addCheck(env, { id, status: "NOT_APPLICABLE", reason: "no-audio" });
  else {
    const { integrated, peak, phone, speech, folded } = seen.loudness, quiet = (v) => !Number.isFinite(v) || v <= SILENT, silent = quiet(peak);
    // Without one full block of 400 ms the meter answers -70 LUFS, which says nothing about the sound.
    const short = !silent && seen.loudness.momentary.full === null;
    if (short) addCheck(env, { id: "media-loudness", status: "NOT_APPLICABLE", reason: "shorter-than-400ms" });
    else add("media-loudness", silent || Math.abs(integrated - TARGET_LUFS) > 2, silent ? "the sound track is silent" : `${integrated} LUFS; aim near ${TARGET_LUFS} LUFS`, { integrated: silent ? null : integrated, target: TARGET_LUFS, basis: "common practice; YouTube, TikTok and Instagram publish no official target" }, lead);
    add("media-true-peak", peak > -1, `the true peak is ${peak} dBTP; stay under -1, because later encoding can push it into distortion`, { truePeak: Number.isFinite(peak) ? peak : null, limit: -1, basis: "EBU R 128" }, lead);
    if (info.channels < 2 || quiet(speech)) addCheck(env, { id: "media-mono-fold", status: "NOT_APPLICABLE", reason: info.channels < 2 ? "one-channel" : "no-sound-in-speech-band" });
    else {
      const loss = round(speech - folded);
      add("media-mono-fold", loss > MAX_FOLD_LOSS, `voices and mid sounds lose ${loss} LU when both channels play from one speaker; check for an inverted channel or a stereo widener`, { stereo: speech, folded, loss, limit: MAX_FOLD_LOSS, band: "300-3400 Hz", basis: "DESIGNED threshold" }, lead);
    }
    if (silent || quiet(integrated)) addCheck(env, { id: "media-small-speaker", status: "NOT_APPLICABLE", reason: silent ? "silent" : short ? "shorter-than-400ms" : "too-quiet" });
    else {
      const loss = round(integrated - phone);
      add("media-small-speaker", loss > MAX_PHONE_LOSS, "most of this sound is below 200 Hz, which phone speakers barely play; add higher harmonics or another layer", { full: integrated, above200Hz: phone, loss, limit: MAX_PHONE_LOSS, basis: "DESIGNED threshold" }, lead);
      addMeasurement(env, { kind: "loudness", value: integrated, unit: "LUFS", class: "MEASURED", method: "FFmpeg ebur128 integrated" });
    }
    env.limits.push("Sound levels are averages over the whole file, so a short fault can hide. No tool here hears timbre, fit or annoyance: listen on a phone speaker and on headphones.");
  }

  if (captions) {
    const parsed = parseCaptions(readFileSync(captions.file, "utf8")), r = checkCaptions(parsed, { duration: info.duration, lang: flags.lang });
    add("media-captions", r.faults.length > 0, r.faults.slice(0, 3).join("; "), { file: captions.path, offenders: r.faults.slice(0, 20) });
    add("media-caption-comfort", r.style.length > 0, `${r.style.length} finding(s): ${r.style.slice(0, 3).join("; ")}`, { charactersPerSecond: r.limit, offenders: r.style.slice(0, 40), ...(r.known ? {} : { note: `no published reading speed is stored for ${flags.lang}; the French limit is used as a cautious guide` }) }, r.known ? { blocking: false } : lead);
    add("media-caption-typography", r.typography.length > 0, r.typography.slice(0, 3).join("; "), { offenders: r.typography.slice(0, 40) }, lead);
    add("media-caption-language", Boolean(r.other), `the words look like ${r.other}, but --lang says ${flags.lang}; check that this is the right file`, { declared: flags.lang, looksLike: r.other }, lead);
    if (info.audio) {
      const [from, to] = longestGap(parsed.cues, info.duration), gap = to - from;
      add("media-caption-coverage", gap >= Math.max(5, info.duration * 0.4), `no caption from ${from.toFixed(1)} to ${to.toFixed(1)} s; confirm that nobody speaks there`, { longestGap: round(gap), from: round(from), to: round(to) }, lead);
    }
  } else if (!info.audio || flags["no-speech"]) addCheck(env, { id: "media-captions", status: "NOT_APPLICABLE", reason: info.audio ? "declared-no-speech" : "no-audio" });
  else add("media-captions", !info.subtitles, "this video has sound but no captions; pass --captions <file> --lang <code>, or --no-speech if nobody talks", { embedded: info.subtitles });
  if (!captions && info.subtitles) env.limits.push("The video holds a caption track that was not read; pass the caption file with --captions to check it.");

  if (flags.loop) {
    const set = frames(file, info), seam = loopSeam(set.list), drift = anchorDrift(set);
    if (set.list.length >= 900) env.limits.push("Only the first 900 frames of the loop were compared.");
    if (!seam) skipAll(env, loopIds, "too-few-frames");
    else {
      add("media-loop-seam", !seam.ok, "the jump from the last frame back to the first is visible", { seam: round(seam.seam), usualStep: round(seam.usual) });
      if (drift.reason) addCheck(env, { id: "media-anchor-drift", status: "SKIPPED", reason: drift.reason, certainty: "lead" });
      else add("media-anchor-drift", !drift.ok, `the subject ends ${round(drift.x * 100)}% across and ${round(drift.y * 100)}% down from where it began; lock the camera`, { x: round(drift.x), y: round(drift.y), limit: 0.03 }, lead);
    }
  }
  for (const [kind, value, unit] of [["duration", round(info.duration), "s"], ["frame-rate", round(info.fps), "fps"]]) addMeasurement(env, { kind, value, unit, class: "MEASURED", method: "ffprobe" });
  const sheet = out.endsWith("media.json") ? "media-sheet.png" : `${basename(out, ".json")}-sheet.png`;
  if (contactSheet(file, info, join(dirname(out), sheet), preset?.safe.map((v) => v / preset.width))) env.summary = { contactSheet: sheet };
  finish(env, out, flags);
  return exitCodeFor(env);
}
