#!/usr/bin/env node
// Builds the Claude plugin folder that the `plugin` branch holds: the skill, its manifest, a short
// README and the license. Anthropic's directory follows that branch, because it refuses a repository
// whose .gitattributes uses export-ignore, and main needs that line to keep the install download small.
// Usage: node tools/build_plugin.mjs <empty or new folder>
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { version } from "./build_portable.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

export function buildPlugin(out) {
  if (existsSync(out) && readdirSync(out).some((name) => name !== ".git")) throw new Error(`${out} is not empty`);
  mkdirSync(join(out, ".claude-plugin"), { recursive: true });
  mkdirSync(join(out, "docs"));
  const { name, displayName, ...rest } = JSON.parse(readFileSync(join(root, "plugin/plugin.json"), "utf8"));
  const manifest = { name, displayName, version: version(), ...rest };
  writeFileSync(join(out, ".claude-plugin/plugin.json"), JSON.stringify(manifest, null, 2) + "\n");
  cpSync(join(root, "plugin/README.md"), join(out, "README.md"));
  cpSync(join(root, "plugin/icon.png"), join(out, ".claude-plugin/icon.png")); // drawn from icon.svg
  cpSync(join(root, "LICENSE"), join(out, "LICENSE"));
  cpSync(join(root, "docs/WEB_RENDER.md"), join(out, "docs/WEB_RENDER.md")); // references/scripts.md links to it
  cpSync(join(root, "skills/provenia"), join(out, "skills/provenia"), { recursive: true });
  return manifest;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = process.argv[2];
  if (!out) { console.error("usage: node tools/build_plugin.mjs <empty or new folder>"); process.exit(2); }
  const { name, version: v } = buildPlugin(resolve(out));
  console.log(`built ${name} ${v} in ${out}`);
}
