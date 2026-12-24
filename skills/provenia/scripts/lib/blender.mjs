// Finds Blender, or a Python with the bpy package, and starts the scene runner. Neither is ever installed.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { SKILL_DIR } from "./envelope.mjs";
import { executable } from "./mobile-tools.mjs";

export const RUNNER = join(SKILL_DIR, "blender", "run_scene.py");
export const STARTERS = join(SKILL_DIR, "blender", "starters");

function installed(env, os) {
  if (os === "win32") {
    const found = [];
    for (const base of [env.ProgramFiles, env["ProgramFiles(x86)"]].filter(Boolean)) {
      const dir = join(base, "Blender Foundation");
      if (existsSync(dir)) for (const name of readdirSync(dir)) if (existsSync(join(dir, name, "blender.exe"))) found.push({ name, path: join(dir, name, "blender.exe") });
    }
    return found.sort((a, b) => b.name.localeCompare(a.name, "en", { numeric: true }))[0]?.path ?? null;
  }
  const app = "/Applications/Blender.app/Contents/MacOS/Blender";
  return os === "darwin" && existsSync(app) ? app : null;
}
const hasBpy = (python) => spawnSync(python, ["-c", "import importlib.util,sys;sys.exit(0 if importlib.util.find_spec('bpy') else 1)"], { windowsHide: true, timeout: 15000 }).status === 0;

// PROVENIA_BLENDER may name a Blender program or a Python that has bpy; when set, nothing else is tried.
export function findBlender({ env = process.env, os = process.platform, find = executable, check = hasBpy } = {}) {
  const named = env.PROVENIA_BLENDER;
  if (named) {
    if (!existsSync(named)) return null;
    return /python[\d.]*(\.exe)?$/i.test(named) ? (check(named) ? { kind: "python", path: named } : null) : { kind: "blender", path: named };
  }
  const path = find("blender", env, os) ?? installed(env, os);
  if (path) return { kind: "blender", path };
  for (const name of ["python3", "python"]) { const python = find(name, env, os); if (python && check(python)) return { kind: "python", path: python }; }
  return null;
}

// Runs one job. `onLine` receives each JSON line of the runner; resolves with { ok, error }.
export function runScene(tool, job, onLine) {
  const args = [...(tool.kind === "blender" ? ["--background", "--factory-startup", "--python-exit-code", "1", "--python"] : []), RUNNER, "--", JSON.stringify(job)];
  return new Promise((done) => {
    const child = spawn(tool.path, args, { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let rest = "", log = "";
    const take = (chunk) => {
      const lines = (rest + chunk).split(/\r?\n/); rest = lines.pop();
      for (const line of lines) {
        if (line.startsWith("PROVENIA {")) { try { onLine(JSON.parse(line.slice(9))); continue; } catch { /* Not ours after all. */ } }
        log = (log + line + "\n").slice(-6000);
      }
    };
    child.stdout.setEncoding("utf8").on("data", take); child.stderr.setEncoding("utf8").on("data", take);
    child.on("error", (e) => done({ ok: false, error: e.message }));
    child.on("close", (code) => { if (rest) take("\n"); done({ ok: code === 0, error: code === 0 ? null : lastError(log) }); });
  });
}
// The line that names the Python error, with the place in the scene script when the log has it.
export function lastError(log) {
  const lines = log.trim().split("\n"), at = lines.findLastIndex((l) => /^\w*(Error|Exception|Exit)\b/.test(l.trim()) || /^[\w.]+(Error|Exception):/.test(l.trim()));
  const place = lines.slice(0, Math.max(at, 0)).findLast((l) => /^\s*File "/.test(l) && !/run_scene\.py|runpy/.test(l));
  return [at < 0 ? lines.at(-1) : lines[at].trim(), place?.trim()].filter(Boolean).join(" · ") || "Blender stopped without a message";
}
