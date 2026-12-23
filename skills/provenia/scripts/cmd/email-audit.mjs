// provenia email-audit <file.html> [--root <dir>] [--backend …]
// Lints one HTML email for client-hostile markup, then renders it at 600 and 360 px, with images
// blocked and with a dark colour scheme. A browser is not a mail client: the gate also needs a test
// send that the user recorded (rule G23).
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs, UsageError } from "../lib/args.mjs";
import { finish, inputFile } from "../lib/artifact-io.mjs";
import { resolveBackend } from "../lib/browser.mjs";
import { evaluate } from "../lib/cdp.mjs";
import { createEnvelope, addCheck, skipAll, writeEnvelope, exitCodeFor, EXIT } from "../lib/envelope.mjs";
import { layoutProbe } from "../lib/render/probes.mjs";
import { serveLocal } from "../lib/render/server.mjs";
import { openStill } from "../lib/render/still.mjs";

export const CLIP_BYTES = 102 * 1024;
export const EMAIL_RENDER_CHECKS = Object.freeze(["email-images-blocked", "email-overflow-x", "email-contrast", "email-contrast-dark"]);

// Start tags with their attributes. Outlook's conditional comments hold real markup, so only ordinary
// comments are dropped.
export function tags(html) {
  const text = html.replace(/<!--(?!\[if)(?!<!\[endif)[\s\S]*?-->/gi, "").replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, (m, n) => `${m.slice(0, m.indexOf(">") + 1)}</${n}>`);
  return [...text.matchAll(/<([a-z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/gi)].map((m) => ({
    name: m[1].toLowerCase(),
    attrs: Object.fromEntries([...m[2].matchAll(/([^\s=/"'<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)].map((a) => [a[1].toLowerCase(), a[2] ?? a[3] ?? a[4] ?? ""])),
  }));
}

export function staticEmailChecks(html, bytes = Buffer.byteLength(html)) {
  const list = tags(html), checks = [];
  const add = (id, offenders, message, { lead = false, evidence = {} } = {}) => checks.push({ id, status: offenders.length ? "FAIL" : "PASS", blocking: !lead, certainty: lead ? "lead" : "certain", evidence: { ...evidence, offenders: offenders.slice(0, 20) }, ...(offenders.length ? { message } : {}) });
  const show = (t, extra = "") => `<${t.name}${t.attrs.id ? ` id="${t.attrs.id}"` : ""}>${extra && ` ${extra}`}`;
  add("email-size", bytes > CLIP_BYTES ? [`${bytes} bytes`] : [], "Gmail cuts the message at about 102 KB and hides the rest, often including the unsubscribe link", { evidence: { bytes, limit: CLIP_BYTES } });
  add("email-active-content", list.filter((t) => ["script", "iframe", "object", "embed", "form", "video", "audio"].includes(t.name) || (t.name === "link" && /stylesheet/i.test(t.attrs.rel ?? "") && !/fonts\./i.test(t.attrs.href ?? "")) || Object.keys(t.attrs).some((a) => /^on/.test(a))).map((t) => show(t)), "mail clients remove scripts, forms, embeds and external style sheets");
  const css = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)].map((m) => m[1]).join("\n"), inline = list.map((t) => [t, t.attrs.style ?? ""]);
  const fragile = /(?:^|[;{\s])(display\s*:\s*(?:inline-)?(?:flex|grid)|position\s*:\s*(?:absolute|fixed|sticky)|float\s*:\s*(?:left|right))/i;
  add("email-layout", [...inline.filter(([, s]) => fragile.test(s)).map(([t, s]) => show(t, fragile.exec(s)[1])), ...(fragile.test(css) ? [`<style> ${fragile.exec(css)[1]}`] : []), ...(list.some((t) => t.name === "table") ? [] : ["no table structure"])], "classic Outlook lays out with Word's engine: use nested tables, not flex, grid, float or positioning");
  add("email-tables-role", list.filter((t) => t.name === "table" && !["presentation", "none", "table"].includes(t.attrs.role)).map((t) => show(t)), "add role=\"presentation\" to layout tables so screen readers do not announce them", { lead: true });
  const images = list.filter((t) => t.name === "img");
  add("email-alt", images.filter((t) => !("alt" in t.attrs)).map((t) => show(t, t.attrs.src)), "every image needs alt text (alt=\"\" when it is decoration)");
  add("email-image-size", images.filter((t) => !/^\d+$/.test(t.attrs.width ?? "")).map((t) => show(t, t.attrs.src)), "Outlook ignores CSS sizes on images: set the width attribute in pixels");
  add("email-image-source", images.filter((t) => !/^(https:|cid:|\{\{|\{%|%%|\*\|)/i.test(t.attrs.src ?? "")).map((t) => show(t, t.attrs.src ?? "no src")), "before sending, host images on https; local paths and data: URIs do not arrive", { lead: true });
  const links = list.filter((t) => t.name === "a" && "href" in t.attrs), broken = links.filter((t) => !/^(https:\/\/[^\s/]+\.|mailto:\S+@|tel:\+?\d|\{\{|\{%|%%|\*\|)/i.test(t.attrs.href.trim()));
  add("email-links", [...broken.map((t) => show(t, t.attrs.href || "(empty)")), ...(links.length ? [] : ["the email has no link"])], "links must be complete https, mailto or tel addresses; # and local paths go nowhere in a mail client");
  add("email-language", /<html\b[^>]*\blang\s*=/i.test(html) ? [] : ["<html> has no lang"], "set lang so screen readers pronounce French, English or any other language correctly", { lead: true });
  return checks;
}

export async function main(argv) {
  const { flags, positionals } = parseArgs(argv, { root: { type: "string", default: "." }, backend: { type: "string", default: "auto" } });
  if (positionals.length !== 1) throw new UsageError("email-audit needs one HTML file");
  const root = resolve(flags.root), { file, path, input } = inputFile(root, positionals[0]);
  const html = readFileSync(file, "utf8"), resolution = resolveBackend(flags.backend);
  const env = createEnvelope({ tool: "email-audit", target: path, surface: "email", argv, backend: resolution.backend, inputs: [input],
    limits: ["A browser simulation, not a mail client. Outlook, Gmail and Apple Mail were not opened.", "The size limit is widely reported by email platforms; Gmail documents no exact number."] });
  for (const c of staticEmailChecks(html, readFileSync(file).length)) addCheck(env, c);
  const out = writeEnvelope(env, { out: flags.out, root, file: "email.json" });
  if (resolution.backend === "none") { skipAll(env, EMAIL_RENDER_CHECKS, "no-browser"); finish(env, out, flags); return exitCodeFor(env) || EXIT.NO_CAPABILITY; }
  const server = await serveLocal(file);
  let still;
  try {
    still = await openStill(resolution, { allow: [new URL(server.url).origin] });
    const shoot = async (name, width) => {
      const height = Math.min(8000, await evaluate(still.session, () => document.documentElement.scrollHeight));
      await still.size(width, Math.max(1, height));
      writeFileSync(join(dirname(out), `${name}.png`), await still.shot({ width, height: Math.max(1, height) }));
    };
    const overflow = [];
    const contrast = (data) => { const found = data.checks.filter((c) => c.id === "render-contrast-text"); return { bad: found.filter((c) => c.status === "FAIL").flatMap((c) => c.evidence.offenders), unread: found.filter((c) => c.status === "SKIPPED").length, read: found.filter((c) => ["PASS", "FAIL"].includes(c.status)).length }; };
    const report = (id, r) => addCheck(env, { id, status: r.bad.length ? "FAIL" : r.read ? "PASS" : "NOT_APPLICABLE", blocking: id === "email-contrast", ...(id === "email-contrast" ? {} : { certainty: "lead" }), ...(r.read ? {} : { reason: "no-text-on-a-plain-background" }), evidence: { offenders: r.bad, textOverImagesNotMeasured: r.unread }, ...(r.bad.length ? { message: `${r.bad.length} text element(s) below the WCAG ratio` } : {}) });
    for (const [width, name] of [[600, "email-600"], [360, "email-360"]]) {
      await still.features({ "prefers-color-scheme": "light" });
      await still.size(width, 800); await still.open(server.url);
      const seen = await evaluate(still.session, () => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
      if (seen.scroll > seen.client + 1) overflow.push({ width, scrollWidth: seen.scroll });
      if (width === 600) report("email-contrast", contrast(await evaluate(still.session, layoutProbe, {})));
      await shoot(name, width);
    }
    addCheck(env, { id: "email-overflow-x", status: overflow.length ? "FAIL" : "PASS", blocking: true, evidence: { offenders: overflow }, ...(overflow.length ? { message: "the email scrolls sideways; let the 600 px table shrink (width=\"100%\", max-width 600px)" } : {}) });
    await still.features({ "prefers-color-scheme": "dark" }); await still.size(600, 800); await still.open(server.url);
    report("email-contrast-dark", contrast(await evaluate(still.session, layoutProbe, {}))); await shoot("email-dark", 600);
    // Images blocked: what is left must still say something and lead somewhere.
    await still.features({ "prefers-color-scheme": "light" });
    still.block((url) => /\.(png|jpe?g|gif|webp|svg|avif)([?#]|$)/i.test(url)); await still.size(600, 800); await still.open(server.url);
    const left = await evaluate(still.session, () => {
      const visible = (el) => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && Number(s.opacity) > 0; };
      const text = document.body.innerText.replace(/\s+/g, " ").trim();
      return { words: text.split(" ").filter(Boolean).length, links: Array.from(document.querySelectorAll("a[href]")).filter((a) => visible(a) && (a.innerText.trim() || Array.from(a.querySelectorAll("img")).some((i) => i.alt.trim()))).length };
    });
    await shoot("email-images-blocked", 600);
    const works = left.words >= 5 && left.links >= 1;
    addCheck(env, { id: "email-images-blocked", status: works ? "PASS" : "FAIL", blocking: true, evidence: left, ...(works ? {} : { message: "with images blocked the message or its link disappears; put the core message and the button in live text" }) });
  } finally { await still?.close(); await server.close(); }
  finish(env, out, flags);
  return exitCodeFor(env);
}
