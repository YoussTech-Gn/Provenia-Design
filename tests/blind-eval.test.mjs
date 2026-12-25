import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkSpec, count, drawOrder, sealOf } from "../tools/blind_eval.mjs";
import { hasFfmpeg } from "../skills/provenia/scripts/lib/media.mjs";
const cli = fileURLToPath(new URL("../tools/blind_eval.mjs", import.meta.url));

test("the order is balanced, varies between draws, and names never repeat", () => {
  const ids = ["a", "b", "c", "d", "e", "f", "g", "h"], seen = new Set();
  for (let i = 0; i < 200; i++) {
    const key = drawOrder(ids); seen.add(key.map((k) => k.first).join());
    assert.equal(key.filter((k) => k.first === "old").length, 4); assert.equal(new Set(key.flatMap((k) => k.files)).size, 16);
  }
  assert.ok(seen.size > 20);
  const odd = new Set(Array.from({ length: 100 }, () => drawOrder(["a", "b", "c"]).filter((k) => k.first === "old").length));
  assert.deepEqual([...odd].sort(), [1, 2]);
});
test("the seal is the SHA-256 of salt, line feed and key", () => {
  const sealed = { salt: "ab", key: [{ id: "a", first: "old", files: ["1", "2"] }] };
  assert.equal(sealOf(sealed), createHash("sha256").update('ab\n[{"id":"a","first":"old","files":["1","2"]}]').digest("hex"));
  assert.notEqual(sealOf(sealed), sealOf({ ...sealed, key: [{ ...sealed.key[0], first: "new" }] }));
});
test("answers are counted by version, not by place", () => {
  const key = [{ id: "a", first: "old" }, { id: "b", first: "new" }, { id: "c", first: "new" }];
  const result = count(key, "رمز: 1B01 2A10 3=11");
  assert.deepEqual(result.chosen, { new: 2, old: 0, none: 1 }); assert.deepEqual(result.publish, { new: 3, old: 1 });
  assert.throws(() => count(key, "1A11 3B11"), /no answer for 2/);
});
test("a wrong list of works is refused", () => {
  const pair = { id: "a", old: "a.mp4", new: "b.mp4" };
  assert.deepEqual(checkSpec({ lang: "ar", pairs: [pair] }, () => true), []);
  assert.match(checkSpec({ lang: "ar", pairs: [pair, { ...pair, new: "b.png" }] }, () => true).join(), /same id.*one side is a video/);
  assert.match(checkSpec({ lang: "fr", pairs: [{ id: "a", old: "a.txt", new: "b.mp4" }] }, () => false).join(), /lang.*not a video.*not found/);
});
test("seal and open, end to end; the page does not name a version", { skip: !hasFfmpeg() && "no FFmpeg" }, () => {
  const dir = mkdtempSync(join(tmpdir(), "provenia-blind-")), run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: "utf8", cwd: dir });
  for (const [name, color] of [["v52", "red"], ["v53", "blue"]]) spawnSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", `color=${color}:s=64x64`, "-frames:v", "1", "-metadata", `title=${name}`, join(dir, `${name}.png`)]);
  writeFileSync(join(dir, "spec.json"), JSON.stringify({ title: "Which?", lang: "en", pairs: [{ id: "soap</script>", title: "Soap </script>", old: "v52.png", new: "v53.png" }] }));
  assert.match(run("seal", "spec.json", "--out", "page", "--key", "page/key.json").stderr, /must not lie in the page folder/);
  const sealed = run("seal", "spec.json", "--out", "page", "--key", "key.json"); assert.equal(sealed.status, 0, sealed.stderr);
  const seal = sealed.stdout.trim().split(" ")[1], page = readFileSync(join(dir, "page/index.html"), "utf8");
  assert.equal(readdirSync(join(dir, "page")).length, 3);
  assert.doesNotMatch(page, /v52|v53|"old"|"new"|\{\{/); assert.ok(!page.includes(seal)); assert.equal(page.match(/<\/script>/g).length, 2);
  for (const f of readdirSync(join(dir, "page"))) assert.doesNotMatch(readFileSync(join(dir, "page", f), "latin1"), /v52|v53/);
  assert.match(run("seal", "spec.json", "--out", "page", "--key", "key.json").stderr, /sealed once/);
  assert.equal(JSON.parse(run("open", "key.json", "--seal", seal, "--answers", "1A10").stdout).seal, "matches");
  assert.match(run("open", "key.json", "--seal", "0".repeat(64), "--answers", "1A10").stderr, /does not match/);
});
