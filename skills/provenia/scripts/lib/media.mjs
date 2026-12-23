// FFmpeg access and frame analysis for media-audit. FFmpeg is optional and never installed by Provenia.
import { spawnSync } from "node:child_process";

const run = (name, args, options = {}) => { const r = spawnSync(name, args, { windowsHide: true, maxBuffer: 512 * 1024 * 1024, ...options }); return r.error?.code === "ENOENT" ? null : r; };
export const hasFfmpeg = () => ["ffmpeg", "ffprobe"].every((n) => run(n, ["-version"])?.status === 0);
// An option-like or protocol-like file name must stay a file name.
const asFile = (file) => `file:${file}`;

export function probe(file) {
  const r = run("ffprobe", ["-v", "error", "-print_format", "json", "-show_format", "-show_streams", asFile(file)], { encoding: "utf8" });
  if (r.status !== 0) return null;
  const data = JSON.parse(r.stdout), video = data.streams.find((s) => s.codec_type === "video" && !s.disposition?.attached_pic);
  if (!video) return null;
  const rate = (t) => { const [a, b] = String(t ?? "0/0").split("/").map(Number); return b ? a / b : 0; };
  const turn = Math.abs(Number(video.side_data_list?.find((d) => "rotation" in d)?.rotation ?? 0)) % 180 === 90;
  return {
    codec: video.codec_name, pixels: video.pix_fmt, alpha: /^(yuva|rgba|bgra|argb|abgr|gbrap|ya)/.test(video.pix_fmt ?? "") || video.tags?.alpha_mode === "1" || video.tags?.ALPHA_MODE === "1",
    width: turn ? video.height : video.width, height: turn ? video.width : video.height, square: !video.sample_aspect_ratio || ["1:1", "0:1"].includes(video.sample_aspect_ratio),
    fps: rate(video.avg_frame_rate), baseFps: rate(video.r_frame_rate), duration: Number(data.format.duration ?? video.duration ?? 0), container: data.format.format_name,
    audio: data.streams.some((s) => s.codec_type === "audio"), channels: data.streams.find((s) => s.codec_type === "audio")?.channels ?? 0, subtitles: data.streams.some((s) => s.codec_type === "subtitle"),
  };
}

// Loudness of the sound as delivered; above 200 Hz, about what a phone speaker plays; and of the
// speech band before and after both channels are added together.
const SOUND = "[0:a:0]asplit=3[a][b][c];[a]ebur128@full=peak=true[full];[b]highpass=f=200,highpass=f=200,ebur128@phone[phone];"
  + "[c]aformat=channel_layouts=stereo,highpass=f=300,lowpass=f=3400,asplit=2[d][e];[d]ebur128@speech[speech];"
  + "[e]pan=stereo|c0=0.5*c0+0.5*c1|c1=0.5*c0+0.5*c1,ebur128@folded[folded]";

