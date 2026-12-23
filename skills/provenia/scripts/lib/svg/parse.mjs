// A small, strict XML reader for SVG files. It returns elements with resolved namespaces, so
// `<svg:text>` and `<text>` are the same element and text inside a comment is not an element at all.
// DTD entity declarations are refused: a mark never needs them and they can expand without limit.
export const SVG_NS = "http://www.w3.org/2000/svg";
export const XLINK_NS = "http://www.w3.org/1999/xlink";
const NAME = /[A-Za-z_:][\w:.\-\u00B7\u00C0-\uFFFD]*/y;
const NAMED = { lt: "<", gt: ">", amp: "&", quot: '"', apos: "'" };

export class SvgError extends Error {}

function decode(text) {
  return text.replace(/&([^;\s]*;?)/g, (whole, body) => {
    if (!body.endsWith(";")) throw new SvgError(`unescaped "&"`);
    const name = body.slice(0, -1);
    if (name in NAMED) return NAMED[name];
    const m = /^#(?:x([0-9a-f]+)|(\d+))$/i.exec(name);
    const code = m ? parseInt(m[1] ?? m[2], m[1] ? 16 : 10) : NaN;
    if (!(code > 0 && code <= 0x10ffff)) throw new SvgError(`unknown entity &${name};`);
    return String.fromCodePoint(code);
  });
}

// -> { root, elements } where an element is { name, ns, attrs: [{ name, ns, value }], text, children, parent }
export function parseSvg(source) {
  const src = source.replace(/^\uFEFF/, "");
  const elements = [], stack = [];
  let root = null, at = 0;
  const until = (token, from, what) => {
    const end = src.indexOf(token, from);
    if (end < 0) throw new SvgError(`unterminated ${what}`);
    return end;
  };
  const lookup = (prefix, scope) => {
    if (prefix === "xml") return "http://www.w3.org/XML/1998/namespace";
    for (let s = scope; s; s = s.parent) if (prefix in s.declared) return s.declared[prefix];
    if (prefix === "") return "";
    throw new SvgError(`undeclared namespace prefix "${prefix}"`);
  };
  while (at < src.length) {
    if (src[at] !== "<") {
      const next = src.indexOf("<", at), text = src.slice(at, next < 0 ? undefined : next);
      if (stack.length) stack.at(-1).text += decode(text);
      else if (text.trim()) throw new SvgError("text outside the root element");
      at = next < 0 ? src.length : next;
    } else if (src.startsWith("<!--", at)) at = until("-->", at + 4, "comment") + 3;
    else if (src.startsWith("<![CDATA[", at)) {
      if (!stack.length) throw new SvgError("CDATA outside the root element");
      const end = until("]]>", at + 9, "CDATA section");
      stack.at(-1).text += src.slice(at + 9, end); at = end + 3;
    } else if (src.startsWith("<?", at)) at = until("?>", at + 2, "processing instruction") + 2;
    else if (/^<!DOCTYPE/i.test(src.slice(at, at + 9))) {
      const end = until(">", at, "DOCTYPE");
      if (src.slice(at, end).includes("[")) throw new SvgError("DOCTYPE with an internal subset is not accepted");
      at = end + 1;
    } else if (src.startsWith("</", at)) {
      const end = until(">", at, "end tag"), raw = src.slice(at + 2, end).trim(), open = stack.pop();
      if (!open || open.raw !== raw) throw new SvgError(`end tag </${raw}> does not match <${open?.raw ?? "nothing"}>`);
      at = end + 1;
    } else {
      NAME.lastIndex = at + 1;
      const raw = NAME.exec(src)?.[0];
      if (!raw) throw new SvgError(`unexpected "<" at offset ${at}`);
      at += 1 + raw.length;
      const pairs = [];
      let closed = false;
      for (;;) {
        const space = /\s*/y; space.lastIndex = at;
        const gap = space.exec(src)[0].length; at += gap;
        if (at >= src.length) throw new SvgError(`unterminated tag <${raw}>`);
        if (src.startsWith("/>", at)) { closed = true; at += 2; break; }
        if (src[at] === ">") { at++; break; }
        if (!gap) throw new SvgError(`malformed attributes in <${raw}>`);
        NAME.lastIndex = at;
        const key = NAME.exec(src)?.[0];
        if (!key) throw new SvgError(`malformed attributes in <${raw}>`);
        at += key.length;
        const eq = /\s*=\s*(["'])/y; eq.lastIndex = at;
        const m = eq.exec(src);
        if (!m) throw new SvgError(`attribute ${key} in <${raw}> has no quoted value`);
        at += m[0].length;
        const end = until(m[1], at, `attribute ${key}`), value = src.slice(at, end);
        if (value.includes("<")) throw new SvgError(`"<" inside attribute ${key}`);
        if (pairs.some(([k]) => k === key)) throw new SvgError(`duplicate attribute ${key}`);
        pairs.push([key, decode(value)]); at = end + 1;
      }
      const parent = stack.at(-1) ?? null;
      if (!parent && root) throw new SvgError("more than one root element");
      const el = { raw, parent, declared: {}, text: "", children: [], attrs: [] };
      for (const [k, v] of pairs) { if (k === "xmlns") el.declared[""] = v; else if (k.startsWith("xmlns:")) el.declared[k.slice(6)] = v; }
      const split = (q) => (q.includes(":") ? [q.slice(0, q.indexOf(":")), q.slice(q.indexOf(":") + 1)] : ["", q]);
      const [prefix, name] = split(raw);
      el.name = name; el.ns = lookup(prefix, el);
      for (const [k, v] of pairs) {
        if (k === "xmlns" || k.startsWith("xmlns:")) continue;
        const [p, n] = split(k);
        el.attrs.push({ name: n, ns: p ? lookup(p, el) : "", value: v });
      }
      elements.push(el);
      if (parent) parent.children.push(el); else root = el;
      if (!closed) stack.push(el);
    }
  }
  if (stack.length) throw new SvgError(`<${stack.at(-1).raw}> is never closed`);
  if (!root) throw new SvgError("no root element");
  return { root, elements };
}

export const attr = (el, name, ns = "") => el.attrs.find((a) => a.name === name && a.ns === ns)?.value ?? null;

// Number of drawn segments, counting the implicit repeats SVG allows after one command letter.
const ARITY = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };
export function pathSegments(d) {
  let count = 0;
  for (const [, letter, rest] of String(d).matchAll(/([a-z])([^a-df-z]*)/gi)) {
    const key = letter.toLowerCase();
    if (!(key in ARITY)) continue;
    let numbers = 0, at = 0;
    for (;;) {
      // Arc flags are single digits that may touch the next number ("a1 1 0 01.5.5").
      const flag = key === "a" && [3, 4].includes(numbers % 7);
      const token = flag ? /[\s,]*[01]/y : /[\s,]*[+-]?(?:\d*\.\d+|\d+\.?)(?:e[+-]?\d+)?/iy;
      token.lastIndex = at;
      const m = token.exec(rest);
      if (!m) break;
      numbers++; at += m[0].length;
    }
    count += key === "z" ? 1 : Math.max(1, Math.floor(numbers / ARITY[key]));
  }
  return count;
}
