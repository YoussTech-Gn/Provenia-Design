// media-audit on generated clips, and French and English captions.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { checkCaptions, likelyOther, longestGap, parseCaptions } from "../skills/provenia/scripts/lib/captions.mjs";
import { anchorDrift, hasFfmpeg, loopSeam } from "../skills/provenia/scripts/lib/media.mjs";

const cli = fileURLToPath(new URL("../skills/provenia/scripts/provenia.mjs", import.meta.url));
const none = !hasFfmpeg() && "no-ffmpeg";
const NB = "\u202f";
const srt = (...cues) => cues.map(([a, b, text], i) => `${i + 1}\n00:00:0${a},000 --> 00:00:0${b},000\n${text}\n`).join("\n");
const read = (text, lang = "fr", duration = 10) => checkCaptions(parseCaptions(text), { lang, duration });

test("SRT and WebVTT are read, with markup removed", () => {
  const vtt = parseCaptions("\uFEFFWEBVTT\n\nNOTE made by hand\n\nintro\n00:01.000 --> 00:03.500 line:80%\n<v Awa>Bonjour <b>à tous</b>\n");
  assert.deepEqual(vtt, { errors: [], cues: [{ n: 1, start: 1, end: 3.5, lines: ["Bonjour à tous"] }] });
  assert.equal(parseCaptions(srt([1, 3, "Hi"]).replaceAll("\n", "\r\n")).cues.length, 1);
});

test("faults: overlap, bad timing, empty file, past the end of the video", () => {
  assert.match(read(srt([1, 4, "Un"], [3, 5, "Deux"])).faults[0], /before the previous/);
  assert.match(read(srt([4, 2, "Un"])).faults[0], /bad timing/);
  assert.ok(read("").faults.length);
  assert.match(read(srt([1, 9, "Un"]), "fr", 5).faults[0], /past the end/);
});

test("reading speed differs for French and English; long lines and three lines are reported", () => {
  const text = "a".repeat(37); // 18.5 characters per second over two seconds
  assert.ok(read(srt([1, 3, text]), "fr").style.length); assert.equal(read(srt([1, 3, text]), "en").style.length, 0);
  assert.match(read(srt([1, 7, "b".repeat(43)])).style[0], /43 characters/);
  assert.match(read(srt([1, 7, "a\nb\nc"])).style[0], /3 lines/);
  assert.equal(read(srt([1, 3, "ሰላም"]), "am").known, false);
});

test("French spacing is checked in French only; times and links are left alone", () => {
  assert.equal(read(srt([1, 4, `Prêt${NB}? «${NB}Oui${NB}» à 14:30`])).typography.length, 0);
  assert.match(read(srt([1, 4, "Prêt?"])).typography[0], /missing space/);
  assert.match(read(srt([1, 4, "Prêt ?"])).typography[0], /non-breaking/);
  assert.equal(read(srt([1, 4, "Prêt?"]), "fr-CA").typography.length, 0);
  assert.equal(read(srt([1, 4, "Ready? Yes: go!"]), "en").typography.length, 0);
});

test("loop analysis on synthetic frames", () => {
  const w = 40, h = 40, frame = (x) => { const f = Buffer.alloc(w * h * 4, 255); for (let y = 20; y < 36; y++) for (let i = 0; i < 8; i++) f.set([200, 0, 0, 255], (y * w + Math.round(x) + i) * 4); return f; };
  const swing = Array.from({ length: 20 }, (_, i) => frame(16 + 4 * Math.sin(i / 20 * 2 * Math.PI))), slide = Array.from({ length: 20 }, (_, i) => frame(4 + i));
  assert.equal(loopSeam(swing).ok, true); assert.equal(loopSeam(slide).ok, false);
  assert.equal(anchorDrift({ width: w, height: h, list: swing }).ok, true); assert.equal(anchorDrift({ width: w, height: h, list: slide }).ok, false);
});

function clip(dir, name, filter, extra = []) {
  const r = spawnSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", filter, ...extra, join(dir, name)], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
}
const x264 = ["-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p"];

