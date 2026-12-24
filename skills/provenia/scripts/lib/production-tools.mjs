// Which programs on this computer can build or finish pictures, film and 3D. Reads file names and
// version files only: no program is started, nothing is installed and no network is used.
import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { posix, win32 } from "node:path";

const attempt = (read, otherwise) => { try { return read(); } catch { return otherwise; } };
const disk = {
  exists: existsSync,
  list: (dir) => attempt(() => readdirSync(dir), []),
  read: (file) => attempt(() => readFileSync(file, "utf8"), ""),
  real: (file) => attempt(() => realpathSync(file), file),
};
// "5.10" comes after "5.9"; a name without a number, such as a beta, comes last.
const newestFirst = (a, b) => (/\d/.test(b) - /\d/.test(a)) || b.localeCompare(a, "en", { numeric: true });

export function detectProductionTools({ root = process.cwd(), env = process.env, os = process.platform, home = homedir(), files = disk } = {}) {
  const windows = os === "win32", mac = os === "darwin", path = windows ? win32 : posix, { join, dirname } = path;
  const { exists, list, read, real } = files;
  const programFiles = [...new Set([env.ProgramFiles ?? env.PROGRAMFILES, env["ProgramFiles(x86)"] ?? env["PROGRAMFILES(X86)"]].filter(Boolean))];
  const applications = ["/Applications", join(home, "Applications")];
  const search = (env.PATH ?? env.Path ?? "").split(path.delimiter).map((dir) => dir.replace(/^"|"$/g, "")).filter(Boolean);
  const onPath = (name) => search.map((dir) => join(dir, windows ? `${name}.exe` : name)).find(exists) ?? null;
  const matching = (dirs, pattern) => dirs.flatMap((dir) => list(dir).filter((name) => pattern.test(name)).sort(newestFirst).map((name) => join(dir, name)));
  const bundleVersion = (app) => /<key>CFBundleShortVersionString<\/key>\s*<string>([^<]+)/.exec(read(join(app, "Contents/Info.plist")))?.[1] ?? null;

  // Blender keeps its own files in a folder named after its version, beside the program.
  function blender(program) {
    if (mac && program.includes(".app/")) return { path: program, version: bundleVersion(program.slice(0, program.indexOf(".app/") + 4)) };
    const beside = list(dirname(real(program))).filter((name) => /^\d+\.\d+$/.test(name)).sort(newestFirst)[0];
    return { path: program, version: beside ?? /blender[ -](\d+(?:\.\d+)+)/i.exec(program)?.[1] ?? null };
  }
  function findBlender() {
    const found = onPath("blender");
    if (found) return blender(found);
    const candidates = windows
      ? [...matching(programFiles.map((dir) => join(dir, "Blender Foundation")), /^Blender/i).map((dir) => join(dir, "blender.exe")), ...programFiles.map((dir) => join(dir, "Steam/steamapps/common/Blender/blender.exe"))]
      : mac ? matching(applications, /^Blender.*\.app$/i).map((app) => join(app, "Contents/MacOS/Blender"))
        : ["/snap/bin/blender", "/var/lib/flatpak/exports/bin/org.blender.Blender", join(home, ".local/share/flatpak/exports/bin/org.blender.Blender"), ...matching(["/opt"], /^blender/i).map((dir) => join(dir, "blender"))];
    const program = candidates.find(exists);
    return program ? blender(program) : null;
  }

  // bpy is Blender as a Python package. It is found by its folder, because starting `python` on
  // Windows can open the Microsoft Store or install a runtime.
  function bpyBeside(python) {
    const bin = dirname(python), prefix = !windows || /[\\/]Scripts$/i.test(bin) ? dirname(bin) : bin;
    const places = windows ? [join(prefix, "Lib/site-packages"), ...(env.APPDATA ? [join(env.APPDATA, "Python", path.basename(prefix), "site-packages")] : [])].map((site) => ({ site, python }))
      : matching([join(prefix, "lib"), ...(prefix === "/usr" ? ["/usr/local/lib"] : []), join(home, ".local/lib")], /^python3(\.\d+)?$/).flatMap((lib) => {
        const own = join(bin, path.basename(lib));
        return ["site-packages", "dist-packages"].map((name) => ({ site: join(lib, name), python: exists(own) ? own : python }));
      });
    for (const place of places) {
      const version = list(place.site).map((name) => /^bpy-(\d[\d.]*).*\.dist-info$/.exec(name)?.[1]).find(Boolean);
      if (version && exists(join(place.site, "bpy"))) return { python: place.python, version };
    }
    return null;
  }
  function findBpy() {
    const own = [env.VIRTUAL_ENV, join(root, ".venv"), join(root, "venv")].filter(Boolean).map((dir) => join(dir, windows ? "Scripts/python.exe" : "bin/python"));
    const local = env.LOCALAPPDATA, installed = windows
      ? matching([...(local ? [join(local, "Programs/Python"), join(local, "Python")] : []), ...programFiles], /^python(core-)?-?3/i).map((dir) => join(dir, "python.exe")) : [];
    for (const python of [...own, onPath("python3"), onPath("python"), ...installed]) {
      if (!python || !exists(python) || /[\\/]WindowsApps[\\/]/i.test(python)) continue;
      const found = bpyBeside(python) ?? (real(python) === python ? null : bpyBeside(real(python)));
      if (found) return found;
    }
    return null;
  }

  function findAfterEffects() {
    const folders = windows ? matching(programFiles.map((dir) => join(dir, "Adobe")), /^Adobe After Effects/i).map((dir) => ({ dir, app: join(dir, "Support Files/AfterFX.exe"), render: join(dir, "Support Files/aerender.exe") }))
      : mac ? matching(["/Applications"], /^Adobe After Effects/i).map((dir) => ({ dir, app: join(dir, `${path.basename(dir)}.app`), render: join(dir, "aerender") })) : [];
    const found = folders.find(({ app, render }) => exists(app) && exists(render));
    return found ? { path: found.app, aerender: found.render, version: /After Effects\s+(.+)$/i.exec(found.dir)?.[1] ?? null } : null;
  }
  function findResolve() {
    const program = (windows ? programFiles.map((dir) => join(dir, "Blackmagic Design/DaVinci Resolve/Resolve.exe"))
      : mac ? ["/Applications/DaVinci Resolve/DaVinci Resolve.app", "/Applications/DaVinci Resolve.app", "/Applications/DaVinci Resolve Studio.app"] : ["/opt/resolve/bin/resolve"]).find(exists);
    return program ? { path: program, edition: "unknown" } : null;
  }
  function findPackage(name) {
    for (let dir = path.resolve(root); ; dir = dirname(dir)) {
      const version = attempt(() => JSON.parse(read(join(dir, "node_modules", name, "package.json"))).version, null);
      if (version) return { version };
      if (dirname(dir) === dir) return null;
    }
  }

  const tools = {}, add = (name, value) => { if (value) tools[name] = value; };
  const named = env.PROVENIA_BLENDER;
  if (!named) { add("blender", findBlender()); add("bpy", findBpy()); }
  else if (!exists(named)) tools.problem = "PROVENIA_BLENDER names a file that does not exist";
  else if (/^python[\d.]*(\.exe)?$/i.test(path.basename(named))) { add("bpy", bpyBeside(named)); if (!tools.bpy) tools.problem = "PROVENIA_BLENDER names a Python without the bpy package"; }
  else add("blender", blender(named));
  add("afterEffects", findAfterEffects());
  add("resolve", findResolve());
  const ffmpeg = onPath("ffmpeg"), manim = onPath("manim");
  if (ffmpeg && onPath("ffprobe")) add("ffmpeg", { path: ffmpeg });
  if (manim) add("manim", { path: manim });
  for (const name of ["hyperframes", "remotion"]) add(name, findPackage(name));
  return tools;
}

// One line for the agent: what each tool is good for, and the path where it is not a plain command.
export function productionLine(tools) {
  const v = (tool) => tool.version ? ` ${tool.version}` : "", parts = [];
  if (tools.blender) parts.push(`Blender${v(tools.blender)} (3D scenes, renders without a window: ${tools.blender.path})`);
  else if (tools.bpy) parts.push(`Blender${v(tools.bpy)} as the Python package bpy (3D scenes, renders without a window: ${tools.bpy.python})`);
  if (tools.hyperframes) parts.push(`HyperFrames${v(tools.hyperframes)} (HTML to video)`);
  if (tools.remotion) parts.push(`Remotion${v(tools.remotion)} (React to video; larger companies need a licence)`);
  if (tools.manim) parts.push("Manim (diagrams and formulas in motion)");
  if (tools.ffmpeg) parts.push("FFmpeg");
  if (tools.afterEffects) parts.push(`After Effects${v(tools.afterEffects)} (opens its window; when an editable project is asked for)`);
  if (tools.resolve) parts.push("DaVinci Resolve (finishing by hand; edition unknown)");
  if (tools.problem) parts.push(`note: ${tools.problem}`);
  return parts.length ? `production: ${parts.join(" · ")}` : null;
}
