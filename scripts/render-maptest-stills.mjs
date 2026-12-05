// render-test-stills.mjs — LANGKAH 0 (Tahap 0.5): still uji pemetaan frame()->toon.
// Bundle SEKALI, render 6 frame uji (satu per aksi kunci) full-res 1080x1920,
// dpr penuh, tanpa caption burn — bukti visual pemetaan, BUKAN angka sim.
// Usage (dari remotion-p5v4/): node scripts/render-maptest-stills.mjs <outDir> [f1,f2,...]
// Frame default: 478 coverHead | 940 wave | 1660 pourDown | 390 point | 1544 kneel/digReveal | 595 walkPanic
import fs from "node:fs";
import path from "node:path";
import { globSync } from "node:fs";
import { bundle } from "@remotion/bundler";
import { renderFrames, selectComposition } from "@remotion/renderer";

const remTmp = process.env.REMOTION_TMP || path.resolve("remotion-tmp");
fs.mkdirSync(remTmp, { recursive: true });
process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP = remTmp;

const outDir = path.resolve(process.argv[2] || "out/maptest/");
fs.mkdirSync(outDir, { recursive: true });
const FRAMES = process.argv[3] ? process.argv[3].split(",").map(Number) : [478, 940, 1660, 390, 1544, 595];

const browserExecutable =
  process.env.CHROME_EXECUTABLE ||
  globSync("node_modules/.remotion/chrome-headless-shell/**/chrome-headless-shell")[0];
if (!browserExecutable) { console.error("no chrome-headless-shell found"); process.exit(1); }
console.log("browser:", browserExecutable);

const chromiumOptions = {
  gl: "swangle",
  flags: { "enable-unsafe-swiftshader": true, "disable-dev-shm-usage": true },
};

console.log("Bundling...");
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
console.log("Selecting composition PompeiiShort...");
const composition = await selectComposition({ serveUrl, id: "PompeiiShort", browserExecutable, chromiumOptions, inputProps: {} });
console.log("composition:", composition.id, composition.width + "x" + composition.height, composition.durationInFrames + "f @" + composition.fps + "fps");

const t0 = Date.now();
for (const f of FRAMES) {
  console.log(`Rendering frame ${f} ...`);
  await renderFrames({
    composition, serveUrl, outputDir: outDir,
    imageFormat: "jpeg", jpegQuality: 85, scale: 1, concurrency: 1,
    frameRange: [f, f], browserExecutable, chromiumOptions, inputProps: {},
    timeoutInMilliseconds: 600000,
    onProgress: ({ renderedFrames, progress }) => {
      if (progress === 1) console.log(`  frame ${f} done (${((Date.now() - t0) / 1000).toFixed(0)}s elapsed)`);
    },
  });
}
console.log(`DONE in ${((Date.now() - t0) / 1000).toFixed(0)}s -> ${outDir}`);
