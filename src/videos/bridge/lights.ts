// Light presets per time of day. The sun is CAMERA-RELATIVE and frozen per shot (world.ts update()):
// az = degrees from the shot camera's forward axis (0 = sun straight ahead = backlight, +90 = screen right,
// 180 = behind camera), el = elevation. lit/shade/lift are LINEAR RGB multipliers for shade.ts (may exceed 1).
// Field names follow lighting.md 9.1 exactly (the CHAR and POST agents read them); values are tuned on renders.
type C3 = [number, number, number];
export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;      // world two-tone (shade.ts)
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3; // character cards (cast.ts)
  blob: C3; actorShadow: boolean;                                                    // contact blobs / card shadows
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string; // depth.md 6.5
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;         // three lights (unpatched mats only)
  bias: number; normalBias: number;
};
export const LIGHTS: Record<"day" | "golden" | "night" | "storm" | "dusk" | "indoor", LightPreset> = {
  day: {
    az: 75, el: 48,
    // D2 (L 07:07 kontras): shade diturunkan [0.32,0.29,0.25]->[0.26,0.23,0.20] +
    // lift [0.06,0.055,0.04]->[0.04,0.035,0.025] — bayangan lebih dalam, lantai
    // tidak lagi mengangkat semua permukaan ke midtone. Hue tetap hangat (B/R 0.77).
    // sunI 2.8->3.2: specular kuningan/besi (phong) lebih terbaca. lit tidak diubah
    // (f103 P95 sudah 237 — menaikkan lit akan clip highlight).
    // D2-bis (QA C B6/B7 f1796: lereng day B−R +27, hue 210°): fog day
    // #b8d0ec->#c9cec9 (abu netral hangat, B−R 0). Hitungan: lereng teduh day
    // albedo linear ~(0.05,0.04,0.035); fog 25% (jarak wide ~230 m, 70/700)
    // ke #b8d0ec linear (0.48,0.62,0.83) memberi (0.16,0.19,0.23) → B−R +21
    // di sRGB — kabut biru MENDOMINASI karena lerengnya sendiri gelap. Kabut
    // netral memindahkan B−R ke ~0 tanpa mengubah faktor fog (70/700 tetap).
    // top/hor tidak diubah (tidak dipakai world Krakatau; hanya fog yang dibaca).
    lit: [1.25, 1.20, 1.12], shade: [0.26, 0.23, 0.20], lift: [0.04, 0.035, 0.025], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.0, 0.94, 0.92], charShade: 0.82, charGrad: 0.09, bodyGrad: 0.24, sideTint: [0.94, 0.91, 0.86],
    blob: [0.62, 0.58, 0.58], actorShadow: false,
    top: "#3e7fd2", hor: "#b8d0ec", skyCurve: [0.0, 0.5, 0.6], fog: "#c9cec9", fogNear: 25, fogFar: 300, sunDisc: "#000000",
    sunCol: "#fff3e0", sunI: 3.2, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
    bias: -0.00025, normalBias: 0.015,
  },
  golden: {
    az: 6, el: 7,
    // rework (Krakatau t22/t32.5): the old blue-violet shade [0.15,0.15,0.30] +
    // lift [0.04,0.06,0.17] turned shaded rock lavender and the white tower /
    // red band purple. Warm brown shade + warm lift: shaded stone now reads
    // as dark warm brown, not purple. Same defect was seen in Pisa/Majapahit/
    // Titanic, so the preset fix travels with them.
    // F-01 exact (rulebook §3.2 / RULEBOOK-VISUAL-DRAFT F-01): golden shade
    // [0.32,0.22,0.20] + lift [0.10,0.07,0.05] — warm dark brown, B/R = 0.625,
    // so shaded rock / the white tower read warm, never lavender (t22/t32.5).
    // D2 (L 07:07 kontras, koreksi atas F-01): HUE F-01 DIPERTAHANKAN (shade
    // B/R 0.14/0.24 = 0.58, masih ≤0.65; lift B/R 0.5) tapi LEVEL diturunkan —
    // shade [0.32,0.22,0.20]->[0.24,0.16,0.14], lift->[0.05,0.035,0.025]:
    // di f498/f584 SELURUH frame adalah sisi teduh (az 6° = backlight), dan
    // shade 0.32 + lift 0.10 mengangkat semua permukaan ke midtone yang sama
    // (lum_std 35, P5-P95 106-128). Key (lit) dinaikkan 1.5->1.9 agar sisi
    // terang benar-benar terang. Bila koordinator mau kembali ke F-01 murni,
    // revert dua angka ini saja.
    // D2 r3 (3 Des, KOREKSI ARAH — f498 r2 MEMBUKTIKAN potongan di atas SALAH
    // untuk backlight): di sisi teduh, shade adalah SATU-SATUNYA pengali
    // albedo yang terlihat kamera (lit hanya menyinari sisi jauh); shade
    // 0.24 + lift 0.05 justru MEMATIKAN sisi kamera (f498 r2: P95 147->130,
    // P5-P95 128->108, lum_mean 47,1). Shade DINAIKKAN ke [0.30,0.21,0.19]
    // (B/R 0.63 ≤ 0.65, hue tetap): level sisi teduh naik SEKALIGUS Δ tekstur
    // (Δalbedo rockHD ~60 x 0.30 ≈ 18/255, vs r2 14, v1 3,5). Lift TETAP
    // rendah (lantai tetap dalam). Bila koordinator mau F-01 murni, revert
    // shade ke [0.32,0.22,0.20] + lift ke [0.10,0.07,0.05].
    lit: [1.9, 0.86, 0.30], shade: [0.30, 0.21, 0.19], lift: [0.05, 0.035, 0.025], lambert: 0.35, sideK: 0.82, term: 0.07,
    charTint: [1.0, 0.78, 0.56], charShade: 0.80, charGrad: 0.12, bodyGrad: 0.28, sideTint: [0.96, 0.83, 0.68],
    blob: [0.78, 0.70, 0.60], actorShadow: true,
    top: "#6a4f8c", hor: "#ffd08a", skyCurve: [0.05, 0.6, 1.0], fog: "#efb489", fogNear: 50, fogFar: 380, sunDisc: "#ffcf9e",
    sunCol: "#ffab5e", sunI: 6.5, sky: "#d8b0b8", ground: "#8a6a60", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03,
  },
  // ---- checklist #7 (v3): night / storm / dusk / indoor ----
  // hemiI/sunI are authored for the world.ts night dimming (x0.45 hemi, x0.22
  // sun on night shots). P7 FIX1 (R1 verdict §8.3): the old night values
  // (hemi 0.55*0.45 = 0.25, sun 3.2*0.22 = 0.70) reproduced the v2 look L
  // rejected as too dark — jreng R1: 1/62 PASS, lum_mean 15-70 vs bar >=120.
  // Re-fit (starting values, to be PROVEN by Tahap 0.5 stills, not final):
  // hemi 0.9*0.45 = 0.41, sun 4.5*0.22 = 0.99; toon lit/shade/lift lifted
  // so faces/berg read as moonlit blue, not black. Storm/dusk untouched.
  night: {
    az: 210, el: 35,
    lit: [0.75, 0.82, 1.0], shade: [0.22, 0.26, 0.38], lift: [0.05, 0.06, 0.09], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [0.85, 0.9, 1.05], charShade: 0.85, charGrad: 0.09, bodyGrad: 0.24, sideTint: [0.85, 0.88, 0.98],
    blob: [0.2, 0.22, 0.3], actorShadow: false,
    top: "#0a1226", hor: "#1e3a66", skyCurve: [0.0, 0.5, 0.6], fog: "#101c33", fogNear: 40, fogFar: 380, sunDisc: "#000000",
    sunCol: "#a8c0e8", sunI: 4.5, sky: "#8fa8d8", ground: "#0a1424", hemiI: 0.9,
    bias: -0.00025, normalBias: 0.015,
  },
  storm: {
    az: 250, el: 20,
    lit: [0.4, 0.48, 0.68], shade: [0.07, 0.09, 0.16], lift: [0.015, 0.02, 0.035], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [0.8, 0.86, 1.0], charShade: 0.7, charGrad: 0.09, bodyGrad: 0.24, sideTint: [0.8, 0.84, 0.95],
    blob: [0.16, 0.18, 0.26], actorShadow: false,
    top: "#02040a", hor: "#0e1e38", skyCurve: [0.0, 0.5, 0.6], fog: "#0a101c", fogNear: 25, fogFar: 220, sunDisc: "#000000",
    sunCol: "#8fa8d8", sunI: 2.4, sky: "#7a90b8", ground: "#080e1a", hemiI: 0.4,
    bias: -0.00025, normalBias: 0.015,
  },
  dusk: {
    az: 90, el: 5,
    lit: [1.1, 0.62, 0.55], shade: [0.22, 0.16, 0.24], lift: [0.05, 0.035, 0.05], lambert: 0.35, sideK: 0.82, term: 0.1,
    charTint: [1.0, 0.85, 0.9], charShade: 0.78, charGrad: 0.12, bodyGrad: 0.28, sideTint: [0.95, 0.85, 0.88],
    blob: [0.4, 0.34, 0.4], actorShadow: false,
    top: "#2a1a3a", hor: "#c07a5a", skyCurve: [0.05, 0.6, 1.0], fog: "#241a30", fogNear: 40, fogFar: 380, sunDisc: "#ff9a6a",
    sunCol: "#ff9a6a", sunI: 3.5, sky: "#a88aa8", ground: "#3a2a3a", hemiI: 0.6,
    bias: -0.0004, normalBias: 0.02,
  },
  indoor: {
    az: 120, el: 30,
    lit: [1.3, 1.05, 0.75], shade: [0.28, 0.22, 0.16], lift: [0.06, 0.05, 0.035], lambert: 0.4, sideK: 0.82, term: 0.15,
    charTint: [1.0, 0.9, 0.78], charShade: 0.8, charGrad: 0.12, bodyGrad: 0.28, sideTint: [0.95, 0.88, 0.75],
    blob: [0.5, 0.45, 0.4], actorShadow: true,
    top: "#1a1410", hor: "#3a2a1e", skyCurve: [0.0, 0.5, 0.6], fog: "#14100c", fogNear: 8, fogFar: 60, sunDisc: "#000000",
    sunCol: "#ffcf8a", sunI: 4.5, sky: "#ffdfae", ground: "#1a1410", hemiI: 1.0,
    bias: -0.00025, normalBias: 0.015,
  },
};

