// scene: Blender discovery, frame choice, cache key, the runner protocol (with a stand-in), and the motion sheet.
import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { findBlender, lastError, RUNNER, STARTERS } from "../skills/provenia/scripts/lib/blender.mjs";
import { frameSize, framesWanted, sceneKey } from "../skills/provenia/scripts/cmd/scene.mjs";
import { hasFfmpeg, telling } from "../skills/provenia/scripts/lib/media.mjs";

const cli = fileURLToPath(new URL("../skills/provenia/scripts/provenia.mjs", import.meta.url));
const noFfmpeg = !hasFfmpeg() && "no-ffmpeg", posix = process.platform === "win32" && "stand-in needs a POSIX shell";
const run = (cwd, args, env = {}) => spawnSync(process.execPath, [cli, "scene", ...args], { cwd, encoding: "utf8", env: { ...process.env, ...env } });
const folder = (t) => { const dir = mkdtempSync(join(tmpdir(), "provenia-scene-")); t.after(() => rmSync(dir, { recursive: true, force: true })); return dir; };

// Speaks the runner's protocol and draws flat pictures with FFmpeg, so no Blender is needed.
function standIn(dir, { fail = false, only = Infinity } = {}) {
  const path = join(dir, "blender");
  writeFileSync(path, `#!${process.execPath}
const { spawnSync } = require("node:child_process");
const job = JSON.parse(process.argv.at(-1)), say = (o) => console.log("PROVENIA " + JSON.stringify(o));
if (job.mode === "info") { say({ size: [400, 600], frames: 12, fps: 24, blender: "stand-in" }); process.exit(0); }
if (${fail}) { console.error('Traceback:\\n  File "/x/scene.py", line 9, in build\\nNameError: name "jar" is not defined'); process.exit(1); }
say({ device: "CPU" });
for (const f of job.frames.slice(0, ${only})) { spawnSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "color=0x" + (f * 20).toString(16).padStart(2, "0") + "8040:s=" + job.width + "x" + job.height, "-frames:v", "1", job.out + "/" + String(f).padStart(4, "0") + ".png"]); say({ frame: f, seconds: 1 }); }
if (job.frames.length > ${only}) say({ stopped: ${only} });
`);
  chmodSync(path, 0o755);
  return { PROVENIA_BLENDER: path };
}

test("Blender is found by name, by variable, or as a Python with bpy; never guessed", (t) => {
  const dir = folder(t), file = join(dir, "blender"), python = join(dir, "python3.13");
  writeFileSync(file, ""); writeFileSync(python, "");
  const none = () => null;
  assert.deepEqual(findBlender({ env: { PROVENIA_BLENDER: file }, find: none }), { kind: "blender", path: file });
  assert.deepEqual(findBlender({ env: { PROVENIA_BLENDER: python }, find: none, check: () => true }), { kind: "python", path: python });
  assert.equal(findBlender({ env: { PROVENIA_BLENDER: python }, find: none, check: () => false }), null);
  assert.equal(findBlender({ env: { PROVENIA_BLENDER: join(dir, "gone") }, find: () => file }), null, "a wrong variable is not replaced silently");
  assert.deepEqual(findBlender({ env: {}, os: "linux", find: (n) => n === "python3" ? python : null, check: () => true }), { kind: "python", path: python });
  assert.equal(findBlender({ env: {}, os: "linux", find: none }), null);
  mkdirSync(join(dir, "Blender Foundation", "Blender 4.5"), { recursive: true }); mkdirSync(join(dir, "Blender Foundation", "Blender 5.3"));
  for (const v of ["4.5", "5.3"]) writeFileSync(join(dir, "Blender Foundation", `Blender ${v}`, "blender.exe"), "");
  assert.match(findBlender({ env: { ProgramFiles: dir }, os: "win32", find: none }).path, /5\.3/);
});

test("frames: the last one for a still, all for a draft, and nothing outside the scene", () => {
  assert.deepEqual(framesWanted("still", {}, 90), [90]);
  assert.deepEqual(framesWanted("still", { at: "1, 45,45" }, 90), [1, 45]);
  assert.deepEqual(framesWanted("draft", { frames: "3-5" }, 90), [3, 4, 5]);
  assert.equal(framesWanted("final", {}, 90).length, 90);
  for (const [mode, flags] of [["still", { at: "91" }], ["draft", { frames: "5-3" }], ["draft", { frames: "5" }], ["draft", { at: "3" }], ["final", { frames: "0-4" }]]) assert.throws(() => framesWanted(mode, flags, 90), { usage: true });
  assert.deepEqual(frameSize([1080, 1920], 360), { width: 360, height: 640 });
  assert.deepEqual(frameSize([300, 300], 720), { width: 300, height: 300 }, "a small scene is not enlarged");
});

test("a changed script, picture or setting starts new frames", (t) => {
  const dir = folder(t), script = join(dir, "a.py"); writeFileSync(script, "x"); writeFileSync(join(dir, "art.png"), "1");
  const first = sceneKey(script, { width: 1 });
  assert.equal(sceneKey(script, { width: 1 }), first); assert.notEqual(sceneKey(script, { width: 2 }), first);
  writeFileSync(join(dir, "notes.md"), "n"); assert.equal(sceneKey(script, { width: 1 }), first);
  writeFileSync(join(dir, "art.png"), "2"); assert.notEqual(sceneKey(script, { width: 1 }), first);
});

