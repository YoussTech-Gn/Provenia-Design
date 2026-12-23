// Metric-compatible substitutes that operating systems install in place of common proprietary fonts
// (fontconfig aliases on Linux: Croscore Arimo/Tinos/Cousine/Carlito/Caladea and Liberation).
// A rendered family is a fallback only if it is neither declared nor an alias of a declared family.
const TABLE = Object.freeze({
  arial: ["arimo", "liberation sans"],
  helvetica: ["arimo", "liberation sans"],
  "times new roman": ["tinos", "liberation serif"],
  times: ["tinos", "liberation serif"],
  "courier new": ["cousine", "liberation mono"],
  courier: ["cousine", "liberation mono"],
  calibri: ["carlito"],
  cambria: ["caladea"],
});

export function aliasesOf(family) {
  return TABLE[String(family).trim().toLowerCase()] ?? [];
}

// declared: lower-case family names from the computed font-family list.
// fonts: CSS.getPlatformFontsForNode result ({ familyName, glyphCount }).
// Some installed fonts carry each weight as its own family ("Inter ExtraBold"). That is the declared
// font, while "Inter Display" or "Noto Sans Arabic" is another one.
const STYLE = /^(?:\s+(?:thin|hairline|extra ?light|ultra ?light|light|regular|book|medium|semi ?bold|demi ?bold|bold|extra ?bold|ultra ?bold|black|heavy|italic|oblique))+$/;
const isStyleOf = (family, declared) => family.startsWith(declared) && STYLE.test(family.slice(declared.length));

export function fontOffenders(declared, fonts) {
  const accepted = new Set(declared.map((d) => d.toLowerCase()));
  for (const d of declared) for (const a of aliasesOf(d)) accepted.add(a);
  return fonts.filter((font) => {
    const family = String(font.familyName).toLowerCase();
    return font.glyphCount > 0 && !accepted.has(family) && ![...accepted].some((a) => isStyleOf(family, a));
  });
}
