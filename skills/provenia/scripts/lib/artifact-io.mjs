// Shared by the commands that audit a delivered file (mark, email, print, video, tokens).
import { existsSync } from "node:fs";
import { relative, resolve } from "node:path";
import { UsageError } from "./args.mjs";
import { writeEnvelope } from "./envelope.mjs";
import { sha256File, stableStringify } from "./hash.mjs";
import { loadSchema, validate } from "./schema.mjs";

// Paths are stored relative to the project root with forward slashes, so the gate finds them on any machine.
export const projectPath = (root, file) => relative(resolve(root), resolve(file)).split("\\").join("/") || ".";

export function inputFile(root, given) {
  const file = resolve(given);
  if (!existsSync(file)) throw new UsageError(`cannot read ${given}`);
  const path = projectPath(root, file);
  return { file, path, input: { path, sha256: sha256File(file) } };
}

// Validate, save and print one line per check that needs attention.
export function finish(env, path, flags) {
  const errors = validate(env, loadSchema("envelope"));
  if (errors.length) throw new Error(`invalid ${env.tool} envelope: ${errors.join("; ")}`);
  writeEnvelope(env, { out: path, file: "" });
  if (flags.json) { process.stdout.write(stableStringify(env) + "\n"); return; }
  if (flags.quiet) return;
  for (const c of env.checks) if (["FAIL", "SKIPPED"].includes(c.status)) process.stdout.write(`${c.status.padEnd(7)} ${c.id}${c.certainty === "lead" ? " (lead)" : ""}: ${c.message ?? c.reason ?? "see the evidence"}\n`);
  const n = (s) => env.checks.filter((c) => c.status === s).length;
  process.stdout.write(`${env.tool.slice(9)}: ${n("PASS")} passed, ${n("FAIL")} failed, ${n("SKIPPED")} skipped; ${path}\n`);
}
