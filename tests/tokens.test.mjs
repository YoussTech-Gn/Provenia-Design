// DTCG 2025.10 validation, reference resolution, CSS generation and drift.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readTokens, toCss, cssName, srgbHex, tokenLedgerId } from "../skills/provenia/scripts/lib/tokens.mjs";
import { ledgerId } from "../skills/provenia/scripts/lib/lint/engine.mjs";

const cli = fileURLToPath(new URL("../skills/provenia/scripts/provenia.mjs", import.meta.url));
const srgb = (...components) => ({ colorSpace: "srgb", components });
const brand = () => ({
  primitive: { color: { $type: "color", ink: { $value: { ...srgb(0.0667, 0.0667, 0.0667), hex: "#111111" } }, clay: { $value: { colorSpace: "oklch", components: [0.62, 0.17, 38] } } } },
  semantic: { text: { $value: "{primitive.color.ink}" }, accent: { $type: "color", $value: "{primitive.color.clay}" } },
  space: { $type: "dimension", md: { $value: { value: 16, unit: "px" } } },
  type: { title: { $type: "typography", $value: { fontFamily: ["Instrument Sans", "sans-serif"], fontSize: { value: 2, unit: "rem" }, fontWeight: "semi-bold", letterSpacing: { value: 0, unit: "px" }, lineHeight: 1.1 } } },
  depth: { card: { $type: "shadow", $value: { color: "{primitive.color.ink}", offsetX: { $ref: "#/space/md/$value" }, offsetY: { value: 2, unit: "px" }, blur: { value: 8, unit: "px" }, spread: { value: 0, unit: "px" } } } },
});
const errorsOf = (doc) => readTokens(doc).errors;

test("a valid file resolves aliases, nested references and inherited types", () => {
  const { tokens, errors } = readTokens(brand());
  assert.deepEqual(errors, []);
  const css = toCss(tokens, "brand.tokens.json");
  assert.match(css, /--primitive-color-ink: #111111;/);
  assert.match(css, /--semantic-text: var\(--primitive-color-ink\);/);
  assert.match(css, /--primitive-color-clay: oklch\(0\.62 0\.17 38\);/);
  assert.match(css, /--type-title-font-family: "Instrument Sans", sans-serif;/);
  assert.match(css, /--type-title-font-weight: 600;/);
  assert.match(css, /--depth-card: 16px 2px 8px 0px #111111;/);
});

test("a hex string, a cycle and a token with children each fail and name the token", () => {
  const hex = brand(); hex.primitive.color.ink.$value = "#111111";
  assert.ok(errorsOf(hex).some((e) => e.check === "tokens-values" && e.path === "primitive.color.ink" && /hex string/.test(e.message)));
  const cycle = brand(); cycle.semantic.text.$value = "{semantic.accent}"; cycle.semantic.accent.$value = "{semantic.text}";
  assert.ok(errorsOf(cycle).some((e) => e.check === "tokens-aliases" && /circular/.test(e.message)));
  const nested = brand(); nested.space.md.inner = { $value: { value: 1, unit: "px" } };
  assert.ok(errorsOf(nested).some((e) => e.check === "tokens-structure" && e.path === "space.md"));
});

test("missing targets, wrong types, units, ranges and names fail", () => {
  const cases = [
    [(d) => { d.semantic.text.$value = "{primitive.color.nope}"; }, "tokens-aliases"],
    [(d) => { d.semantic.text.$value = "{primitive.color}"; }, "tokens-aliases"],
    [(d) => { d.space.lg = { $value: "{primitive.color.ink}" }; }, "tokens-aliases"],
    [(d) => { d.space.md.$value = "16px"; }, "tokens-values"],
    [(d) => { d.space.md.$value = { value: 1, unit: "em" }; }, "tokens-values"],
    [(d) => { d.primitive.color.ink.$value = srgb(17, 17, 17); }, "tokens-values"],
    [(d) => { d.loose = { $value: 4 }; }, "tokens-values"],
    [(d) => { d["a.b"] = { $type: "number", $value: 1 }; }, "tokens-structure"],
    [(d) => { d.x = { $type: "size", $value: 1 }; }, "tokens-structure"],
    [(d) => { d.depth.card.$value.offsetX = { $ref: "#/space/none/$value" }; }, "tokens-aliases"],
    [(d) => { d.space.Md = { $value: { value: 1, unit: "px" } }; }, "tokens-structure"],
  ];
  for (const [change, check] of cases) { const d = brand(); change(d); assert.ok(errorsOf(d).some((e) => e.check === check), `${change}: ${JSON.stringify(errorsOf(d))}`); }
});

test("names match the ledger ids that lint gives the generated CSS", () => {
  assert.equal(cssName(["Color", "brandInk", "$root"]), "--color-brand-ink");
  assert.equal(tokenLedgerId(["semantic", "text"]), ledgerId("--semantic-text"));
  assert.equal(srgbHex(srgb(1, 0, 0)), "#FF0000");
});

test("CLI: css then check passes; a hand edit is drift; a wrong hex fallback fails", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "prov-tokens-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const run = (...args) => spawnSync(process.execPath, [cli, "tokens", ...args], { cwd: dir, encoding: "utf8" });
  const file = join(dir, "brand.tokens.json");
  writeFileSync(file, JSON.stringify(brand()));
  assert.equal(run("css", "brand.tokens.json", "--write", "tokens.css").status, 0);
  const good = run("check", "brand.tokens.json", "--css", "tokens.css", "--json");
  assert.equal(good.status, 0, good.stdout + good.stderr);
  assert.equal(JSON.parse(good.stdout).run.inputs.length, 2);
  writeFileSync(join(dir, "tokens.css"), readFileSync(join(dir, "tokens.css"), "utf8").replace("#111111", "#222222"));
  const drift = run("check", "brand.tokens.json", "--css", "tokens.css");
  assert.equal(drift.status, 1); assert.match(drift.stdout, /tokens-drift/);
  const wrong = brand(); wrong.primitive.color.ink.$value.hex = "#FF0000";
  writeFileSync(file, JSON.stringify(wrong));
  assert.match(run("check", "brand.tokens.json").stdout, /not the colour the components describe/);
  assert.equal(run("check", "missing.json").status, 2);
});
