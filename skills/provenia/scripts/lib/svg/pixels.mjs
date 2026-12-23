// Pixel measurements on rendered marks. Pure functions over decoded RGBA images, so they are testable
// without a browser.
import { composite, contrastRatio } from "../color.mjs";

const pixel = (img, i) => [img.data[i * 4] / 255, img.data[i * 4 + 1] / 255, img.data[i * 4 + 2] / 255, img.data[i * 4 + 3] / 255];

// How far each pixel is from the background, 0–1. The scale is the most distant pixel in the picture
// (or `scale`, so two renders of one mark share it). A white shape knocked out of a coloured one is
// background on white, exactly as the eye reads it.
export function inkMap(img, background, scale = null) {
  const n = img.width * img.height, values = new Float32Array(n);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const c = composite(pixel(img, i), [...background.slice(0, 3), 1]);
    const d = Math.hypot(c[0] - background[0], c[1] - background[1], c[2] - background[2]);
    values[i] = d; if (d > peak) peak = d;
  }
  const by = scale ?? peak;
  if (by > 0) for (let i = 0; i < n; i++) values[i] = Math.min(1, values[i] / by);
  return { width: img.width, height: img.height, values, peak };
}
// The mark as a stencil: opacity only, colour ignored.
export function alphaMap(img) {
  const values = new Float32Array(img.width * img.height);
  for (let i = 0; i < values.length; i++) values[i] = img.data[i * 4 + 3] / 255;
  return { width: img.width, height: img.height, values, peak: 1 };
}

// Connected areas on one side of the 0.5 level. Ink joins across corners; gaps do not.
export function regions(map, ink) {
  const { width, height, values } = map, labels = new Int32Array(width * height).fill(-1), list = [];
  const is = (i) => (values[i] >= 0.5) === ink;
  const steps = ink ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let start = 0; start < labels.length; start++) {
    if (labels[start] !== -1 || !is(start)) continue;
    const id = list.length, queue = [start], pixels = [];
    let border = false;
    labels[start] = id;
    while (queue.length) {
      const i = queue.pop(), x = i % width, y = (i - x) / width;
      pixels.push(i);
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) border = true;
      for (const [dx, dy] of steps) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const j = ny * width + nx;
        if (labels[j] === -1 && is(j)) { labels[j] = id; queue.push(j); }
      }
    }
    list.push({ id, border, pixels });
  }
  return { labels, list };
}

// Which parts of the large render are still separate parts in the small one. A part is an ink shape or
// an enclosed counter of at least `minArea` pixels (0.02% of a 256 px square by default).
export function survival(large, small, { minArea = 12 } = {}) {
  const lost = [], merged = [], counts = {};
  for (const ink of [true, false]) {
    const kind = ink ? "shape" : "counter";
    const parts = regions(large, ink).list.filter((r) => r.pixels.length >= minArea && (ink || !r.border));
    const tiny = regions(small, ink), claimed = new Map();
    counts[kind] = parts.length;
    for (const part of parts) {
      let best = -1, peak = -1, sx = 0, sy = 0;
      for (const i of part.pixels) {
        const x = i % large.width, y = (i - x) / large.width; sx += x; sy += y;
        const j = Math.floor(y * small.height / large.height) * small.width + Math.floor(x * small.width / large.width);
        const v = ink ? small.values[j] : 1 - small.values[j];
        if (v > peak) { peak = v; best = j; }
      }
      const at = { kind, x: Math.round(sx / part.pixels.length / large.width * 100), y: Math.round(sy / part.pixels.length / large.height * 100), areaPercent: Math.round(part.pixels.length / large.values.length * 10000) / 100 };
      const label = tiny.labels[best];
      if (label === undefined || label < 0) lost.push({ ...at, strength: Math.round(peak * 100) / 100 });
      else if (!ink && tiny.list[label].border) merged.push({ ...at, into: "background" });
      else if (claimed.has(label)) merged.push({ ...at, into: claimed.get(label) });
      else claimed.set(label, at);
    }
  }
  return { counts, lost, merged };
}

// Contrast of the visible ink with the background: the ratio at the given percentile of ink pixels,
// ignoring antialiased edges (only fully opaque pixels count; all of them if none is opaque).
export function inkContrast(img, background, percentile = 0.5) {
  const ratios = [], soft = [];
  for (let i = 0; i < img.width * img.height; i++) {
    const p = pixel(img, i);
    if (p[3] < 0.02) continue;
    (p[3] > 0.98 ? ratios : soft).push(contrastRatio(composite(p, [...background.slice(0, 3), 1]), background));
  }
  const all = (ratios.length ? ratios : soft).sort((a, b) => a - b);
  return all.length ? { ratio: all[Math.min(all.length - 1, Math.floor(percentile * all.length))], max: all.at(-1), pixels: all.length } : { ratio: 1, max: 1, pixels: 0 };
}
