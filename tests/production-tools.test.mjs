import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, posix, win32 } from "node:path";
import { detectProductionTools, productionLine } from "../skills/provenia/scripts/lib/production-tools.mjs";
import { collectDoctor } from "../skills/provenia/scripts/cmd/doctor.mjs";
import { validate, loadSchema } from "../skills/provenia/scripts/lib/schema.mjs";

// A pretend disk: a list of files (with text where it matters), read with the rules of that system.
function disk(entries, path, links = {}) {
  const files = new Map(entries.map((e) => Array.isArray(e) ? [path.normalize(e[0]), e[1]] : [path.normalize(e), ""]));
  const under = (dir) => { const start = path.normalize(dir).replace(/[\\/]$/, "") + path.sep; return [...files.keys()].filter((f) => f.startsWith(start)).map((f) => f.slice(start.length).split(path.sep)[0]); };
  return { exists: (p) => files.has(path.normalize(p)) || under(p).length > 0, list: (dir) => [...new Set(under(dir))], read: (p) => files.get(path.normalize(p)) ?? "", real: (p) => links[p] ?? p };
}
const on = (os, entries, { env = {}, links, ...rest } = {}) => {
  const windows = os === "win32", path = windows ? win32 : posix;
  return detectProductionTools({ os, root: windows ? "C:\\work\\site" : "/work/site", home: windows ? "C:\\Users\\me" : "/home/me", files: disk(entries, path, links),
    env: windows ? { ProgramFiles: "C:\\Program Files", "ProgramFiles(x86)": "C:\\Program Files (x86)", ...env } : env, ...rest });
};
const foundation = "C:\\Program Files\\Blender Foundation";

