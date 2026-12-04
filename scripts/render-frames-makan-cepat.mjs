// Render MakanCepatShort frames to disk with @remotion/renderer renderFrames.
// Copy of the proven render-frames-krakatau.mjs pattern (same bundle ->
// selectComposition -> renderFrames flow): swangle + disable-dev-shm-usage
// (Actions runners have small /dev/shm), CHROME_EXECUTABLE from env, DPR via
// inputProps {post:{dpr}}.
// Usage: node scripts/render-frames-makan-cepat.mjs <outDir> <frameRange|frameList> [inputPropsJson] [scale]
//   frameRange: "start-end" inclusive, e.g. "95-104" or "0-71"
//   frameList: comma-separated explicit frames, e.g. "72,135,220,365,480,620,800,929"
//              (stills gate: 1 frame/shot + key beats; one bundle, one job)
//   inputPropsJson: e.g. '{}' (full DPR) or '{"post":{"dpr":0.5}}' (half DPR)
//   scale: output size multiplier, e.g. 1 (1080x1920) or 1.3333 (1440x2560 = 2K)
import fs from "node:fs";
import path from "node:path";
import { globSync } from "node:fs";
import { bundle } from "@remotion/bundler";
import { renderFrames, selectComposition } from "@remotion/renderer";

const remTmp = process.env.REMOTION_TMP || path.resolve("remotion-tmp");
fs.mkdirSync(remTmp, { recursive: true });
process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP = remTmp;

const outDir = path.resolve(process.argv[2] || "out/makan-cepat/frames");
const frameArg = process.argv[3] || "";
const frameList = frameArg.includes(",") ? frameArg.split(",").map(Number) : null;
const frameRange = frameList ? undefined : (frameArg ? frameArg.split("-").map(Number) : undefined);
const inputProps = process.argv[4] ? JSON.parse(process.argv[4]) : {};
const scale = process.argv[5] ? Number(process.argv[5]) : 1;
fs.mkdirSync(outDir, { recursive: true });

const browserExecutable =
  process.env.CHROME_EXECUTABLE ||
  globSync("node_modules/.remotion/chrome-headless-shell/**/chrome-headless-shell")[0];
if (!browserExecutable) {
  console.error("no chrome-headless-shell found: run `npx remotion browser ensure` or set CHROME_EXECUTABLE");
  process.exit(1);
}
console.log("browser:", browserExecutable);
console.log("inputProps:", JSON.stringify(inputProps));

// swangle (CPU) + disable-dev-shm-usage: Actions runners have small /dev/shm
// and the krakatau scene OOM'd locally without the flag.
const chromiumOptions = {
  gl: "swangle",
  flags: { "enable-unsafe-swiftshader": true, "disable-dev-shm-usage": true },
};

console.log("Bundling...");
const serveUrl = await bundle({
  entryPoint: path.resolve("src/index.ts"),
  publicDir: path.resolve("public"),
});

console.log("Selecting composition MakanCepatShort...");
const composition = await selectComposition({
  serveUrl,
  id: "MakanCepatShort",
  browserExecutable,
  chromiumOptions,
  inputProps,
});
console.log(
  "composition:",
  composition.id,
  composition.width + "x" + composition.height,
  composition.durationInFrames + "f @" + composition.fps + "fps",
  "scale:", scale,
  "-> output:", Math.round(composition.width * scale) + "x" + Math.round(composition.height * scale),
);

const t0 = Date.now();
const baseOpts = {
  composition,
  serveUrl,
  outputDir: outDir,
  imageFormat: "jpeg",
  jpegQuality: 85,
  scale,
  concurrency: 1,
  browserExecutable,
  chromiumOptions,
  inputProps,
  timeoutInMilliseconds: 600000,
  onProgress: ({ renderedFrames, progress }) => {
    if (renderedFrames % 10 === 0 || progress === 1) {
      const el = ((Date.now() - t0) / 1000).toFixed(0);
      console.log(
        `Progress: ${(progress * 100).toFixed(1)}% (rendered ${renderedFrames}/${composition.durationInFrames}, ${el}s elapsed)`,
      );
    }
  },
};
if (frameList) {
  console.log(`Rendering explicit frames ${frameList.join(",")} -> ${outDir} ...`);
  for (const f of frameList) {
    await renderFrames({ ...baseOpts, frameRange: [f, f] });
  }
} else {
  console.log(
    `Rendering frames ${frameRange ? frameRange[0] + ".." + frameRange[1] : "all"} -> ${outDir} ...`,
  );
  await renderFrames({ ...baseOpts, frameRange });
}
console.log(`Frames done in ${((Date.now() - t0) / 1000).toFixed(1)}s -> ${outDir}`);
