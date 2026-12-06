// usage: node scripts/bandung-stills.mjs <outPrefix> <frame,frame,...> [scale]
// Bandung variant of krakatau-stills.mjs (proven pattern): bundle once,
// renderStill per frame, full-res (dpr 1, scale 1) — Tahap 0.5 test stills
// MUST be full-res (scale-0.5 probes LIE for jreng + framing).
// Output: PNG (lossless — jreng measurement uses these files).
import fs from "node:fs";
import path from "node:path";
import { globSync } from "node:fs";
const remTmp = process.env.REMOTION_TMP || path.resolve("..", "work", "remotion-tmp");
fs.mkdirSync(remTmp, { recursive: true });
process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP = remTmp;
const { bundle } = await import("@remotion/bundler");
const { renderStill, selectComposition } = await import("@remotion/renderer");
const [prefix, frames, scale = "1"] = process.argv.slice(2);
const found = globSync("node_modules/.remotion/chrome-headless-shell/**/chrome-headless-shell");
const browserExecutable = found[0];
console.log("browser:", browserExecutable);
const chromiumOptions = { gl: "swangle", flags: { "enable-unsafe-swiftshader": true, "disable-dev-shm-usage": true } };
const serveUrl = await bundle({ entryPoint: path.resolve(process.env.BRIDGE_ENTRY || "src/index.ts"), publicDir: path.resolve("public") });
const inputProps = { post: { dpr: 1 } };
const composition = await selectComposition({ serveUrl, id: "BandungShort", browserExecutable, chromiumOptions, inputProps });
const onBrowserLog = (l) => { if (l.type === "error" || l.type === "warning") console.log(`[${l.type}]`, l.text.slice(0, 300)); };
fs.mkdirSync(path.dirname(path.resolve(prefix)), { recursive: true });
for (const f of frames.split(",").map(Number)) {
  const t0 = Date.now();
  await renderStill({ composition, serveUrl, frame: f, output: `${prefix}${f}.png`, imageFormat: "png", scale: Number(scale), browserExecutable, chromiumOptions, timeoutInMilliseconds: 600000, onBrowserLog, inputProps });
  console.log("still", f, ((Date.now() - t0) / 1000).toFixed(1) + "s");
}
console.log("DONE");
