// provenia tokens check <file.tokens.json> [--css <generated.css>] [--root <dir>]
// provenia tokens css   <file.tokens.json> --write <generated.css>
// One token file drives the UI, the artboards and the emails. `check` also fails when the generated
// CSS was edited by hand or is out of date.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { parseArgs, UsageError } from "../lib/args.mjs";
import { createEnvelope, addCheck, addMeasurement, writeEnvelope, exitCodeFor } from "../lib/envelope.mjs";
import { finish, inputFile } from "../lib/artifact-io.mjs";
import { colorDelta } from "../lib/gate.mjs";
import { readTokens, toCss, srgbHex, tokenLedgerId } from "../lib/tokens.mjs";

export async function main(argv) {
  const { flags, positionals } = parseArgs(argv, { root: { type: "string", default: "." }, css: { type: "string" }, write: { type: "string" } });
  const [action, given, ...rest] = positionals;
  if (!["check", "css"].includes(action) || !given || rest.length) throw new UsageError("use tokens check <file> [--css <file>] or tokens css <file> --write <file>");
  if (action === "css" ? !flags.write || flags.css : flags.write) throw new UsageError(action === "css" ? "tokens css needs --write <file>" : "tokens check compares with --css; it never writes");
  const root = resolve(flags.root), { file, path, input } = inputFile(root, given);
  let doc, parseError;
  try { doc = JSON.parse(readFileSync(file, "utf8")); } catch (e) { parseError = e.message; }
  const { tokens, errors } = parseError ? { tokens: [], errors: [{ check: "tokens-structure", path: "(root)", message: `not valid JSON: ${parseError}` }] } : readTokens(doc);
  for (const t of tokens) if (t.type === "color" && t.value.hex) {
    const shown = srgbHex(t.value);
    if (shown && colorDelta(shown, t.value.hex) > 2) errors.push({ check: "tokens-values", path: t.path.join("."), message: `hex ${t.value.hex} is not the colour the components describe (${shown})` });
  }
  if (action === "css") {
    if (errors.length) { for (const e of errors) process.stderr.write(`${path} ${e.path}: ${e.message}\n`); return 1; }
    const target = resolve(flags.write);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, toCss(tokens, path));
    if (!flags.quiet) process.stdout.write(`wrote ${flags.write} (${tokens.length} tokens)\n`);
    return 0;
  }
  const inputs = [input];
  let drift = null;
  if (flags.css) {
    const target = resolve(flags.css);
    if (existsSync(target)) { const generated = inputFile(root, flags.css); inputs.push(generated.input); }
    const now = existsSync(target) ? readFileSync(target, "utf8").replaceAll("\r\n", "\n") : null, want = toCss(tokens, path);
    if (now !== want) {
      const a = (now ?? "").split("\n"), b = want.split("\n");
      drift = now === null ? ["the file does not exist"] : [...b.filter((l) => !a.includes(l)).map((l) => `expected ${l.trim()}`), ...a.filter((l) => !b.includes(l)).map((l) => `found ${l.trim()}`)];
      if (!drift.length) drift = ["the lines are in a different order"];
    }
  }
  const env = createEnvelope({ tool: "tokens", target: path, argv, inputs, limits: ["Checked against the DTCG 2025.10 Format and Color modules, which are Community Group reports, not W3C Standards.", "$extends and references to other files are not supported."] });
  for (const id of ["tokens-structure", "tokens-values", "tokens-aliases"]) {
    const offenders = errors.filter((e) => e.check === id).map(({ path: at, message }) => ({ token: at, message }));
    addCheck(env, { id, status: offenders.length ? "FAIL" : "PASS", blocking: true, evidence: { file: path, offenders }, ...(offenders.length ? { message: offenders.slice(0, 5).map((o) => `${path} ${o.token}: ${o.message}`).join("; ") } : {}) });
  }
  if (flags.css) addCheck(env, { id: "tokens-drift", status: drift ? "FAIL" : "PASS", blocking: true, evidence: { file: flags.css, differences: (drift ?? []).slice(0, 20) }, ...(drift ? { message: `${flags.css} differs from the token file; run tokens css ${given} --write ${flags.css}` } : {}) });
  for (const t of tokens.filter((x) => x.type === "color")) { const hex = srgbHex(t.value); if (hex) addMeasurement(env, { kind: "token-color", value: hex, unit: "hex", class: "MEASURED", source: { token: t.path.join("."), ledgerId: tokenLedgerId(t.path) }, method: "sRGB value of the resolved token" }); }
  env.inventory = { tokens: tokens.map((t) => ({ name: t.path.join("."), ledgerId: tokenLedgerId(t.path) })) };
  finish(env, writeEnvelope(env, { out: flags.out, root, file: "tokens.json" }), flags);
  return exitCodeFor(env);
}
