// provenia critic prepare --candidate <a.png> --reference <b.png> [--round 1..3] [--root <dir>]
// provenia critic judge   --round <n> --verdicts <file.json>
// A blind comparison for a reviewer with a fresh context. The pair is shown twice with the sides
// swapped; an answer that changes with the side is a tie. Results are leads: they never move the gate.
import { randomInt } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs, UsageError } from "../lib/args.mjs";
import { finish, inputFile } from "../lib/artifact-io.mjs";
import { createEnvelope, addCheck, writeEnvelope } from "../lib/envelope.mjs";
import { stableStringify } from "../lib/hash.mjs";
import { decodePng, encodePng } from "../lib/png.mjs";

export const AXES = Object.freeze({ fit: "Which one does the job in the brief better for its audience?", craft: "Which one is better made: type, spacing, alignment, contrast?", impact: "Which one lands its main point faster and stays in mind?" });
export const MAX_ROUNDS = 3;
const PASSES = ["first", "second"];

// sides: { first: "A"|"B", second: … } is where the candidate was; verdicts: { first: { fit: "A", … }, … }
export function settle(sides, verdicts) {
  return Object.keys(AXES).map((axis) => {
    const won = PASSES.map((p) => { const v = verdicts?.[p]?.[axis]; if (!["A", "B"].includes(v)) throw new UsageError(`verdicts.${p}.${axis} must be "A" or "B"`); return v === sides[p]; });
    return { axis, result: won[0] !== won[1] ? "tie" : won[0] ? "candidate" : "reference" };
  });
}

export async function main(argv) {
  const { flags, positionals } = parseArgs(argv, { root: { type: "string", default: "." }, candidate: { type: "string" }, reference: { type: "string" }, round: { type: "string", default: "1" }, verdicts: { type: "string" } });
  const action = positionals[0], round = Number(flags.round);
  if (positionals.length !== 1 || !["prepare", "judge"].includes(action)) throw new UsageError("use critic prepare or critic judge");
  if (!Number.isInteger(round) || round < 1) throw new UsageError("--round must be 1, 2 or 3");
  if (round > MAX_ROUNDS) throw new UsageError(`the loop stops after ${MAX_ROUNDS} rounds; show the user both versions and the remaining trade-off`);
  const root = resolve(flags.root), dir = join(root, ".provenia/critic"), room = join(dir, `round-${round}`), keyFile = join(dir, `round-${round}.key.json`);
  if (action === "prepare") {
    if (!flags.candidate || !flags.reference) throw new UsageError("critic prepare needs --candidate and --reference (PNG files)");
    if (existsSync(keyFile)) throw new UsageError(`round ${round} already exists; use the next round`);
    const given = { candidate: inputFile(root, flags.candidate), reference: inputFile(root, flags.reference) }, png = {};
    // Decoding and re-encoding drops names, dates and software tags that would tell the critic who made what.
    for (const k of Object.keys(given)) { try { png[k] = encodePng(decodePng(readFileSync(given[k].file))); } catch (e) { throw new UsageError(`--${k}: ${e.message}`); } }
    const candidate = randomInt(2) ? "A" : "B", sides = { first: candidate, second: candidate === "A" ? "B" : "A" };
    for (const p of PASSES) {
      mkdirSync(join(room, p), { recursive: true });
      for (const side of ["A", "B"]) writeFileSync(join(room, p, `${side}.png`), png[side === sides[p] ? "candidate" : "reference"]);
    }
    const blank = Object.fromEntries(Object.keys(AXES).map((a) => [a, "A or B"]));
    writeFileSync(join(room, "ask.md"), `# Blind comparison\n\nGive the reviewer the brief, this page and one folder at a time, in a new context for each. Do not say which picture is ours, and do not open the .key.json file.\n\n${Object.values(AXES).map((q) => `- ${q}`).join("\n")}\n\nAnswer A or B for each question, with one sentence that names what is visible in the picture. No scores and no ties.\n\nSave the answers as:\n\n\`\`\`json\n${JSON.stringify({ first: blank, second: blank }, null, 2)}\n\`\`\`\n`);
    writeFileSync(keyFile, stableStringify({ round, sides, inputs: [given.candidate.input, given.reference.input] }) + "\n");
    if (!flags.quiet) process.stdout.write(`critic: round ${round} is ready in ${room}; start with ask.md\n`);
    return 0;
  }
  if (!flags.verdicts) throw new UsageError("critic judge needs --verdicts <file.json>");
  if (!existsSync(keyFile)) throw new UsageError(`round ${round} was not prepared`);
  const key = JSON.parse(readFileSync(keyFile, "utf8")), answers = inputFile(root, flags.verdicts);
  let verdicts;
  try { verdicts = JSON.parse(readFileSync(answers.file, "utf8")); } catch (e) { throw new UsageError(`--verdicts is not JSON: ${e.message}`); }
  const results = settle(key.sides, verdicts);
  const env = createEnvelope({ tool: "critic", target: key.inputs[0].path, argv, inputs: [...key.inputs, answers.input], scope: `round-${round}`, limits: ["A reviewer's opinion on one pair, not a measurement and not user research."] });
  for (const { axis, result } of results) addCheck(env, { id: `critic-${axis}`, certainty: "lead", evidence: { round, result },
    ...(result === "tie" ? { status: "SKIPPED", reason: "tie-the-answer-changed-with-the-side" } : result === "candidate" ? { status: "PASS" } : { status: "FAIL", message: round < MAX_ROUNDS ? "the reference won in both orders; fix what the reviewer named, then run the next round" : "the reference still wins after three rounds; stop and put the trade-off to the user" }) });
  finish(env, writeEnvelope(env, { out: flags.out, root, file: "critic.json" }), flags);
  return 0;
}