// One full decode: errors, black and frozen spans, loudness.
export function scan(file, info) {
  const picture = "[0:v:0]blackdetect=d=0.05:pix_th=0.10,freezedetect=n=-60dB:d=1.5[v]";
  const args = ["-hide_banner", "-nostats", "-xerror", "-i", asFile(file), "-filter_complex", info.audio ? `${picture};${SOUND}` : picture];
  for (const out of info.audio ? ["v", "full", "phone", "speech", "folded"] : ["v"]) args.push("-map", `[${out}]`);
  const r = run("ffmpeg", [...args, "-f", "null", "-"], { encoding: "utf8" });
  const log = r.stderr, spans = (re) => [...log.matchAll(re)].map((m) => [Number(m[1]), Number(m[2])]);
  const starts = [...log.matchAll(/freeze_start: ([\d.]+)/g)].map((m) => Number(m[1])), ends = [...log.matchAll(/freeze_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  const summary = (name) => { const at = log.search(new RegExp(`\\[ebur128@${name} @ [^\\]]+\\] Summary:`)); return at < 0 ? "" : log.slice(at).split(/\n\[/)[0]; };
  const level = (name, re = /I:\s+(-?[\d.]+|-inf) LUFS/) => { const v = re.exec(summary(name))?.[1]; return v === undefined ? null : v === "-inf" ? -Infinity : Number(v); };
  return {
    ok: r.status === 0, error: r.status === 0 ? null : log.trim().split("\n").at(-1),
    black: spans(/black_start:([\d.]+) black_end:([\d.]+)/g), frozen: starts.map((s, i) => [s, ends[i] ?? info.duration]),
    loudness: info.audio && summary("full") ? { integrated: level("full"), peak: level("full", /Peak:\s+(-?[\d.]+|-inf) dBFS/), phone: level("phone"), speech: level("speech"), folded: level("folded") } : null,
  };
}

// Small RGBA frames for loop analysis, at most `limit` of them.
export function frames(file, info, { width = 160, limit = 900 } = {}) {
  const height = Math.max(2, Math.round(width * info.height / info.width / 2) * 2), size = width * height * 4;
  // libvpx is needed to see VP8/VP9 alpha; FFmpeg's own decoders drop it.
  const decoder = info.alpha && ["vp8", "vp9"].includes(info.codec) ? ["-c:v", info.codec === "vp9" ? "libvpx-vp9" : "libvpx"] : [];
  const r = run("ffmpeg", ["-v", "error", ...decoder, "-i", asFile(file), "-map", "0:v:0", "-frames:v", String(limit), "-vf", `scale=${width}:${height}`, "-f", "rawvideo", "-pix_fmt", "rgba", "-"]);
  const list = [];
  for (let at = 0; at + size <= r.stdout.length; at += size) list.push(r.stdout.subarray(at, at + size));
  return { width, height, list };
}

// Mean change between two frames, 0–255, with colour weighted by opacity.
export function difference(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i += 4) {
    const x = a[i + 3] / 255, y = b[i + 3] / 255;
    sum += Math.max(Math.abs(a[i] * x - b[i] * y), Math.abs(a[i + 1] * x - b[i + 1] * y), Math.abs(a[i + 2] * x - b[i + 2] * y), Math.abs(a[i + 3] - b[i + 3]));
  }
  return sum / (a.length / 4);
}

// A clean loop's jump from last frame to first is no larger than its ordinary frame-to-frame change.
export function loopSeam(list) {
  if (list.length < 3) return null;
  const steps = list.slice(1).map((f, i) => difference(list[i], f)).sort((a, b) => a - b);
  const usual = steps[Math.floor((steps.length - 1) * 0.95)], seam = difference(list.at(-1), list[0]);
  return { seam, usual, ok: seam <= usual * 1.5 + 0.5 };
}

// Where the subject stands: the horizontal middle and the bottom of what differs from the background.
// Compared between the first and last frame: a jump in the middle returns to its place and is not drift.
export function anchorDrift({ width, height, list }) {
  if (list.length < 3) return null;
  const corners = [0, width - 1, (height - 1) * width, height * width - 1].map((p) => [...list[0].subarray(p * 4, p * 4 + 4)]);
  if (corners.some((c) => c.some((v, k) => Math.abs(v - corners[0][k]) > 24))) return { reason: "background-not-plain" };
  const bg = corners[0];
  const stand = (f) => {
    let left = width, right = -1, bottom = -1;
    for (let p = 0; p < width * height; p++) {
      const a = f[p * 4 + 3];
      const far = Math.abs(a - bg[3]) > 40 || (a > 40 && [0, 1, 2].some((k) => Math.abs(f[p * 4 + k] - bg[k]) > 40));
      if (far) { const x = p % width; if (x < left) left = x; if (x > right) right = x; bottom = (p - x) / width; }
    }
    return right < 0 ? null : { x: (left + right) / 2 / width, y: bottom / height };
  };
  const from = stand(list[0]), to = stand(list.at(-1));
  if (!from || !to) return { reason: "no-subject-found" };
  return { x: to.x - from.x, y: to.y - from.y, ok: Math.abs(to.x - from.x) <= 0.03 && Math.abs(to.y - from.y) <= 0.03 };
}

// Twelve frames in one picture; the safe zone is drawn when one is known.
export function contactSheet(file, info, target, safe) {
  const w = info.width >= info.height ? 320 : 200, every = Math.max(info.duration / 12, 1 / (info.fps || 25));
  const box = safe ? `,drawbox=x=${Math.round(safe[3] * w)}:y=${Math.round(safe[0] * w)}:w=${Math.round(w - (safe[1] + safe[3]) * w)}:h=${Math.round(w * info.height / info.width - (safe[0] + safe[2]) * w)}:color=red@0.8:t=2` : "";
  const r = run("ffmpeg", ["-v", "error", "-y", "-i", asFile(file), "-map", "0:v:0", "-frames:v", "1", "-vf", `fps=1/${every},scale=${w}:-2${box},tile=6x2:padding=6:color=white`, "-update", "1", asFile(target)]);
  return r.status === 0;
}