test("Windows: newest Blender by number, and After Effects with its renderer", () => {
  const adobe = "C:\\Program Files\\Adobe\\Adobe After Effects 2025\\Support Files";
  const tools = on("win32", [`${foundation}\\Blender 5.9\\blender.exe`, `${foundation}\\Blender 5.10\\blender.exe`, `${foundation}\\Blender 5.10\\5.10\\scripts\\x.py`,
    `${adobe}\\AfterFX.exe`, `${adobe}\\aerender.exe`, "C:\\Program Files\\Adobe\\Adobe After Effects (Beta)\\Support Files\\AfterFX.exe", "C:\\Program Files\\Adobe\\Adobe After Effects (Beta)\\Support Files\\aerender.exe"]);
  assert.deepEqual(tools.blender, { path: `${foundation}\\Blender 5.10\\blender.exe`, version: "5.10" });
  assert.deepEqual(tools.afterEffects, { path: `${adobe}\\AfterFX.exe`, aerender: `${adobe}\\aerender.exe`, version: "2025" });
});
test("a folder left behind by a removed program is not an installed program", () => {
  const tools = on("win32", ["C:\\Program Files\\Blackmagic Design\\DaVinci Resolve\\audio\\x.wav", `${foundation}\\Blender 5.3\\readme.txt`, "C:\\Program Files\\Adobe\\Adobe After Effects 2024\\Support Files\\AfterFX.exe"]);
  assert.deepEqual(tools, {}); assert.equal(productionLine(tools), null);
  assert.deepEqual(on("win32", ["C:\\Program Files\\Blackmagic Design\\DaVinci Resolve\\Resolve.exe"]).resolve, { path: "C:\\Program Files\\Blackmagic Design\\DaVinci Resolve\\Resolve.exe", edition: "unknown" });
});
test("Windows: bpy beside a real Python; the Microsoft Store shortcut is ignored", () => {
  const store = "C:\\Users\\me\\AppData\\Local\\Microsoft\\WindowsApps", local = "C:\\Users\\me\\AppData\\Local";
  const python = `${local}\\Programs\\Python\\Python313`;
  const files = [`${store}\\python.exe`, `${store}\\Lib\\site-packages\\bpy\\__init__.py`, `${store}\\Lib\\site-packages\\bpy-1.0.dist-info\\METADATA`];
  assert.deepEqual(on("win32", files, { env: { PATH: store, LOCALAPPDATA: local } }), {});
  const bpy = [`${python}\\python.exe`, `${python}\\Lib\\site-packages\\bpy\\__init__.pyd`, `${python}\\Lib\\site-packages\\bpy-5.3.1.dist-info\\METADATA`];
  assert.deepEqual(on("win32", [...files, ...bpy], { env: { PATH: store, LOCALAPPDATA: local } }).bpy, { python: `${python}\\python.exe`, version: "5.3.1" });
  const venv = "C:\\work\\site\\.venv";
  assert.equal(on("win32", [`${venv}\\Scripts\\python.exe`, `${venv}\\Lib\\site-packages\\bpy\\x`, `${venv}\\Lib\\site-packages\\bpy-5.3.1.dist-info\\x`]).bpy.python, `${venv}\\Scripts\\python.exe`);
});
test("macOS: application bundles, with the version from Info.plist when it is text", () => {
  const plist = "<key>CFBundleShortVersionString</key>\n<string>5.3.1</string>", ae = "/Applications/Adobe After Effects 2025";
  const tools = on("darwin", ["/Applications/Blender.app/Contents/MacOS/Blender", ["/Applications/Blender.app/Contents/Info.plist", plist], `${ae}/Adobe After Effects 2025.app/Contents/x`, `${ae}/aerender`, "/Applications/DaVinci Resolve/DaVinci Resolve.app/Contents/x"]);
  assert.deepEqual(tools.blender, { path: "/Applications/Blender.app/Contents/MacOS/Blender", version: "5.3.1" });
  assert.equal(tools.afterEffects.version, "2025"); assert.equal(tools.resolve.edition, "unknown");
  assert.equal(on("darwin", ["/home/me/Applications/Blender.app/Contents/MacOS/Blender", ["/home/me/Applications/Blender.app/Contents/Info.plist", "bplist00"]]).blender.version, null);
});
test("Linux: PATH, the version folder beside the real program, Snap, and bpy in the matching Python", () => {
  const linked = on("linux", ["/usr/local/bin/blender", "/opt/blender-5.3.0-linux-x64/blender", "/opt/blender-5.3.0-linux-x64/5.3/scripts/x.py"], { env: { PATH: "/usr/local/bin" }, links: { "/usr/local/bin/blender": "/opt/blender-5.3.0-linux-x64/blender" } });
  assert.deepEqual(linked.blender, { path: "/usr/local/bin/blender", version: "5.3" });
  assert.deepEqual(on("linux", ["/snap/bin/blender"]).blender, { path: "/snap/bin/blender", version: null });
  const lib = "/usr/local/lib/python3.13/site-packages";
  const bpy = on("linux", ["/usr/local/bin/python3", "/usr/local/bin/python3.13", "/usr/local/lib/python3.12/site-packages/x", `${lib}/bpy/__init__.so`, `${lib}/bpy-5.3.1.dist-info/METADATA`], { env: { PATH: "/usr/local/bin" } });
  assert.deepEqual(bpy, { bpy: { python: "/usr/local/bin/python3.13", version: "5.3.1" } });
  assert.match(productionLine(bpy), /^production: Blender 5\.3\.1 as the Python package bpy \(3D scenes, renders without a window: \/usr\/local\/bin\/python3\.13\)$/);
});
test("PROVENIA_BLENDER is used alone, with spaces and Arabic letters, and a wrong value is reported", () => {
  const mine = "D:\\برامج التصميم\\Blender 5.3\\blender.exe", other = `${foundation}\\Blender 5.10\\blender.exe`;
  assert.deepEqual(on("win32", [mine, other], { env: { PROVENIA_BLENDER: mine } }).blender, { path: mine, version: "5.3" });
  const wrong = on("win32", [other], { env: { PROVENIA_BLENDER: "D:\\none\\blender.exe" } });
  assert.equal(wrong.blender, undefined); assert.match(productionLine(wrong), /note: PROVENIA_BLENDER/);
  assert.match(on("linux", ["/x/bin/python3"], { env: { PROVENIA_BLENDER: "/x/bin/python3" } }).problem, /without the bpy/);
});
test("packages come from node_modules here or above; FFmpeg needs ffprobe; an empty environment is fine", () => {
  const tools = on("linux", [["/work/node_modules/hyperframes/package.json", '{"version":"0.10.69"}'], ["/work/site/node_modules/remotion/package.json", '{"version":"4.0.551"}'], "/usr/bin/ffmpeg"], { env: { PATH: "/usr/bin" } });
  assert.deepEqual(tools, { hyperframes: { version: "0.10.69" }, remotion: { version: "4.0.551" } });
  assert.ok(on("linux", ["/usr/bin/ffmpeg", "/usr/bin/ffprobe"], { env: { PATH: "/usr/bin" } }).ffmpeg);
  for (const os of ["win32", "darwin", "linux"]) assert.deepEqual(detectProductionTools({ os, root: os === "win32" ? "C:\\a" : "/a", home: "/h", env: {}, files: disk([], os === "win32" ? win32 : posix) }), {});
});
test("the detector cannot start a program, and this computer's own result fits the schema", () => {
  assert.doesNotMatch(readFileSync(new URL("../skills/provenia/scripts/lib/production-tools.mjs", import.meta.url), "utf8"), /child_process|spawn|fetch\(/);
  const root = mkdtempSync(join(tmpdir(), "provenia-production-")), bare = { backend: () => ({ backend: "none" }), mobile: () => ({ adb: null, devices: [] }) };
  mkdirSync(join(root, "node_modules/hyperframes"), { recursive: true }); writeFileSync(join(root, "node_modules/hyperframes/package.json"), '{"version":"0.10.69"}');
  const env = collectDoctor(root, bare);
  assert.equal(env.productionTools.hyperframes.version, "0.10.69"); assert.deepEqual(validate(env, loadSchema("doctor")), []);
  assert.equal("productionTools" in collectDoctor(root, { ...bare, production: () => ({}) }), false);
});