test("the error names the cause and the line in the scene", () => {
  const log = 'Traceback (most recent call last):\n  File "/s/run_scene.py", line 90, in main\n  File "/w/film.py", line 15, in build\nAttributeError: module kit has no attribute x\nBlender quit';
  assert.equal(lastError(log), 'AttributeError: module kit has no attribute x · File "/w/film.py", line 15, in build');
});

test("the sheet holds both ends and the fastest moments", () => {
  const steps = Array(60).fill(0.5); steps[30] = 20; steps[10] = 9;
  const picked = telling(steps), at = picked.map((p) => p.frame);
  assert.ok([0, 60, 10, 29, 30, 31].every((f) => at.includes(f))); assert.ok(at.length <= 16);
  assert.deepEqual(at, [...at].sort((a, b) => a - b));
  assert.ok(telling(Array(40).fill(0)).every((p) => p.why !== "fast"), "a still film has no fast moment");
  assert.equal(telling([1, 1]).length, 3);
});

test("without Blender every render is SKIPPED with exit 3", (t) => {
  const dir = folder(t); writeFileSync(join(dir, "s.py"), "");
  const r = run(dir, ["still", "s.py"], { PROVENIA_BLENDER: join(dir, "none") });
  assert.equal(r.status, 3); assert.match(r.stdout, /SKIPPED scene-renders: no-blender/);
  assert.equal(run(dir, ["still", "s.txt"]).status, 2); assert.equal(run(dir, ["bake", "s.py"]).status, 2);
});

test("starters are copied, never over an existing file", (t) => {
  const dir = folder(t);
  for (const name of ["product", "desk", "interface"]) { assert.equal(run(dir, ["new", name, "--to", `film/${name}.py`]).status, 0); assert.match(readFileSync(join(dir, "film", `${name}.py`), "utf8"), /GPL-3\.0-or-later/); }
  assert.equal(run(dir, ["new", "desk", "--to", "film/desk.py"]).status, 2); assert.equal(run(dir, ["new", "castle"]).status, 2);
});

test("every script that uses Blender's API names its licence", () => {
  for (const f of [RUNNER, join(STARTERS, "../kit.py"), ...readdirSync(STARTERS).filter((n) => n.endsWith(".py")).map((n) => join(STARTERS, n))]) assert.match(readFileSync(f, "utf8").slice(0, 60), /SPDX-License-Identifier: GPL-3\.0-or-later/);
  assert.match(readFileSync(join(STARTERS, "../LICENSE"), "utf8"), /GNU GENERAL PUBLIC LICENSE\s+Version 3/);
});

test("draft: film, sheet, and frames that are not made twice", { skip: noFfmpeg || posix }, (t) => {
  const dir = folder(t); writeFileSync(join(dir, "s.py"), "x");
  const cut = run(dir, ["draft", "s.py"], standIn(dir, { only: 5 }));
  assert.equal(cut.status, 1); assert.match(cut.stdout, /7 of 12 frames are missing because --minutes ran out/);
  const rest = run(dir, ["draft", "s.py"], standIn(dir));
  assert.equal(rest.status, 0, rest.stdout + rest.stderr); assert.match(rest.stdout, /5 of 12 frames are already there/);
  const home = join(dir, ".provenia", "scene", "s"), env = JSON.parse(readFileSync(join(home, "draft.json"), "utf8"));
  assert.equal(env.surface, "none"); assert.equal(env.summary.width, 360); assert.ok(env.summary.finalMinutesGuess.fullSize >= 1);
  assert.ok(existsSync(join(home, "s-draft.mp4")) && existsSync(join(home, "s-draft-sheet.png")));
  assert.ok(!existsSync(join(dir, ".provenia", "runs")), "the gate must not meet these files");
  const small = run(dir, ["final", "s.py", "--side", "200", "--to", "out"], standIn(dir));
  assert.equal(small.status, 0, small.stdout + small.stderr);
  assert.match(JSON.parse(readFileSync(join(home, "final.json"), "utf8")).limits.join(), /Rendered at 200x300 and enlarged to 400x600/);
  const size = spawnSync("ffprobe", ["-v", "error", "-show_entries", "stream=width,height", "-of", "csv=p=0", join(dir, "out", "s-final.mp4")], { encoding: "utf8" }).stdout.trim();
  assert.equal(size, "400,600");
});

test("a broken scene fails with its own message", { skip: noFfmpeg || posix }, (t) => {
  const dir = folder(t); writeFileSync(join(dir, "s.py"), "x");
  const r = run(dir, ["still", "s.py"], standIn(dir, { fail: true }));
  assert.equal(r.status, 1); assert.match(r.stdout, /NameError: name "jar" is not defined/);
});

const real = findBlender();
test("the three starters build and render in a real Blender", { skip: !real && "no-blender" }, (t) => {
  const dir = folder(t);
  for (const name of ["product", "desk", "interface"]) {
    run(dir, ["new", name, "--to", `${name}.py`]);
    const r = run(dir, ["still", `${name}.py`, "--side", "180", "--samples", "4"]);
    assert.equal(r.status, 0, r.stdout + r.stderr);
  }
});
