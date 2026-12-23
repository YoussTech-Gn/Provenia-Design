// SRT and WebVTT captions: parsing and reading comfort. Numbers for English, French and Arabic come from
// Netflix's published timed-text guides (read 2026-12-23); they are a craft yardstick, not a law.
export const LINE_CHARS = 42, MAX_LINES = 2, MIN_SECONDS = 5 / 6, MAX_SECONDS = 7;
export const READING_SPEED = Object.freeze({ en: 20, fr: 17, ar: 20 }); // characters per second, adult programmes
export const DEFAULT_SPEED = 17;

const seconds = (t) => { const m = /^(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{1,3})$/.exec(t.trim()); return m ? Number(m[1] ?? 0) * 3600 + m[2] * 60 + +m[3] + Number(m[4].padEnd(3, "0")) / 1000 : NaN; };
export const plain = (line) => line.replace(/<[^>]*>|\{\\[^}]*\}/g, "").replace(/&nbsp;/g, "\u00a0").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").trim();
const length = (text) => [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text)].length;

// Accents damaged by saving or reading the file in the wrong encoding: U+FFFD, or UTF-8 read as Windows-1252.
const DAMAGED = /\uFFFD|\u00C3[\u0080-\u00BF\u2018-\u201E\u2020-\u2026\u0160\u0161\u0152\u0153\u017D\u017E\u0178\u0192\u02C6\u02DC\u2030\u2039\u203A\u20AC\u2122]|\u00E2\u20AC|\u00C2[\u00A0\u00AB\u00BB]/u;
// Words that are common in one language and absent from the other.
const COMMON = {
  en: /\b(?:the|and|is|are|you|your|with|for|of|this|that|it|we|our|from|have|to)\b/giu,
  fr: /(?<!\p{L})(?:le|la|les|des|une|est|et|vous|votre|vos|nous|dans|pour|avec|que|qui|pas|sur|du|je|il|elle)(?!\p{L})/giu,
};
// The other language when the words clearly belong to it, else null.
export function likelyOther(text, base) {
  const other = { en: "fr", fr: "en" }[base];
  if (!other) return null;
  const count = (k) => text.match(COMMON[k])?.length ?? 0, theirs = count(other);
  return theirs >= 3 && theirs > 3 * count(base) ? other : null;
}
// Longest stretch without a caption, in seconds: [from, to].
export function longestGap(cues, duration) {
  let at = 0, best = [0, 0];
  for (const c of [...cues, { start: duration, end: duration }]) { if (c.start - at > best[1] - best[0]) best = [at, c.start]; at = Math.max(at, c.end); }
  return best;
}

// -> { cues: [{ n, start, end, lines }], errors: [string] }
export function parseCaptions(source) {
  const text = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n"), cues = [], errors = [];
  for (const block of text.split(/\n[ \t]*\n+/)) {
    const lines = block.split("\n").filter((l) => l.trim());
    if (!lines.length || /^(WEBVTT|NOTE|STYLE|REGION)\b/.test(lines[0]) && !lines.some((l) => l.includes("-->"))) continue;
    const at = lines.findIndex((l) => l.includes("-->"));
    if (at < 0) { errors.push(`no timing line in "${lines[0].slice(0, 40)}"`); continue; }
    const [from, rest = ""] = lines[at].split("-->"), start = seconds(from), end = seconds(rest.trim().split(/\s+/)[0]);
    const n = cues.length + 1;
    if (!(end > start)) { errors.push(`cue ${n}: bad timing "${lines[at].trim()}"`); continue; }
    cues.push({ n, start, end, lines: lines.slice(at + 1).map(plain).filter(Boolean) });
  }
  if (!cues.length) errors.push("no captions found");
  return { cues, errors };
}

// Faults break playback or hide words; style findings are about comfort.
export function checkCaptions({ cues, errors }, { duration, lang }) {
  const base = (lang ?? "").toLowerCase().split("-")[0], limit = READING_SPEED[base] ?? DEFAULT_SPEED;
  const faults = [...errors], style = [], typography = [];
  for (const [i, c] of cues.entries()) {
    const text = c.lines.join(" "), span = c.end - c.start, id = `cue ${c.n}`;
    if (!text) faults.push(`${id}: empty`);
    if (DAMAGED.test(text)) faults.push(`${id}: damaged accents in "${text.slice(0, 40)}"; save the file as UTF-8`);
    if (i && c.start < cues[i - 1].end - 0.001) faults.push(`${id}: starts before the previous one ends`);
    if (duration && c.end > duration + 0.25) faults.push(`${id}: runs past the end of the video`);
    if (c.lines.length > MAX_LINES) style.push(`${id}: ${c.lines.length} lines (max ${MAX_LINES})`);
    for (const l of c.lines) if (length(l) > LINE_CHARS) style.push(`${id}: ${length(l)} characters on one line (max ${LINE_CHARS})`);
    const speed = length(text) / span;
    if (speed > limit) style.push(`${id}: ${speed.toFixed(1)} characters per second (max ${limit})`);
    if (span < MIN_SECONDS - 0.01) style.push(`${id}: on screen ${span.toFixed(2)} s (min ${MIN_SECONDS.toFixed(2)})`);
    if (span > MAX_SECONDS + 0.01) style.push(`${id}: on screen ${span.toFixed(1)} s (max ${MAX_SECONDS})`);
    if (base === "fr") {
      const words = text.replace(/https?:\/\/\S+|\b\w+:\w+\b/g, "");
      // Canadian French sets ? and ! without a space.
      const marks = lang.toLowerCase() === "fr-ca" ? /[^\s\u00a0\u202f](?=[:»])|«(?=[^\s\u00a0\u202f])/u : /[^\s\u00a0\u202f?!.…](?=[?!:;»])|«(?=[^\s\u00a0\u202f])/u;
      if (marks.test(words)) typography.push(`${id}: missing space around « » : ; ? or !`);
      else if (/ (?=[?!:;»])|« /.test(words)) typography.push(`${id}: use a non-breaking space (U+202F or U+00A0) so the mark cannot wrap alone`);
    }
    if (base === "ar") {
      // Only a mark that directly follows an Arabic letter or vowel sign: Latin names, links and numbers keep theirs.
      const latin = /(?<=\p{Script=Arabic}\p{M}*)[?,;]/u.exec(text)?.[0];
      if (latin) typography.push(`${id}: use ${{ "?": "؟", ",": "،", ";": "؛" }[latin]} instead of ${latin} after Arabic words`);
      if (/\s[؟،؛]/u.test(text)) typography.push(`${id}: no space before ؟ ، or ؛`);
    }
    if (/\.\.\./.test(text)) typography.push(`${id}: use … instead of three full stops`);
  }
  return { faults, style, typography, limit, other: likelyOther(cues.map((c) => c.lines.join(" ")).join(" "), base), known: base in READING_SPEED };
}
