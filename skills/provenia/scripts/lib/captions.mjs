// SRT and WebVTT captions: parsing and reading comfort. Numbers for English and French come from
// Netflix's published timed-text guides (read 2026-12-23); they are a craft yardstick, not a law.
export const LINE_CHARS = 42, MAX_LINES = 2, MIN_SECONDS = 5 / 6, MAX_SECONDS = 7;
export const READING_SPEED = Object.freeze({ en: 20, fr: 17 }); // characters per second, adult programmes
export const DEFAULT_SPEED = 17;

const seconds = (t) => { const m = /^(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{1,3})$/.exec(t.trim()); return m ? Number(m[1] ?? 0) * 3600 + m[2] * 60 + +m[3] + Number(m[4].padEnd(3, "0")) / 1000 : NaN; };
export const plain = (line) => line.replace(/<[^>]*>|\{\\[^}]*\}/g, "").replace(/&nbsp;/g, "\u00a0").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").trim();
const length = (text) => [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text)].length;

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
    if (/\.\.\./.test(text)) typography.push(`${id}: use … instead of three full stops`);
  }
  return { faults, style, typography, limit, known: base in READING_SPEED };
}
