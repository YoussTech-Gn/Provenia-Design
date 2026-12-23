// One short browser session that turns static markup into PNG bytes. Used for marks, contact sheets,
// emails and artboards. The page never reaches the network: every request that is not data: or the
// local audit server is refused.
import { launchBrowser } from "../browser.mjs";
import { evaluate } from "../cdp.mjs";

export async function openStill(resolution, { allow = [], media = {} } = {}) {
  const browser = await launchBrowser(resolution);
  const { session } = browser;
  const refused = new Set();
  let blocked = () => false;
  await session.send("Page.enable");
  await session.send("Runtime.enable");
  session.on("Fetch.requestPaused", ({ requestId, request }) => {
    const local = /^(data|blob|about):/i.test(request.url) || allow.some((origin) => request.url.startsWith(origin));
    if (!local) refused.add(request.url.split(/[?#]/)[0]);
    const act = local && !blocked(request.url) ? session.send("Fetch.continueRequest", { requestId }) : session.send("Fetch.failRequest", { requestId, errorReason: "BlockedByClient" });
    act.catch(() => {}); // The page may already be gone.
  });
  await session.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
  const settle = () => evaluate(session, async () => {
    await Promise.race([document.fonts.ready, new Promise((resolve) => setTimeout(resolve, 10000))]);
    await Promise.all(Array.from(document.images).map((i) => i.decode().catch(() => {})));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  const size = (width, height, scale = 1) => session.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile: false });
  return {
    session, refused, size, settle,
    block(test) { blocked = test; },
    features: (features) => session.send("Emulation.setEmulatedMedia", { features: Object.entries({ "prefers-reduced-motion": "reduce", ...media, ...features }).map(([name, value]) => ({ name, value })) }),
    async open(url) {
      const loaded = session.waitFor("Page.loadEventFired");
      const nav = await session.send("Page.navigate", { url });
      if (nav.errorText) { loaded.cancel(); throw new Error(`navigation failed: ${nav.errorText}`); }
      await loaded; await settle();
    },
    async html(markup) {
      const { frameTree } = await session.send("Page.getFrameTree");
      await session.send("Page.setDocumentContent", { frameId: frameTree.frame.id, html: markup });
      await settle();
    },
    async shot({ width, height, transparent = false }) {
      if (transparent) await session.send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
      const { data } = await session.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false, clip: { x: 0, y: 0, width, height, scale: 1 } });
      if (transparent) await session.send("Emulation.setDefaultBackgroundColorOverride", {});
      return Buffer.from(data, "base64");
    },
    close: () => browser.close(),
  };
}

export const dataUri = (bytes, type) => `data:${type};base64,${Buffer.from(bytes).toString("base64")}`;
export const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
