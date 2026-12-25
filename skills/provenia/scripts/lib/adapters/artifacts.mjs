// Adapters for file deliverables. They have no stack to detect and no source lint; each surface has one
// producer command, named here so the gate can say which one to run. `external` marks surfaces that
// no local check can settle: the gate then also needs a check the user recorded (rule G23).
const artifact = (id, producer, checks, { external = null } = {}) => ({
  id, surfaces: [id], producer, external,
  detect() { return { score: 0, facts: {} }; },
  lintGlobs() { return []; },
  lint() { return []; },
  requiredChecks(tier, config = {}) {
    return { [id]: tier === "spec-only" ? [] : typeof checks === "function" ? checks(config) : [...checks] };
  },
});

export const mark = artifact("mark", "mark-audit <file.svg>",
  ["mark-svg-valid", "mark-viewbox", "mark-live-text", "mark-raster", "mark-active-content", "mark-visible", "mark-clipping"]);
export const graphic = artifact("graphic", "render --target graphic --size <WxH> <file>", (config) =>
  ["graphic-size", "graphic-visible", "graphic-bounds", "graphic-safe-zone", "render-clipped-text", "render-contrast-text", "render-font-load-failed", "render-broken-images",
    ...(config.rtl ? ["render-arabic-typography"] : [])]);
export const email = artifact("email", "email-audit <file.html>",
  ["email-size", "email-active-content", "email-layout", "email-alt", "email-image-size", "email-links", "email-images-blocked", "email-overflow-x"],
  { external: "a test send opened in the mail clients the audience uses" });
export const print = artifact("print", "print-audit <file.pdf> --trim <WxH>",
  ["print-trim", "print-bleed", "print-fonts", "print-resolution", "print-colour"],
  { external: "a preflight by the printer or in a preflight tool" });
export const video = artifact("video", "media-audit <file>",
  ["media-decodes", "media-dimensions", "media-codec", "media-black-frames", "media-captions"]);
export const audio = artifact("audio", "media-audit --audio <file>", ["audio-decodes", "audio-audible"]);
