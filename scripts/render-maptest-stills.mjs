// render-maptest-stills.mjs — TAHAP 0.5 #6 Majapahit v2: still uji pemetaan driver->toon.
// Bundle SEKALI, render frame uji full-res 1080x1920 (dpr 1, scale 1, jpeg 85),
// tanpa caption burn — bukti visual pemetaan, BUKAN angka sim.
// Usage (dari remotion-p6/):
//   node scripts/render-maptest-stills.mjs [outDir] [f1,f2,...]
//   node scripts/render-maptest-stills.mjs ../work/majapahit-rework/p6-maptest-stills
// Frame default: 50 frame maptest = 25 probe (p6_qa.js PROBES) + 25 f-mid jreng.
//   DAFTAR KANONIK ada di p6_qa.js (--probe-list); daftar di bawah HARUS sama
//   dengan keluaran `node src/videos/majapahit/p6_qa.js --probe-list`.
//   Bila probe berubah, ubah p6_qa.js DULU, lalu samakan daftar ini.
// SEQUENCING GATE (Tahap 0.5): stills ini HANYA valid sebagai bukti driver
//   SETELAH Commit 4 (cast.ts memanggil drive()). Sebelum Commit 4, komposisi
//   masih memakai staging manual lama (cast.ts) — stills itu BUKAN bukti driver
//   dan TIDAK BOLEH divonis LOLOS/GAGAL atas driver. p6-dispatch-maptest.sh
//   menegakkan gate ini (grep drive( di cast.ts) sebelum render.
import fs from "node:fs";
import path from "node:path";
import { globSync } from "node:fs";
import { bundle } from "@remotion/bundler";
import { renderFrames, selectComposition } from "@remotion/renderer";

const remTmp = process.env.REMOTION_TMP || path.resolve("remotion-tmp");
fs.mkdirSync(remTmp, { recursive: true });
process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP = remTmp;

const outDir = path.resolve(process.argv[2] || "../work/majapahit-rework/p6-maptest-stills");
fs.mkdirSync(outDir, { recursive: true });
// 25 probe (f60..f2100, termasuk f1518 gap S7) + 25 f-mid jreng (step 86) — dedup 50 frame.
const DEFAULT_FRAMES = [0, 60, 86, 120, 172, 233, 258, 300, 344, 352, 410, 430, 516, 550, 602, 625, 661, 688, 774, 780, 800, 860, 940, 946, 1032, 1040, 1080, 1118, 1130, 1170, 1192, 1204, 1240, 1290, 1300, 1340, 1376, 1385, 1395, 1440, 1462, 1518, 1548, 1585, 1634, 1680, 1720, 1806, 1850, 1892, 1902, 1915, 1966, 1978, 2000, 2064, 2083, 2100, 2115];
const FRAMES = process.argv[3] ? process.argv[3].split(",").map(Number) : DEFAULT_FRAMES;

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
console.log("Selecting composition MajapahitShort...");
const composition = await selectComposition({ serveUrl, id: "MajapahitShort", browserExecutable, chromiumOptions, inputProps: {} });
console.log("composition:", composition.id, composition.width + "x" + composition.height, composition.durationInFrames + "f @" + composition.fps + "fps");
if (composition.durationInFrames !== 2145) console.warn(`PERINGATAN: durationInFrames=${composition.durationInFrames}, diharapkan 2145 (TOTAL v2)`);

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
console.log("Langkah berikut: baca probe SATU PER SATU (bukti serial, urutan f625->f550->f1130->f1585->f200->f1240), bandingkan dengan frame referensi storm_oil_demo, isi vonis di work/majapahit-rework/p6v2-mapping-proof.md, lalu jalankan: node src/videos/majapahit/p6_qa.js --self-gate --stills <outDir>");
