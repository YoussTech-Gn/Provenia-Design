// media-audit --audio: a sound file without a picture, such as a sonic logo or an interface sound.
import { addCheck, addMeasurement, createEnvelope, exitCodeFor, EXIT, skipAll, writeEnvelope } from "./envelope.mjs";
import { UsageError } from "./args.mjs";
import { finish, inputFile } from "./artifact-io.mjs";
import { edges, hasFfmpeg, probeSound, scanSound } from "./media.mjs";

export const AUDIO_CHECKS = Object.freeze(["audio-decodes", "audio-audible", "audio-true-peak", "audio-edges", "audio-small-speaker", "audio-mono-fold"]);
// Starting points chosen for Provenia, not a standard. See docs/RESEARCH_LOG.md for the clips behind them.
export const MAX_FOLD_LOSS = 6, MAX_PHONE_LOSS = 10, SILENT = -60;
const MIN_EDGE = 20, LONGEST_EDGE_READ = 600;
const VIDEO_ONLY = ["size", "aspect", "preset", "captions", "lang", "no-speech", "loop", "alpha"];
const round = (n) => Math.round(n * 100) / 100;

export function auditSound(given, flags, argv) {
  const wrong = VIDEO_ONLY.filter((f) => flags[f]);
  if (wrong.length) throw new UsageError(`--audio is for a sound file and does not go with --${wrong.join(", --")}`);
  const { file, path, input } = inputFile(flags.root, given);
  const capable = hasFfmpeg(), info = capable ? probeSound(file) : null;
  if (info?.picture) throw new UsageError(`${given} has a picture; check it as a video, without --audio`);
  const env = createEnvelope({ tool: "media-audit", target: path, surface: "audio", argv, inputs: [input],
    limits: ["Technical checks only. No tool here hears timbre, fit or annoyance: listen on a phone speaker and on headphones.", "No loudness target is applied: a sound file is mixed later, and interface sounds are matched to each other by ear.", "No search for similar sound trademarks was made."] });
  const out = writeEnvelope(env, { out: flags.out, root: flags.root, file: "audio.json" });
  if (!capable) { skipAll(env, AUDIO_CHECKS, "no-ffmpeg"); finish(env, out, flags); return EXIT.NO_CAPABILITY; }
  const add = (id, bad, message, evidence, blocking = false) => addCheck(env, { id, status: bad ? "FAIL" : "PASS", blocking, certainty: blocking ? "certain" : "lead", evidence, ...(bad ? { message } : {}) });
  const skip = (id, status, reason) => addCheck(env, { id, status, reason, certainty: "lead" });

  const seen = info?.sound ? scanSound(file, info) : null;
  add("audio-decodes", !seen?.ok || !seen.levels, seen ? `the file breaks while decoding: ${seen.error}` : "no readable sound in this file", { error: seen?.error ?? null, codec: info?.codec ?? null }, true);
  if (!seen?.ok || !seen.levels) { skipAll(env, AUDIO_CHECKS.slice(1), "sound-unreadable"); finish(env, out, flags); return EXIT.BLOCKING_FAIL; }

  const { peak, integrated, momentary } = seen.levels, silent = !Number.isFinite(peak) || peak <= SILENT;
  add("audio-audible", silent, "the file is silent", { truePeak: Number.isFinite(peak) ? peak : null, limit: SILENT }, true);
  if (silent) for (const id of AUDIO_CHECKS.slice(2)) skip(id, "NOT_APPLICABLE", "silent");
  else {
    add("audio-true-peak", peak > -1, `the true peak is ${peak} dBTP; stay under -1, because later encoding can push it into distortion`, { truePeak: peak, limit: -1, basis: "EBU R 128" });
    const edge = info.duration > LONGEST_EDGE_READ ? null : edges(file, info);
    if (!edge) skip("audio-edges", "SKIPPED", info.duration > LONGEST_EDGE_READ ? "longer-than-ten-minutes" : "samples-unreadable");
    else {
      const loud = [["starts", edge.start], ["ends", edge.end]].filter(([, v]) => v < MIN_EDGE).map(([word]) => word);
      add("audio-edges", loud.length > 0, `the sound ${loud.join(" and ")} abruptly and may click; add a fade of a few milliseconds`, { startBelowPeak: round(edge.start), endBelowPeak: round(edge.end), minimum: MIN_EDGE, unit: "dB", basis: "DESIGNED threshold" });
    }
    const loss = round(momentary.full - (momentary.phone ?? SILENT));
    add("audio-small-speaker", loss > MAX_PHONE_LOSS, "most of this sound is below 200 Hz, which phone speakers barely play; add higher harmonics or another layer", { full: momentary.full, above200Hz: momentary.phone, loss, limit: MAX_PHONE_LOSS, basis: "DESIGNED threshold" });
    if (info.channels < 2 || momentary.speech === null || momentary.speech <= SILENT) skip("audio-mono-fold", "NOT_APPLICABLE", info.channels < 2 ? "one-channel" : "no-sound-in-speech-band");
    else {
      const fold = round(momentary.speech - (momentary.folded ?? SILENT));
      add("audio-mono-fold", fold > MAX_FOLD_LOSS, `mid sounds lose ${fold} LU when both channels play from one speaker; check for an inverted channel or a stereo widener`, { stereo: momentary.speech, folded: momentary.folded, loss: fold, limit: MAX_FOLD_LOSS, band: "300-3400 Hz", basis: "DESIGNED threshold" });
    }
    addMeasurement(env, { kind: "loudness-momentary-max", value: momentary.full, unit: "LUFS", class: "MEASURED", method: "FFmpeg ebur128, loudest 400 ms block, after 0.4 s of added silence" });
    if (info.duration >= 0.4) addMeasurement(env, { kind: "loudness", value: integrated, unit: "LUFS", class: "MEASURED", method: "FFmpeg ebur128 integrated, after 0.4 s of added silence" });
  }
  for (const [kind, value, unit] of [["duration", round(info.duration), "s"], ["channels", info.channels, "channels"]]) addMeasurement(env, { kind, value, unit, class: "MEASURED", method: "ffprobe" });
  finish(env, out, flags);
  return exitCodeFor(env);
}
