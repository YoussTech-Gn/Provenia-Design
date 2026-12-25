import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildPlugin } from "../tools/build_plugin.mjs";
import { version } from "../tools/build_portable.mjs";

test("the plugin folder holds the skill and none of what the directory refuses", (t) => {
  const out = mkdtempSync(join(tmpdir(), "provenia-plugin-"));
  t.after(() => rmSync(out, { recursive: true, force: true }));
  buildPlugin(out);
  assert.equal(JSON.parse(readFileSync(join(out, ".claude-plugin/plugin.json"), "utf8")).version, version());
  for (const f of [".claude-plugin/icon.png", "README.md", "LICENSE", "docs/WEB_RENDER.md", "skills/provenia/SKILL.md"]) assert.ok(existsSync(join(out, f)), f);
  assert.ok(!existsSync(join(out, ".gitattributes")));
  assert.throws(() => buildPlugin(out), /not empty/);
});