test("generated clips: size, black export, missing captions, pixel format, seam and a damaged file", { skip: none, timeout: 120000 }, (t) => {
  const dir = mkdtempSync(join(tmpdir(), "prov-media-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const run = (...args) => { const r = spawnSync(process.execPath, [cli, "media-audit", ...args, "--json", "--out", "out"], { cwd: dir, encoding: "utf8" }); return { code: r.status, stderr: r.stderr, get: (id) => JSON.parse(r.stdout).checks.find((c) => c.id === id) }; };
  const tone = ["-f", "lavfi", "-i", "sine=frequency=440:duration=3"];
  clip(dir, "talk.mp4", "testsrc=size=180x320:rate=25:duration=3", [...tone, ...x264, "-c:a", "aac", "-shortest"]);
  writeFileSync(join(dir, "fr.srt"), "1\n00:00:00,200 --> 00:00:02,500\nBonjour à tous\n");
  const good = run("talk.mp4", "--preset", "vertical", "--captions", "fr.srt", "--lang", "fr");
  assert.equal(good.code, 0, good.stderr); assert.equal(good.get("media-captions").status, "PASS"); assert.ok(existsSync(join(dir, "out/media-sheet.png")));
  assert.equal(run("talk.mp4", "--aspect", "9:16").get("media-captions").status, "FAIL");
  assert.equal(run("talk.mp4", "--aspect", "9:16", "--no-speech").get("media-captions").status, "NOT_APPLICABLE");
  assert.equal(run("talk.mp4", "--aspect", "16:9", "--no-speech").get("media-dimensions").status, "FAIL");
  assert.equal(run("talk.mp4").code, 2);
  clip(dir, "black.mp4", "color=black:size=180x320:rate=25:duration=2", x264);
  const black = run("black.mp4", "--size", "180x320"); assert.equal(black.get("media-black-frames").status, "FAIL"); assert.equal(black.get("media-opening").certainty, "lead");
  clip(dir, "444.mp4", "testsrc=size=180x320:rate=25:duration=1", ["-c:v", "libx264", "-pix_fmt", "yuv444p"]);
  assert.equal(run("444.mp4", "--size", "180x320").get("media-codec").status, "FAIL");
  // A square that travels and never comes back: a seam and a drifting anchor.
  clip(dir, "drift.mp4", "color=white:size=320x320:rate=25:duration=2", ["-f", "lavfi", "-i", "color=red:size=80x80:rate=25:duration=2", "-filter_complex", "overlay=x=20+t*90:y=200", ...x264]);
  const drift = run("drift.mp4", "--size", "320x320", "--loop");
  assert.equal(drift.get("media-loop-seam").status, "FAIL"); assert.equal(drift.get("media-anchor-drift").status, "FAIL");
  clip(dir, "sway.mp4", "color=white:size=320x320:rate=25:duration=2", ["-f", "lavfi", "-i", "color=red:size=80x80:rate=25:duration=2", "-filter_complex", "overlay=x=120+30*sin(PI*t):y=200", ...x264]);
  const sway = run("sway.mp4", "--size", "320x320", "--loop");
  assert.equal(sway.get("media-loop-seam").status, "PASS"); assert.equal(sway.get("media-anchor-drift").status, "PASS");
  writeFileSync(join(dir, "bad.mp4"), "not a video");
  assert.equal(run("bad.mp4", "--size", "180x320").code, 1);
});

test("accents damaged by a wrong encoding are a fault; real French and Portuguese capitals are not", () => {
  const good = `Économisez dès aujourd’hui${NB}! Âge, cœur, « déjà »`;
  assert.deepEqual(read(srt([1, 5, good])).faults, []);
  assert.deepEqual(read(srt([1, 5, "NÃO, SÃO PAULO"]), "pt").faults, []);
  assert.match(read(srt([1, 5, Buffer.from(good, "latin1").toString("utf8")])).faults[0], /UTF-8/);
  assert.match(read(srt([1, 5, "Ã‰conomisez dÃ¨s aujourdâ€™hui"])).faults[0], /UTF-8/);
});

test("captions in the other language and long silent stretches are noticed", () => {
  const en = "Save a little every day and watch it grow with your friends", fr = "Mettez un peu de côté chaque jour avec vos amis et vous verrez";
  assert.equal(likelyOther(en, "fr"), "en"); assert.equal(likelyOther(fr, "en"), "fr");
  assert.equal(likelyOther(fr, "fr"), null); assert.equal(likelyOther(en, "en"), null); assert.equal(likelyOther(en, "wo"), null);
  assert.deepEqual(longestGap([{ start: 1, end: 3 }, { start: 4, end: 5 }], 12), [5, 12]);
});

test("sound leads: true peak, a voice lost in mono, sound a phone cannot play", { skip: none, timeout: 180000 }, (t) => {
  const dir = mkdtempSync(join(tmpdir(), "prov-sound-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  // Uncompressed sound in MOV, so the numbers do not depend on an encoder.
  const audit = (name, left, right = left) => {
    clip(dir, name, "testsrc=size=180x320:rate=25:duration=3", ["-f", "lavfi", "-i", `aevalsrc='${left}${right === null ? "" : `|${right}`}':s=48000:d=3`, ...x264, "-c:a", "pcm_s16le", "-shortest"]);
    const r = spawnSync(process.execPath, [cli, "media-audit", name, "--aspect", "9:16", "--no-speech", "--json", "--out", "out"], { cwd: dir, encoding: "utf8" });
    const checks = JSON.parse(r.stdout).checks;
    return { code: r.status, get: (id) => checks.find((c) => c.id === id), states: ["media-true-peak", "media-mono-fold", "media-small-speaker"].map((id) => checks.find((c) => c.id === id)?.status) };
  };
  const wave = (level, hz, phase = "0") => `${level}*sin(${hz}*2*PI*t+${phase})`;
  assert.deepEqual(audit("in-phase.mov", wave(0.2, 440)).states, ["PASS", "PASS", "PASS"]);
  assert.deepEqual(audit("inverted.mov", wave(0.2, 440), wave(-0.2, 440)).states, ["PASS", "FAIL", "PASS"]);
  // The stereo correlation of this one stays positive while its 1500 Hz part disappears in mono.
  const voice = audit("voice.mov", `${wave(0.25, 110)}+${wave(0.1, 1500)}`, `${wave(0.25, 110)}-${wave(0.1, 1500)}`);
  assert.deepEqual(voice.states, ["PASS", "FAIL", "PASS"]);
  assert.equal(voice.get("media-mono-fold").certainty, "lead"); assert.equal(voice.get("media-mono-fold").blocking, false);
  // A 90 degree shift is ordinary stereo width.
  assert.deepEqual(audit("shift.mov", wave(0.2, 440), wave(0.2, 440, "PI/2")).states, ["PASS", "PASS", "PASS"]);
  assert.deepEqual(audit("bass.mov", wave(0.3, 60)).states, ["PASS", "PASS", "FAIL"]);
  assert.deepEqual(audit("mono.mov", wave(0.2, 440), null).states, ["PASS", "NOT_APPLICABLE", "PASS"]);
  assert.deepEqual(audit("silent.mov", "0", "0").states, ["PASS", "NOT_APPLICABLE", "NOT_APPLICABLE"]);
  // Between the samples this tone reads above zero, yet no sample is clipped: a lead, never a stop.
  const hot = audit("hot.mov", wave(1, 12000, "PI/4"));
  assert.equal(hot.get("media-true-peak").status, "FAIL"); assert.equal(hot.get("media-true-peak").blocking, false); assert.equal(hot.code, 0);
});

test("Arabic captions: published reading speed and Arabic marks, only with --lang ar", () => {
  assert.equal(read(srt([1, 4, "هل أنت جاهز؟"]), "ar").known, true);
  assert.equal(read(srt([1, 4, "هل أنت جاهز؟ نعم، تفضل."]), "ar").typography.length, 0);
  assert.match(read(srt([1, 4, "هل أنت جاهز?"]), "ar").typography[0], /؟/);
  assert.match(read(srt([1, 4, "نعم, تفضل"]), "ar-MA").typography[0], /،/);
  assert.match(read(srt([1, 4, "هل أنتِ?"]), "ar").typography[0], /؟/);
  assert.match(read(srt([1, 4, "هل أنت جاهز ؟"]), "ar").typography[0], /space/);
  assert.equal(read(srt([1, 5, "شاهد What is Next.js? الآن بسعر 2,365"]), "ar").typography.length, 0);
  assert.equal(read(srt([1, 4, "هل أنت جاهز?"]), "en").typography.length, 0);
  assert.equal(read(srt([1, 3, "ا".repeat(38)]), "ar").style.length, 0); assert.ok(read(srt([1, 3, "ا".repeat(41)]), "ar").style.length);
});