/** world-only look per light (sky stops by elevation in degrees, river colours, cloud palette). All colours are
 *  ON-SCREEN targets under the current PBR-Neutral tone map; world.ts pre-inverts the tone map (shade.ts untone). */
export type WorldLook = {
  sky: { c: string[]; e: number[] };                         // 5 stops: c[i] at elevation e[i] (deg), smoothstep between
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3;                                                 // shade.ts uBounce: albedo x bounce on shaded faces turned to the lens
  sat: number;                                                // shade.ts uSat: world albedo saturation (1 = as painted)
  cloud: { lit: string; mid: string; shade: string };
};
export const LOOK: Record<"day" | "golden" | "night" | "storm" | "dusk" | "indoor", WorldLook> = {
  day: {
    // depth.md 2.2: horizon #9fb6e6 just above the skyline, upper sky #5e93d9 at ~20 deg (grade: frame top #5997e2)
    // D2: horizon lebih terang + zenit lebih dalam (langit f268 datar: P5-P95
    // langit saja ~40 level; sebaran stop ini memperlebar rentang langit).
    sky: { c: ["#cfe0f7", "#a8c6ee", "#6a9fe0", "#4a86d8", "#2a5fb8"], e: [0, 3, 8, 16, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#d8def2", shade: "#aab4dd" }, // D2: underside lebih dalam (dulu #c3cbe9, nyaris seputih mid)
    bounce: [0, 0, 0],
    sat: 1.08,
  },
  golden: {
    // sunset, not dusk: #ffd08a horizon, peach/orange through ~10 deg, warm rose at 20, muted warm mauve only near the top
    // (the golden grade adds ~+11/255 blue to shadows/mids, so these lean warm)
    // D2: zenit golden lebih dalam (#8a6f8a->#6b5570) — langit golden f584
    // menumpuk di midtone; horizon terang dipertahankan.
    sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#b87a86", "#6b5570"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#b08a70" }, // D5b: shade #a98fc4 -> #b08a70 — fringe ungu awan (lihat CLOUD_GOLD paint.ts)
    bounce: [0.05, 0.025, 0.01], // D2: bounce golden 0.10->0.05 — bounce mengangkat sisi teduh yang menghadap lensa (kerucut f584) ke midtone; hue hangat dipertahankan
    sat: 1.1,
  },
  // ---- checklist #7 (v3) ----
  night: {
    // the old world.ts NIGHT_SKY stops, now a shared preset (shots 1/3b/4/6/7a)
    // P7 FIX1 (R1 verdict §8.3): re-fit — horizon #14294e->#1e3a66, water
    // near #0a2036->#123350, mid #0d2a4a->#17456e, crest #3a6a8a->#5a8ab0.
    // Still reads as night (moonlit blue); the old stops crushed to black.
    sky: { c: ["#0a1226", "#0e1a33", "#1e3a66", "#16294d", "#060a18"], e: [0, 3, 8, 16, 40] },
    water: { near: "#123350", mid: "#17456e", far: "#081426", crest: "#5a8ab0", trough: "#040a14", glint: "#cfe0ff", shade: [0.3, 0.36, 0.5] },
    cloud: { lit: "#2a3a55", mid: "#1a2638", shade: "#0d1526" },
    bounce: [0, 0, 0],
    sat: 1.0,
  },
  storm: {
    // S7b: the sinking — darker + colder than night, fog closes in (25/220)
    sky: { c: ["#02040a", "#050a16", "#0e1e38", "#0a1428", "#02030a"], e: [0, 3, 8, 16, 40] },
    water: { near: "#081a2e", mid: "#0a2438", far: "#050d1a", crest: "#2a5a7a", trough: "#03080f", glint: "#9ab8d8", shade: [0.26, 0.32, 0.46] },
    cloud: { lit: "#1e2c44", mid: "#121c2e", shade: "#080e18" },
    bounce: [0, 0, 0],
    sat: 0.95,
  },
  dusk: {
    // S7c: pre-dawn — mauve sky, thin orange horizon band (the rocket's
    // afterglow fading), sea picking up the horizon warmth
    sky: { c: ["#3a2a4a", "#5a3a5a", "#8a5a6a", "#c07a5a", "#2a1a3a"], e: [0, 3, 8, 16, 40] },
    water: { near: "#2a2438", mid: "#3a2a4a", far: "#c07a5a", crest: "#d8a088", trough: "#14101e", glint: "#ffd0a0", shade: [0.4, 0.38, 0.5] },
    cloud: { lit: "#e8a088", mid: "#a06a7a", shade: "#4a3048" },
    bounce: [0.03, 0.015, 0.02],
    sat: 1.05,
  },
  indoor: {
    // S3a/S5b/S8: the room — the sky is never really seen (walls block it),
    // but the stops stay dark-warm so any gap reads as night, not day
    sky: { c: ["#14100c", "#1a1410", "#241a12", "#1a1410", "#0d0a08"], e: [0, 3, 8, 16, 40] },
    water: { near: "#0d0a08", mid: "#14100c", far: "#1a1410", crest: "#2a2018", trough: "#080604", glint: "#ffcf8a", shade: [0.3, 0.28, 0.25] },
    cloud: { lit: "#2a2018", mid: "#1a1410", shade: "#0d0a08" },
    bounce: [0.04, 0.03, 0.02],
    sat: 1.0,
  },
};
