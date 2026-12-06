// Titanic in the North Atlantic as one three.js scene: night sea + moon + stars,
// the ship (procedural: hull, 4 funnels, 2 masts, lit portholes) that heels,
// pitches and breaks in two, the compartment cutaway (shots 5 + 8, the latter
// with the glowing spillover over the bulkhead tops), the radio room, icebergs,
// lifeboats (Kenney canoes), the rescue ship Carpathia, and the wreck on the
// seabed. update(id, f, camera) poses everything for shot `id` at frame f.
// Shot order is v2, RETIME TIGOR 5 Des 2026 (NASKAH-07-TITANIC-V2.md): 1 lookout close-up, 2 dock,
// 3 radio+ice, 4 lookout+collision, 5 cutaway (5 flooded), 6 lifeboats,
// 7 break+sink, 8 spillover diagram, 9 wreck, 10 sunrise+Carpathia.
// Night is a per-shot override (dark sky stops + dimmed rig + moon/stars),
// same pattern as Krakatau's ash-sky override — the bridge only has
// "day" | "golden" presets, so SHOTS keep those and world.ts darkens the night
// ones. update() is a pure function of (id, f).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { V, lam, Kit, kitClone } from "../bridge/build";
import { ctex, stoneHD, cloudHD, rep } from "../bridge/paint";
import { LIGHTS, LOOK, LightPreset } from "../bridge/lights";
import { TONE, CHAR, untone } from "../bridge/shade";
import { NOINK, noInkFallback } from "../bridge/ink";
import { Pool, Actor, Fx, titanicStage } from "./cast";
import { FPS, SHOTS, camAt, listAt, pitchAt, sinkAt, sternPitchAt, sternSinkAt, floodAt, spillAt, iceDriftAt, rocketAt, boatDriftAt, BREAK_T, smooth, V3, ShotDef, lightAt, type Light } from "./story";

const KENNEY = ["canoe", "lantern", "cart", "tree_oak", "tree_default", "tree_cone", "plant_bushDetailed", "plant_bush"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    kitP = Promise.all(KENNEY.map((n) => loader.loadAsync(staticFile(`bridge/kenney/${n}.glb`)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const)))
      .then((list) => Object.fromEntries(list.filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit);
  }
  return kitP;
};

const clamp01 = (x: number) => Math.max(0, Math.min(1, x)); // v3: dipakai update() (aliran tuangan, davit, dll)

const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});

/** P0-4 (PANDUAN-MIRIP-REFERENSI §3.4): tekstur laut — permukaan besar jangan
 * flat color. Noise halus (±4-5% lightness) + guratan ombak samar di atas warna
 * dasar laut; diulang 24×24 di atas bidang 800×800 (tiap tile ~33 m,
 * guratan ~1-2 m).
 * P7 FIX4 (F2-4, staging-07: lum malam 35-81 vs bar 120 — PALET, bukan lampu):
 * dasar #0e2f52→#24486e + streak/noise dikuatkan — laut adalah 40-60% frame
 * malam, jadi albedo laut adalah tuas lum terbesar (hemi/sun sudah 2 ronde
 * gagal). Tetap biru malam, bukan biru siang. */
const seaTex = () => ctex("seaTitanicTex", 256, 256, (g, r) => {
  g.fillStyle = "#33618c"; g.fillRect(0, 0, 256, 256); // P7 FIX7 (jreng palet): dasar #24486e→#2e587e (iterasi 1) →#33618c (iterasi 2: laut-dalam-teduh f1715/f2340 masih penahan lum — laut 25% frame, lum ~60)
  for (let i = 0; i < 1200; i++) {
    const x = r() * 256, y = r() * 256, s = 1 + r() * 5;
    g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)";
    g.fillRect(x, y, s, s);
  }
  g.strokeStyle = "rgba(180,210,240,0.10)"; g.lineWidth = 1.5;
  for (let i = 0; i < 28; i++) {
    const x = r() * 256, y = r() * 256, len = 20 + r() * 50;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y + (r() - 0.5) * 6); g.stroke();
  }
  // P7 FIX7 (jreng palet, colorful): kilau hangat matahari di air — laut
  // biru-datar menekan colorful; streak hangat menambah sebaran hue (yb).
  g.strokeStyle = "rgba(255,200,120,0.07)"; g.lineWidth = 1.5;
  for (let i = 0; i < 10; i++) {
    const x = r() * 256, y = r() * 256, len = 15 + r() * 30;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y + (r() - 0.5) * 4); g.stroke();
  }
});

// P7 FIX2 (F2-12): tekstur laut fajar — dasar emas #a86428 + garis cahaya
// (streaks) dari arah matahari terbit, agar laut S10 (fajar) memantulkan
// matahari, bukan hitam pekat (firsthand f2340: laut 40% bawah hitam).
const seaTexGolden = () => ctex("seaTitanicGoldenTex", 256, 256, (g, r) => {
  g.fillStyle = "#a86428"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1200; i++) {
    const x = r() * 256, y = r() * 256, s = 1 + r() * 5;
    g.fillStyle = r() < 0.5 ? "rgba(255,220,150,0.05)" : "rgba(60,20,0,0.06)";
    g.fillRect(x, y, s, s);
  }
  g.strokeStyle = "rgba(255,200,120,0.08)"; g.lineWidth = 1.5;
  for (let i = 0; i < 28; i++) {
    const x = r() * 256, y = r() * 256, len = 20 + r() * 50;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y + (r() - 0.5) * 6); g.stroke();
  }
});

// P7 F1 (H10, port p5-pompeii-v3): pelat teks diegetik — tekstur canvas
// 512x256 (rasio 2:1), bg krem/gelap + fg terang/gelap, huruf kapital tebal
// yang mengecil otomatis bila terlalu lebar. Dipakai untuk nama kapal di
// lambung (TITANIC / CARPATHIA), papan dermaga (SOUTHAMPTON + 1912), pelat
// model (16 KOMPARTEMEN), pelat ekspedisi (1985). Teks yang hidup di dunia,
// BUKAN overlay — sintesis studi Cashiers/Katanya (P7).
const makeTextPlate = (key: string, lines: string[], w: number, h: number, bg = "#e8dcc0", fg = "#2a2018", lit = false) => {
  const tex = ctex(key, 512, 256, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, 512, 256);
    g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(14, 14, 484, 228);
    g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
    const n = lines.length;
    const size = n === 1 ? 76 : 58;
    g.font = `bold ${size}px sans-serif`;
    const tw = Math.max(...lines.map((s) => g.measureText(s).width));
    if (tw > 440) g.font = `bold ${Math.floor(size * 440 / tw)}px sans-serif`;
    lines.forEach((s, i) => g.fillText(s, 256, n === 1 ? 128 : 82 + i * 92));
  });
  // lit = true: Lambert (cahaya menyapu terlihat di permukaan) — koran UNSINKABLE (H-V3-10)
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit ? new THREE.MeshLambertMaterial({ map: tex }) : new THREE.MeshBasicMaterial({ map: tex }));
};

// night sky stops moved to lights.ts LOOK.night (checklist #7 — the night
// preset carries them now; world.ts uses K.sky.c for every preset).
// dawn sky for the Carpathia shots is the golden preset; the wreck (shot 9)
// gets the night sky plus a darker seabed fog below.

type Mats = Record<string, THREE.Material>;

/** One ocean liner, built as two halves (bow + stern) so it can break in two.
 *  Axis: bow +X, waterline y=0, deck y=5, funnels top y=20, masts y=26. */
const buildShip = (M: Mats, opts: { funnels: number; len: number; hull: string; deck: string; funnel: string; name?: string }): { group: THREE.Group; bow: THREE.Group; stern: THREE.Group; winMat: THREE.MeshBasicMaterial } => {
  const len = opts.len, half = len / 2;
  const group = new THREE.Group();
  const bow = new THREE.Group();
  const stern = new THREE.Group();
  const hullMat = lam(`hull${opts.funnels}${len}`, () => ({ color: opts.hull }));
  const deckMat = lam(`deck${opts.funnels}${len}`, () => ({ color: opts.deck }));
  const funnelMat = lam(`funnel${opts.funnels}${len}`, () => ({ color: opts.funnel }));
  const blackMat = lam(`black${opts.funnels}${len}`, () => ({ color: "#1b1f27" })); // P7 FIX7 (jreng palet): hitam pekat → abu-hitam (puncak cerobong f410, tiang sarang)
  const winMat = new THREE.MeshBasicMaterial({ color: "#ffd98a" });
  const winDark = new THREE.MeshBasicMaterial({ color: "#2a2f3a" });
  const split = 2; // break point, just forward of midship (funnel 3 stays with the bow)
  // ---- bow half: hull front + bow cone + fore superstructure + 2 fore funnels + fore mast
  {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(half + split, 7, 9), hullMat);
    hull.position.set((half + split) / 2 - split, 1.5, 0); hull.castShadow = true; bow.add(hull);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(4.5, 14, 12), hullMat);
    nose.rotation.z = -Math.PI / 2; nose.scale.set(0.78, 1, 1); // flatten world-Y: 9 wide x 7 tall, matches the hull
    nose.position.set(half + 7, 1.5, 0); nose.castShadow = true; bow.add(nose);
    const deck1 = new THREE.Mesh(new THREE.BoxGeometry(half - 6, 2.5, 7.5), deckMat);
    deck1.position.set(half / 2, 6.2, 0); deck1.castShadow = true; bow.add(deck1);
    const deck2 = new THREE.Mesh(new THREE.BoxGeometry(half - 14, 2.5, 6.5), deckMat);
    deck2.position.set(half / 2 - 2, 8.6, 0); deck2.castShadow = true; bow.add(deck2);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(8, 2, 7), deckMat);
    bridge.position.set(half - 12, 10.8, 0); bridge.castShadow = true; bow.add(bridge);
    const bridgeWin = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.8, 7.2), winDark);
    bridgeWin.position.set(half - 12, 11.4, 0); bow.add(bridgeWin);
    // funnels 3-4 (counting from the bow) belong to the bow half
    const fxs = opts.funnels === 4 ? [6, 16] : opts.funnels === 2 ? [8] : [];
    for (const fx of fxs) {
      const f = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.7, 9, 14), funnelMat);
      f.position.set(fx, 14.35, 0); f.castShadow = true; bow.add(f); // P7 R2: alas 10,0→9,85 = tepat di atas deck2 (9,85), bukan melayang 0,15
      const top = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.65, 2, 14), blackMat);
      top.position.set(fx, 17.85, 0); bow.add(top);
    }
    const mastH = opts.funnels === 4 ? 19 : 17; // v3: tiang Titanic 19 (puncak 24) — lengan lonceng H-V3-2 di y 23,5 menempel tiang; Carpathia tetap 17
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, mastH, 8), blackMat);
    mast.position.set(half - 8, 5 + mastH / 2, 0); bow.add(mast); // P7 R2: tiang dipanjangkan 16→17 (puncak 21→22) agar masuk ke sarang yang diturunkan ke 21,6
    const nest = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.5, 10), blackMat);
    nest.position.set(half - 8, 21.6, 0); bow.add(nest); // P7 R2: sarang 22→21,6 — lantai sarang kini 21,35, DI BAWAH kaki pengintai (21,5); v2 kaki menggantung di bawah sarang, terlihat dari S1a/S4a (f5/f530 GAGAL)
    // P7 F1 (H10): diegetic ship name on the bow hull side (white on the dark
    // hull — authentic 1912, names were painted on the bow). x = half-5 keeps
    // it on the hull box for any length. P7 R2: y 2,5→1,2 — di y=2,5 pelat
    // menutupi jendela kapal (porthole di x=29, z=4,56 menonjol 0,055 DI DEPAN
    // pelat) sehingga terbaca "TANIC" (f660/f720) / "CARPAT[A]" (f2020); di
    // y=1,2 pelat di bawah baris jendela bawah (2,5) dan di atas garis air.
    if (opts.name) {
      const plate = makeTextPlate(`plate${opts.name}`, [opts.name], opts.name.length > 8 ? 4.2 : 3.6, 0.9, opts.hull, "#f5f0e6");
      plate.position.set(half - 5, 1.2, 4.58); bow.add(plate);
    }
  }
  // ---- stern half: hull rear + rounded stern + aft superstructure + funnels 1-2 + aft mast
  {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(half - split, 7, 9), hullMat);
    hull.position.set((-half - split) / 2, 1.5, 0); // spans [-half, -split]
    hull.castShadow = true; stern.add(hull);
    const tail = new THREE.Mesh(new THREE.SphereGeometry(4.5, 14, 10), hullMat);
    tail.scale.set(1.4, 0.78, 1); tail.position.set(-half, 1.5, 0); tail.castShadow = true; stern.add(tail);
    const deck1 = new THREE.Mesh(new THREE.BoxGeometry(half - 8, 2.5, 7.5), deckMat);
    deck1.position.set(-half / 2 - 2, 6.2, 0); deck1.castShadow = true; stern.add(deck1);
    const deck2 = new THREE.Mesh(new THREE.BoxGeometry(half - 2, 2.5, 6.5), deckMat); // P7 R3: lebar half-8→half-2 + posisi -half/2-2→-half/2-1 — KOREKSI hitung R2: deck2 R2 (-33..-6) TIDAK mencakup cerobong buritan x=-4 (2 satuan di luar tepi -6) sehingga cerobong itu TETAP melayang di f470/f1010/f1090/f1175 R2. Kini -35..-2 (Titanic) / -25..-2 (Carpathia) — tepi kanan rata dengan garis patah (x=-2), alas cerobong x=-4 (-5,7..-2,3) tercakup penuh
    deck2.position.set(-half / 2 - 1, 8.6, 0); deck2.castShadow = true; stern.add(deck2);
    const fxs = opts.funnels === 4 ? [-14, -4] : opts.funnels === 2 ? [-8] : [];
    for (const fx of fxs) {
      const f = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.7, 9, 14), funnelMat);
      f.position.set(fx, 14.35, 0); f.castShadow = true; stern.add(f); // P7 R2: alas 9,85 (ikut cerobong haluan)
      const top = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.65, 2, 14), blackMat);
      top.position.set(fx, 17.85, 0); stern.add(top);
    }
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 14, 8), blackMat);
    mast.position.set(-half + 8, 12, 0); stern.add(mast);
  }
  // ---- lit portholes along both sides (both halves carry their own rows)
  for (const [grp, x0, x1] of [[bow, -split, half], [stern, -half, -split]] as const) {
    for (let x = x0 + 3; x < x1 - 2; x += 4) {
      for (const [y, z] of [[2.5, 4.56], [2.5, -4.56], [4.0, 4.56], [4.0, -4.56]] as const) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.15), winMat);
        w.position.set(x, y, z); (grp as THREE.Group).add(w);
      }
    }
  }
  group.add(bow, stern);
  return { group, bow, stern, winMat }; // v3: winMat dikembalikan agar update() bisa meredupkan jendela saat kapal tenggelam (S7b)
};

export class TitanicWorld {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private moonDisc: THREE.Sprite;
  private stars: THREE.Points;
  private sunCache = new Map<string, THREE.Vector3>();
  private cloudMaps: Record<Light, THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private ship: { group: THREE.Group; bow: THREE.Group; stern: THREE.Group; winMat: THREE.MeshBasicMaterial | null } = { group: new THREE.Group(), bow: new THREE.Group(), stern: new THREE.Group(), winMat: null };
  private carpathia = { group: new THREE.Group(), bow: new THREE.Group(), stern: new THREE.Group() };
  private sea: THREE.Mesh;
  private seaBase: Float32Array;
  private cutaway = new THREE.Group();
  private floodCells: THREE.Mesh[] = [];
  private spill = new THREE.Group();
  private spillArc: THREE.Mesh[] = []; // P7 FIX1: busur lengkung (8 segmen) ganti A/B+cap — lihat konstruktor
  private spillDrops: THREE.Mesh[] = []; // P7 FIX1: tetesan air di bawah ujung busur
  private spillCell: THREE.Mesh;
  private waterMat: THREE.MeshBasicMaterial;
  private waterGlow: THREE.MeshBasicMaterial;
  private radioRoom = new THREE.Group();
  private lever: THREE.Mesh;
  private icebergs: THREE.Group[] = [];
  private iceChunks: THREE.Mesh[] = [];
  private boats: THREE.Object3D[] = [];
  private boatBase: [number, number][] = [];
  private wreck = new THREE.Group();
  private snowPts: THREE.Points;
  private snowBase: Float32Array;
  private seabed: THREE.Mesh;
  private rocket: THREE.Mesh;
  private rocketLight: THREE.PointLight;
  private wreckLight: THREE.PointLight;
  // ---- v3 (H-V3): helper + aset baru ----
  private shipWinMat: THREE.MeshBasicMaterial | null = null; // jendela Titanic (peredupan S7b saat tenggelam)
  private bell: THREE.Group | null = null; // H-V3-2 lonceng + tali (child of ship.bow, ayun saat S4a)
  private engineRoom = new THREE.Group(); // H-V3-3 ruang mesin (id 5, f<999)
  private engineWater: THREE.Mesh | null = null; // air naik di ruang mesin
  private modelRoom = new THREE.Group(); // H-V3-4 meja + ruang model (id 5 f>=999 + id 8)
  private pourStream: THREE.Mesh | null = null; // H-V3-5 aliran tuangan ceret -> meja (id 8)
  private seaMapNight: THREE.Texture | null = null; // P7 FIX2 (F2-12): peta laut malam (asli)
  private seaMapGolden: THREE.Texture | null = null; // P7 FIX2 (F2-12): peta laut fajar (emas)
  private seaGolden = false; // P7 FIX2 (F2-12): peta laut yang sedang aktif
  private glass = new THREE.Group(); // H-V3-6 gelas es batu di meja samping (id 8)
  private bucket: THREE.Mesh | null = null; // H-V3-7 ember penimba (child of boats[2])
  private davitBoat: THREE.Object3D | null = null; // H-V3-8 sekoci davit turun (child of ship.stern, id 6)
  private davitGroup = new THREE.Group(); // lengan davit + tali (id 6)
  private davitRopes: THREE.Mesh[] = []; // tali davit (panjang diupdate per frame mengikuti sekoci turun)
  private cockpit = new THREE.Group(); // H-V3-9 kokpit kapal selam (id 9, f<2076)
  private cockpitCone: THREE.Mesh | null = null; // kerucut cahaya sapuan (animasi di update)
  private sub: THREE.Group | null = null; // badan kapal selam luar (disembunyikan di S9a — mengintrusi kokpit; tampil S9b/S9b2)
  private newspaper: THREE.Mesh | null = null; // H-V3-10 koran UNSINKABLE (id 9, f>=2076)
  private gangplank = new THREE.Group(); // H-V3-11 gangplank + koper (id 2)
  private plate30m: THREE.Mesh | null = null; // pelat diegetik "30 METER" (id 1, f70-150)
  private bowFoam: THREE.Group | null = null; // P7 FIX1: buih haluan membelah air (id 3, S3b2 f610-677)
  private plate5komp: THREE.Mesh | null = null; // pelat diegetik "5 KOMPARTEMEN" (id 5, f1010-1066)
  private plate1178: THREE.Mesh | null = null; // pelat diegetik "KAPASITAS 1.178" (id 6, f1220-1308)
  private radioWallPapers: THREE.Mesh[] = []; // 7 kertas dinding radio (ke-7 muncul f>=530)
  private radioDeskPapers: THREE.Mesh[] = []; // 4 kertas meja (satu hilang f>=530)
  private radioDeskLetter: THREE.Mesh | null = null; // P7 FIX1: surat utusan mendarat di meja (f>=538)
  private floes: THREE.Group[] = []; // es kecil ladang es (id 3b2 + 4)
  private nestLight: THREE.PointLight | null = null; // H-V3-13 lentera sarang
  private boatLight: THREE.PointLight | null = null; // H-V3-13 lentera sekoci 2
  private radioLight: THREE.PointLight | null = null; // H-V3-13 lampu radio
  private furnaceLight: THREE.PointLight | null = null; // H-V3-13 tungku oranye
  private tableLight: THREE.PointLight | null = null; // H-V3-13 lampu meja model
  private panelLight: THREE.PointLight | null = null; // H-V3-13 panel instrumen kokpit
  private cockpitLampGroup: THREE.Group | null = null; // P7 FIX9 (M2): lampu kokpit pendulum (poros langit-langit)
  private breakLight: THREE.PointLight | null = null; // P7 FIX9 (B2): wash merah di titik patah (0,12,0) — TERBUKTI no-op (kapal tenggelam menjauhi lampu); dipertahankan (harmless), tuas andal = breakGlow + burstBreak
  private breakGlow: THREE.Mesh | null = null; // P7 FIX9 (B2, f1493): celah merah MENYALA di titik patah — bidang Basic (TERLIHAT langsung, tak tergantung falloff/oklusi fx); mengikuti burst roket + sink kapal
  private sunGlitter: THREE.Group | null = null; // P7 FIX9 (M8): kilau matahari di laut fajar (id 10)
  private dock = new THREE.Group();
  private smoke: THREE.Mesh[] = [];
  private smokeMat: THREE.MeshBasicMaterial;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(kit: Kit) {
    const R = this.root, M: Mats = {};
    // ---- sky + light ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    // the moon reuses the disc texture, pale + smaller, for night shots
    this.moonDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(1.0, 1.05, 1.25), fog: false, depthWrite: false, transparent: true, opacity: 1.0 })); // P7 FIX2 (F2-4): bulan lebih terang (0,85/0,9/1,1→1,0/1,05/1,25; opacity 0,95→1,0) + diameter 2,6°→3,4° (lihat update())
    this.moonDisc.renderOrder = -0.5; this.moonDisc.frustumCulled = false; this.moonDisc.layers.set(NOINK); R.add(this.moonDisc);
    // stars: 400 points on the upper dome, night only
    {
      const n = 400, pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const a = (i * 2.39996) % (Math.PI * 2), el = 0.12 + ((i * 0.731) % 1) * 1.35, r = 950;
        pos[i * 3] = Math.cos(a) * Math.cos(el) * r;
        pos[i * 3 + 1] = Math.sin(el) * r;
        pos[i * 3 + 2] = Math.sin(a) * Math.cos(el) * r;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      this.stars = new THREE.Points(g, new THREE.PointsMaterial({ color: "#dfe8ff", size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.9 }));
      this.stars.frustumCulled = false; this.stars.layers.set(NOINK); R.add(this.stars);
    }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    // checklist #7: cloud maps for all six presets (night/storm/indoor reuse
    // the day maps — they are dimmed to 0.16 at night anyway; dusk reuses golden)
    this.cloudMaps = {
      day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)),
      golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)),
      night: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.night.cloud)),
      storm: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.storm.cloud)),
      dusk: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.dusk.cloud)),
      indoor: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.indoor.cloud)),
    };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- materials ----
    M.sea = lam("seaTitanic", () => ({ color: "#ffffff", map: rep(seaTex(), 24, 24) })); // P7 R3 (P0-4 §3.4): tekstur noise halus di atas #0e2f52 (dulu flat color) — warna unik/frame naik, laut tetap gelap
    // P7 FIX2 (F2-12): simpan kedua peta laut (malam + fajar) — ditukar di update() saat preset golden.
    this.seaMapNight = (M.sea as THREE.MeshLambertMaterial).map ?? null;
    this.seaMapGolden = rep(seaTexGolden(), 24, 24);
    M.seaNight = lam("seaTitanicNight", () => ({ color: "#081426" }));
    M.ice = lam("iceTitanic", () => ({ color: "#dfeaf2", flatShading: true }));
    M.iceBlue = lam("iceBlueTitanic", () => ({ color: "#a8c8de", flatShading: true }));
    M.wood = lam("woodTitanic", () => ({ map: stoneHD("woodTitanic", ["#9a7a52", "#8d6d46", "#a6845c", "#8a5f43"], "#6d5230") })); // P7 FIX7 (jreng palet): kayu +12% + nada merah (dek S2 f325, meja model f1715)
    M.iron = lam("ironTitanic", () => ({ color: "#3d414c" }));
    M.dark = lam("darkTitanic", () => ({ color: "#38322b" })); // P7 FIX7 (jreng palet): plafon/lantai gelap (f940, f1715)
    M.wall = lam("wallTitanic", () => ({ color: "#e8ddc4" }));
    M.quay = lam("quayTitanic", () => ({ map: stoneHD("quayTitanic", ["#9a938a", "#8a837a", "#a89f94", "#7d766d"], "#5d564e") }));
    // P7 FIX1 (R1 verdict §8.2/§8.6): air banjir DULU flat #1e6fb8 polos —
    // S5b2water f1080: lum_std 4,4 / P5-P95 11 (VOID biru datar 100% frame).
    // Kini tekstur canvas: garis permukaan terang + streak vertikal +
    // gelembung + blotch gelap, supaya muka air punya variasi (lum_std naik).
    // Dipakai sel banjir + air ruang mesin (keduanya butuh permukaan terbaca).
    const floodTex = ctex("floodWaterTitanic", 256, 256, (g) => {
      g.fillStyle = "#1e6fb8"; g.fillRect(0, 0, 256, 256);
      // blotch gelap (kedalaman)
      for (let i = 0; i < 14; i++) {
        g.fillStyle = `rgba(8, 42, 84, ${0.25 + (i % 3) * 0.12})`;
        g.beginPath(); g.ellipse(20 + (i * 37) % 220, 30 + (i * 53) % 200, 18 + (i % 4) * 9, 12 + (i % 3) * 7, 0, 0, Math.PI * 2); g.fill();
      }
      // streak vertikal terang (aliran)
      for (let i = 0; i < 18; i++) {
        g.fillStyle = `rgba(125, 223, 232, ${0.18 + (i % 4) * 0.07})`;
        g.fillRect(8 + (i * 29) % 240, 0, 3 + (i % 3), 256);
      }
      // gelembung
      for (let i = 0; i < 26; i++) {
        g.fillStyle = `rgba(207, 224, 255, ${0.35 + (i % 3) * 0.15})`;
        g.beginPath(); g.arc(12 + (i * 41) % 232, 16 + (i * 67) % 224, 2.5 + (i % 3), 0, Math.PI * 2); g.fill();
      }
      // garis permukaan terang (atas muka air)
      g.fillStyle = "#bfe8f2"; g.fillRect(0, 0, 256, 7);
      g.fillStyle = "rgba(125, 223, 232, 0.55)"; g.fillRect(0, 7, 256, 5);
    });
    const waterMat = new THREE.MeshBasicMaterial({ map: floodTex, transparent: true, opacity: 0.9 });
    M.water = waterMat; this.waterMat = waterMat;
    // glowing blue for the shot-8 spillover (colour >1 trips the bloom pass,
    // same trick as Krakatau's magma: new THREE.Color(4.0, 3.0, 1.2))
    const waterGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 1.05, 2.3), transparent: true, opacity: 0.9 });
    M.waterGlow = waterGlow; this.waterGlow = waterGlow;
    M.cellDry = lam("cellDryTitanic", () => ({ color: "#c9b98a" }));
    M.cellWall = lam("cellWallTitanic", () => ({ color: "#4a4640" }));
    M.seabed = lam("seabedTitanic", () => ({ color: "#0a1420" }));

    // ---- sea: big segmented plane, gentle swell always, heave while sinking ----
    const seaG = new THREE.PlaneGeometry(800, 800, 80, 80); seaG.rotateX(-Math.PI / 2);
    this.seaBase = (seaG.attributes.position.array as Float32Array).slice();
    this.sea = new THREE.Mesh(seaG, M.sea);
    this.sea.position.y = -0.6; this.sea.receiveShadow = true; R.add(this.sea);

    // ---- Titanic (4 funnels, 70 m) + Carpathia (2 funnels, 50 m) ----
    this.ship = buildShip(M, { funnels: 4, len: 70, hull: "#282d38", deck: "#f1efe6", funnel: "#d8a03c", name: "TITANIC" }); // P7 F1 (H10): nama diegetik di lambung haluan. P7 FIX7 (jreng palet): lambung #1c1e24→#282d38 (tetap hitam, +~15 lum di piksel lambung f325/f410/f1493)
    // P7 F1 (A5): lantern hanging under the crow's nest, on the mast's far
    // side (z=-0.85) — never between the S1b camera and the lookout's face.
    const nestLantern = kitClone(kit, "lantern", 0.5);
    if (nestLantern) { nestLantern.position.set(26.2, 22.0, -0.85); this.ship.bow.add(nestLantern); } // P7 FIX8 (B2): lentera PINDAH (26,9,21,0)->(26,2,22,0) — posisi lama TERSEMBUNYI di balik platform (firsthand f26); kini di bibir sarang, terlihat di frame sarang.
    // P7 FIX8 (B2, f26/f71/f605/f830): kaca lentera MENYALA — bola Basic hangat di dalam lentera (gumpalan oranye diegetik di frame biru malam).
    const nestGlow = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshBasicMaterial({ color: "#ff8a2a" })); // P7 FIX9 (B2, f71 colorful 66,2->69,4): r 0,14->0,15 (C1r2 — 0,6 lagi ke 70; di bawah r0,18 "bola raksasa" fix8).
    nestGlow.position.set(26.2, 22.0, -0.85); this.ship.bow.add(nestGlow);
    R.add(this.ship.group);
    this.shipWinMat = this.ship.winMat; // v3: peredupan jendela S7b
    // ---- v3 H-V3-2: lonceng kuningan + tali di tiang sarang (child of bow —
    // ikut kapal saat miring/tenggelam). Lengan di y 23,5 menempel tiang
    // (puncak 24); lonceng menggantung di (27, 23,0, -0,85) di samping wajah
    // pengintai — S4a2 membidiknya. Ayun di update() saat S4a.
    {
      const bellGroup = new THREE.Group();
      bellGroup.position.set(27, 23.5, -0.85);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.9), M.iron);
      arm.position.set(0, 0, 0.45); bellGroup.add(arm); // lengan dari tiang (z=0) ke lonceng (z=-0,85)
      const brass = new THREE.MeshBasicMaterial({ color: "#d4a017" }); // P7 FIX8 (B2): Lambert->Basic — lonceng kuningan ditekan gelap rig malam; Basic = emas terang diegetik (f26/f71/f605/f830).
      const bellBody = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 0.5, 12), brass);
      bellBody.position.set(0, -0.55, 0); bellGroup.add(bellBody);
      const bellTop = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), brass);
      bellTop.position.set(0, -0.28, 0); bellGroup.add(bellTop);
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), M.dark);
      rope.position.set(0, -1.1, 0.1); bellGroup.add(rope); // tali tarik ke tangan pengintai
      this.ship.bow.add(bellGroup);
      this.bell = bellGroup;
      // H-V3-13: lentera sarang (PointLight hangat di samping lentera mesh)
      // P7 FIX2 (F2-4): 250 → 450 (verdict menulis 300 — nilai kode 250).
      this.nestLight = new THREE.PointLight("#ff9a3c", 750, 18, 1.8); // P7 FIX9 (B2, f71): 450->600->700->750 (C1r2).
      this.nestLight.position.set(26.2, 22.0, -0.85); // P7 FIX8 (B2): ikut lentera.
      this.ship.bow.add(this.nestLight);
      // pelat diegetik "30 METER" — menggantung di bawah sarang (id 1, f70-150)
      // P7 FIX2 (F2-11, revisi probe f71 #2): plat di r=1,05 (26,35, 21,05, 0,82)
      // MASIH tidak terbaca — plat datar 1,5 m vs dinding platform MELENGKUNG
      // P7 FIX2 (F2-11, percobaan 4): plat PINDAH ke tiang (bukan platform).
      // Percobaan 1–3 GAGAL: plat di dinding platform (r 0,89/1,05/1,30) TIDAK
      // PERNAH terbaca — platform gelap + plat di bawah tepi frame / terhalang
      // rim + pengintai. Kini plat MENEMPEL di tiang (x 27, z 0, r 0,18–0,24),
      // di sisi kamera (arah kamera S1a2 C4: (−0,68, +0,73) dari tiang), y 22,0
      // (setinggi dada pengintai, di bawah muka — tidak menutupi wajah), x 27,3
      // (di kanan pengintai x 26,7 — tidak tumpang tindih), rotation.y −0,75
      // (menghadap kamera). Gantungan DIHAPUS (plat menempel, bukan digantung).
      // P7 FIX3 (vonis parent 15:27): plat PINDAH ke MUKA DEPAN platform
      // (+z, 0,15 m proud dari dinding z=0,9), 1,2 m — 5 percobaan MENTOK:
      // cam-probe (story.ts terkompilasi ulang, FIX4) membuktikan plat FIX3
      // 30,5° di luar sumbu kamera f71 (ndc 1,31/−1,17 — di bawah-kanan frame,
      // hanya selip krem yang terlihat). BUKAN soal aim — platnya di luar frustum.
      // P7 FIX4 (F2-11): plat KEMBALI KE TIANG, tapi 0,25 m PROUD ke depan
      // (+z, di depan tiang — tiang tidak lagi menutupi seperti upaya 4) +
      // ukuran 1,2→0,6 m (kamera f71 hanya 2-3,5 m dari sarang; plat 1,2 m
      // memenuhi frame) + pusat x 26,85 (margin kanan, probe: sudut kanan
      // px ~1000, bukan 1079) + rotation.y −0,35 (menghadap kamera S1a2).
      // Target: "30 METER" utuh terbaca f71 (bukti = still render, bukan probe).
      this.plate30m = makeTextPlate("plate30m", ["30 METER"], 0.6, 0.3);
      this.plate30m.position.set(26.85, 22.4, 0.25);
      this.plate30m.rotation.y = -0.35;
      this.ship.bow.add(this.plate30m);
      // P7 FIX1 (R1 verdict §8.1): buih haluan — S3b2 (whip ke ladang es) harus
      // menunjukkan haluan MEMBELAH air, bukan kapal diam. Patch buih putih
      // pipih di garis air haluan (x~33) + 2 lengan wake menyebar ke belakang
      // di sisi lambung + gumpalan buih. Child of ship.bow (ikut list kapal);
      // visibility digerakkan update() (hanya S3b2 f610-677).
      {
        const foamMat = new THREE.MeshBasicMaterial({ color: "#e8f4f8", transparent: true, opacity: 0.9 });
        const foam = new THREE.Group();
        const patch = new THREE.Mesh(new THREE.SphereGeometry(1.6, 12, 8), foamMat);
        patch.scale.set(2.2, 0.18, 1.1); patch.position.set(33, 0.05, 0); foam.add(patch);
        for (const sz of [-1, 1]) {
          const wake = new THREE.Mesh(new THREE.BoxGeometry(7, 0.12, 0.9), foamMat);
          wake.position.set(28.5, 0.02, sz * 2.6); wake.rotation.y = sz * 0.35; foam.add(wake);
          for (const bx of [30.5, 32.5]) {
            const blob = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), foamMat);
            blob.scale.set(1.4, 0.25, 1); blob.position.set(bx, 0.05, sz * (2.2 + (bx - 30) * 0.3)); foam.add(blob);
          }
        }
        foam.visible = false; this.ship.bow.add(foam); this.bowFoam = foam;
      }
      // pelat diegetik "KAPASITAS 1.178" — di dek dekat davit (id 6, f1220-1308)
      // P7 FIX1 (R1 verdict §8.8): "PASITAS 1.178" terpotong kiri + "8"
      // tertutup tiang davit. Geser kanan x -8->-7 (lepas dari tiang di x=-10)
      // + kecilkan 3,4->3,0; tiang penyangga ikut.
      // P7 FIX7 v1 (f1220: pelat y 8,0→9,2): pelat UTUH, TAPI pelat yang naik
      // (8,65–9,75) MENUTUPI kepala kru dek (mata ~9,0) di f1220/f1260/f1300 —
      // 0 wajah terbaca (probe fix7c, dibaca firsthand). v1 DIBATALKAN.
      // P7 FIX7 v2: pelat PENDEK (1,1→0,7 m) + y 9,2→8,45 (rentang 8,1–8,8):
      // bawah (8,1) di atas bibir sekoci (~8,0, hanya f1220 awal — sekoci
      // turun cepat, boatY 7,45→0,5 selama S6b) + atas (8,8) di BAWAH mata
      // kru (~9,0) — pelat utuh + kepala kru terbaca di atas pelat.
      // Kamera S6b KEMBALI y 10→9 (naiknya tak perlu — wajah penumpang sudah
      // mengintip di atas bibir di staging-08; y=10 hanya membuat sekoci
      // menjulang). Geser lateral 0,5 m tetap TIDAK dipakai (paralaks 0,05°
      // vs pelat 22° — bukti geometri di verdict fix7). Probe: f1220/f1260/f1300.
      this.plate1178 = makeTextPlate("plate1178", ["KAPASITAS 1.178"], 3.0, 0.7);
      this.plate1178.position.set(-7, 8.45, 4.5);
      this.ship.stern.add(this.plate1178);
      for (const hx of [-1.2, 1.2]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 0.08), M.iron);
        post.position.set(-7 + hx, 7.78, 4.5); this.ship.stern.add(post);
      }
    }
    // ---- v3 H-V3-8: davit (2 lengan) + sekoci gantung (child of stern —
    // ikut list kapal). Sekoci turun y 7,45 -> 0,5 selama S6b (f1220-1308);
    // tali memanjang mengikutinya (update()).
    {
      for (const ax of [-10, -6]) {
        const davitArm = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.08, 8, 16, Math.PI / 2), M.iron);
        davitArm.position.set(ax, 8.0, 4.5); davitArm.rotation.y = Math.PI / 2;
        this.davitGroup.add(davitArm);
      }
      const davitBoat = kitClone(kit, "canoe", 1.6);
      if (davitBoat) {
        davitBoat.position.set(-8, 7.45, 5.5); davitBoat.rotation.y = 1.1;
        this.ship.stern.add(davitBoat);
        this.davitBoat = davitBoat;
      }
      for (const rx of [-10, -6]) {
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 6), M.dark);
        rope.position.set(rx, 7.9, 5.5);
        this.davitGroup.add(rope); this.davitRopes.push(rope);
      }
      this.ship.stern.add(this.davitGroup);
    }
    this.carpathia = buildShip(M, { funnels: 2, len: 50, hull: "#23262e", deck: "#e8e2d2", funnel: "#c0392b", name: "CARPATHIA" }); // P7 F1 (H10): nama diegetik di lambung haluan
    this.carpathia.group.position.set(-30, 0, -10);
    this.carpathia.group.rotation.y = 0.5;
    R.add(this.carpathia.group);
    // P7 FIX9 (M8/F4): kilau matahari di laut fajar — 4 bidang oranye-emas
    // di sepanjang sumbu pandang S10b (kamera f2340 (-3,95,12,9,29,6) →
    // look (-26,7,-17)); hanya id===10. Bidang datar di atas laut (y 0,06).
    {
      const glitter = new THREE.Group();
      const glitterCols = ["#fff3c4", "#ffe9a8", "#fff3c4", "#ffe9a8"];
      const glitterPos: [number, number, number][] = [[-18.4, 0.06, -7.9], [-28.1, 0.06, -14.3], [-26.9, 0.06, -25.9], [-36.6, 0.06, -32.4]];
      for (let i = 0; i < 4; i++) {
        const g = new THREE.Mesh(new THREE.PlaneGeometry(6, 2), new THREE.MeshBasicMaterial({ color: glitterCols[i], transparent: true, opacity: 0.7 + (i % 2) * 0.15, side: THREE.DoubleSide, depthWrite: false }));
        g.rotation.x = -Math.PI / 2;
        g.position.set(glitterPos[i][0], glitterPos[i][1], glitterPos[i][2]);
        glitter.add(g);
      }
      R.add(glitter);
      this.sunGlitter = glitter;
      // P7 FIX9 (M8/F4): busa haluan Carpathia — 3 kotak putih di haluan lokal
      // (bow +x lokal, len 50 → haluan x ~25), di garis air (y 0,15).
      // Menempel di carpathia.group → ikut kapal; tersembunyi bila grup hidden.
      const foamMat = new THREE.MeshBasicMaterial({ color: "#e8f2ff", transparent: true, opacity: 0.85 });
      for (const [fx, fz] of [[24.5, 1.8], [25.5, -1.8], [25.2, 0]] as const) {
        const fb = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.4, 1.5), foamMat); // P7 FIX9 (M8, C1r): busa 1,2x0,3 -> 2,0x0,4 (lebih terbaca di haluan).
        fb.position.set(fx, 0.15, fz);
        this.carpathia.group.add(fb);
      }
    }

    // ---- compartment cutaway (shots 5 + 8): hull side profile, 16 cells,
    // the 5 forward cells flood blue as floodAt rises ----
    {
      const hull = new THREE.Mesh(new THREE.BoxGeometry(56, 7, 1.2), M.cellWall);
      hull.position.set(0, 3.5, 0); this.cutaway.add(hull);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(56, 1, 1.4), M.cellDry);
      deck.position.set(0, 7.4, 0); this.cutaway.add(deck);
      for (let i = 0; i < 16; i++) {
        const x = -26.25 + i * 3.5;
        const cell = new THREE.Mesh(new THREE.BoxGeometry(3.2, 5.6, 1.3), M.cellDry);
        cell.position.set(x, 3.4, 0); this.cutaway.add(cell);
        const wall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 5.6, 1.35), M.cellWall);
        wall.position.set(x + 1.75, 3.4, 0); this.cutaway.add(wall);
        if (i < 5) {
          const water = new THREE.Mesh(new THREE.BoxGeometry(3.0, 5.4, 1.36), M.water); // P7 F1: depth 1.36 (front z=0.68 > cell front 0.65) — v2 1.32 (front 0.66) nyaris z-fight dengan dinding sel
          water.position.set(x, 0.7, 0); water.scale.y = 0.01;
          this.cutaway.add(water); this.floodCells.push(water);
        }
      }
      // two funnels on the cutaway silhouette so it still reads as a ship
      const cutFunnelMat = lam("cutFunnel", () => ({ color: "#d8a03c" }));
      for (const fx of [6, 16]) {
        const f = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.7, 9, 12), cutFunnelMat);
        f.position.set(fx, 12, 0); this.cutaway.add(f);
      }
      // P7 F1 (H10): museum-placard plate above the cutaway deck — the label
      // lives in the world as a model placard, not an overlay.
      // P7 FIX1 (R1 verdict §8.8): pelat di (-19, 8,8, 0) 4,5 di kiri target
      // kamera S5b — di luar frame f1030. Pindah ke x=-14,5 (dalam frame S5b).
      const placard = makeTextPlate("plate16kompartemen", ["16 KOMPARTEMEN"], 3.4, 1.1);
      placard.position.set(-14.5, 8.8, 0); this.cutaway.add(placard);
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.6, 0.15), M.cellWall);
      stand.position.set(-14.5, 8.1, 0); this.cutaway.add(stand);
      // ---- spillover (shot 8 only, DIAGRAM = DUNIA): glowing water cresting
      // the bulkhead between cell 5 (index 4, centre x=-12.25) and cell 6
      // (index 5, centre x=-8.75); the wall top is at y=6.2.
      // P7 FIX1 (R1 verdict §8.9, F-08): DULU 2 segmen lurus A/B + cap —
      // sudut 48° di puncak + cap vertikal terbaca "T"/panah biru datar.
      // KINI busur LENGKUNG 8 segmen mengikuti parabola mulus (kiri landai
      // k=0,09 dari permukaan air sel 5, kanan curam k=0,35 jatuh ke sel 6)
      // + 4 tetesan jatuh di bawah ujung busur. Tiap segmen 0,85 panjang
      // (jarak antar pusat 0,7 — saling tumpang, tak ada celah/takik).
      // Lives inside the cutaway group so it inherits the shot-5 list tilt.
      {
        const streamMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 1.15, 2.5), transparent: true, opacity: 0.95 });
        // depth 1.5 > cell depth 1.3: the stream sits proud of the cell faces
        // (like the flood blocks at 1.36) instead of hiding inside them
        const arc: Array<[number, number, number]> = [ // [x, y, rotZ rad]
          [-12.6, 5.90, 0.361], [-11.9, 6.12, 0.247], [-11.2, 6.26, 0.125],
          [-10.5, 6.30, 0.0],
          [-9.8, 6.13, -0.455], [-9.1, 5.61, -0.775], [-8.4, 4.76, -0.974], [-7.7, 3.56, -1.10],
        ];
        for (const [ax, ay, ar] of arc) {
          const seg = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.4, 1.5), streamMat);
          seg.position.set(ax, ay, 0); seg.rotation.z = ar;
          seg.userData.crest = { dx: ax - (-10.5), dy: ay - 6.3 }; // offset dari puncak (untuk skala sp di update)
          this.spill.add(seg); this.spillArc.push(seg);
        }
        for (let i = 0; i < 4; i++) {
          const drop = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), streamMat);
          drop.position.set(-7.5 + i * 0.12, 3.0 - i * 0.5, 0);
          this.spill.add(drop); this.spillDrops.push(drop);
        }
        this.spillCell = new THREE.Mesh(new THREE.BoxGeometry(3.0, 5.4, 1.36), M.waterGlow);
        this.spillCell.position.set(-8.75, 0.7, 0);
        this.spillCell.scale.y = 0.01;
        this.spill.add(this.spillCell);
        this.cutaway.add(this.spill);
      }
      this.cutaway.position.set(0, 0, 0);
    }
    R.add(this.cutaway);

    // ---- v3 H-V3-3: ruang mesin (id 5, f<999 — cutaway disembunyikan selama
    // S5a; cutaway muncul f>=999). Lantai + 2 tungku oranye + pipa + tumpukan
    // batu bara + tangga + air naik di kaki kru.
    // P7 FIX1 (R1 verdict §8.9): ruang mesin DULU tanpa dinding/langit-langit
    // — terbaca dek luar (langit/awan/laut di belakang tungku). Kini dinding
    // belakang + 2 dinding samping + langit-langit rendah = INTERIOR.
    // (Tanpa dinding depan — kamera S5a melihat masuk dari +z.)
    {
      const floor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.2, 8), M.dark);
      floor.position.set(0, -0.1, 0); this.engineRoom.add(floor);
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.8, 0.2), M.wall);
      backWall.position.set(0, 2.3, -4); this.engineRoom.add(backWall);
      for (const sx of [-5, 5]) {
        const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4.8, 8), M.wall);
        sideWall.position.set(sx, 2.3, 0); this.engineRoom.add(sideWall);
      }
      const ceil = new THREE.Mesh(new THREE.BoxGeometry(10, 0.2, 8), M.dark);
      ceil.position.set(0, 4.7, 0); this.engineRoom.add(ceil);
      const furnaceMat = lam("furnaceTitanic", () => ({ color: "#4d4841" })); // P7 FIX7 (jreng palet): tungku f940
      const doorMat = new THREE.MeshBasicMaterial({ color: "#ff7a1a" });
      for (const fx of [-3, 3]) {
        const fur = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 1.5), furnaceMat);
        fur.position.set(fx, 1, -2.5); this.engineRoom.add(fur);
        const door = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.75, 0.1), doorMat); // P7 FIX9 (B2, f940 lum 118,2->119,9): pintu tungku 1,2->1,35->1,5->1,65->1,75 (C1r4 — 0,1 lagi ke 120).
        door.position.set(fx, 1, -1.7); this.engineRoom.add(door);
      }
      for (const px of [-4.5, -1.5, 1.5, 4.5]) {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 4, 8), M.iron);
        pipe.position.set(px, 2, -3.8); this.engineRoom.add(pipe);
      }
      const coal = new THREE.Mesh(new THREE.ConeGeometry(1.2, 1.2, 10), M.dark);
      coal.position.set(4.2, 0.6, 2.5); this.engineRoom.add(coal);
      // tangga (kru S5a lari ke sini)
      // P7 FIX1 (R1 verdict §8.9): tangga LAMA di x=2,5 terkubur di tungku
      // (3, -2,5) — tak terlihat + kru lari menabrak tungku. Pindah ke x=0
      // (di antara 2 tungku, di muka dinding belakang) + lebar 1,2->1,6.
      for (let i = 0; i < 5; i++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.4), M.wood);
        step.position.set(0, 0.4 + i * 0.7, -2.5 - i * 0.3); this.engineRoom.add(step);
      }
      // air naik (plane biru, y naik 0,05 -> 1,0 selama S5a)
      this.engineWater = new THREE.Mesh(new THREE.BoxGeometry(10, 0.1, 8), this.waterMat);
      this.engineWater.position.set(0, 0.05, 0); this.engineRoom.add(this.engineWater);
      this.furnaceLight = new THREE.PointLight("#ff6a1a", 1000, 16, 1.8); // P7 FIX9 (B2, f940 lum 118,2->119,3): 500->650->900->1000 (C1r2 — 0,7 lagi ke 120).
      this.furnaceLight.position.set(-3, 2, -2); this.engineRoom.add(this.furnaceLight);
      R.add(this.engineRoom);
    }

    // ---- v3 H-V3-4: ruang model — meja + lantai + dinding belakang + lampu
    // gantung (id 5 f>=999 + id 8; cutaway duduk di atas meja y=0). Meja
    // samping + gelas es batu (H-V3-6) ikut grup ini.
    {
      const top = new THREE.Mesh(new THREE.BoxGeometry(58, 0.8, 3), M.wood);
      top.position.set(0, -0.4, 0); this.modelRoom.add(top);
      for (const [lx, lz] of [[-28, -1.2], [28, -1.2], [-28, 1.2], [28, 1.2]] as const) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.5, 3, 0.5), M.wood);
        leg.position.set(lx, -1.9, lz); this.modelRoom.add(leg);
      }
      const floor = new THREE.Mesh(new THREE.BoxGeometry(60, 0.2, 12), M.dark);
      floor.position.set(0, -3.3, 0); this.modelRoom.add(floor);
      const wall = new THREE.Mesh(new THREE.BoxGeometry(60, 12, 0.2), M.wall);
      wall.position.set(0, 3, -2.5); this.modelRoom.add(wall);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), new THREE.MeshBasicMaterial({ color: "#ffcf8a" }));
      lamp.position.set(-10, 9.5, 1.2); this.modelRoom.add(lamp);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.5, 6), M.dark);
      cord.position.set(-10, 11, 1.2); this.modelRoom.add(cord);
      this.tableLight = new THREE.PointLight("#ffcf8a", 280, 14, 1.8);
      this.tableLight.position.set(-10, 7.5, 1.2); this.modelRoom.add(this.tableLight); // P7 FIX8 (B2, f1715 lum 115,5): cahaya turun 9,5->7,5 + 220->280 (~2x terang di tableau tuang; bola lampu tetap di plafon 9,5).
      // pelat diegetik "5 KOMPARTEMEN" (id 5, f1010-1066)
      // P7 FIX1 (R1 verdict §8.8): "5 KOMPAR" terpotong tepi kanan f1030 —
      // pelat 3,4 lebar di x=-13, tepi kanan 3,2 di kanan target kamera.
      // Kecilkan 3,4->2,8 + tengah x -13->-14,5 + naik y 1,2->1,6.
      this.plate5komp = makeTextPlate("plate5komp", ["5 KOMPARTEMEN"], 2.8, 1.1);
      this.plate5komp.position.set(-14.5, 1.6, 1.0);
      this.modelRoom.add(this.plate5komp);
      const stand5 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.8, 0.12), M.cellWall);
      stand5.position.set(-14.5, 0.4, 1.0); this.modelRoom.add(stand5);
      // H-V3-5: aliran tuangan ceret -> meja (silinder tipis waterGlow,
      // tumbuh selama S8a; mulut ceret terangkat di (-10,6, 2,6, 3,4))
      // P7 FIX1 (R1 verdict §8.7): posisi lama (-10,65, 2,15) berdiri
      // 1,35 DI BELAKANG perwira (-11, 0, 3,5) — stream melayang sendiri,
      // tak tersambung ke ceret. Kini di mulut ceret (z 3,4 = di tangan
      // perwira); puncak tetap y=2,6 (update() menjangkarkan puncak di sana).
      this.pourStream = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.3, 8), this.waterGlow);
      this.pourStream.position.set(-10.50, 0.83, 3.24);
      this.pourStream.rotation.z = 0; // P7 FIX2 (F2-3, revisi probe f1750): stream TEGAK dari mulut jug — puncak y 1,95 + x −10,65 TERBUKTI melayang DI ATAS jug (f1750 firsthand: ujung atas stream ~14%H di atas mulut jug + ~9% lebar di kiri mulut). Turunkan puncak ke 1,65 + geser ke kanan-layar (+0,15 x, −0,06 z). Lihat update().
      this.modelRoom.add(this.pourStream);
      // H-V3-6: meja samping + gelas es batu (S8b2glass) — P7 FIX3 (vonis parent 15:27): gelas+meja PINDAH ke bawah stream (−10,5, 3,24) agar stream tuang KE gelas (dulu di (−9,5, 3,5), 1 m dari stream — stream berakhir di udara, tak sampai gelas). S8b2glass kamera ikut (story.ts).
      const sideTable = new THREE.Mesh(new THREE.BoxGeometry(1, 0.8, 1), M.wood);
      sideTable.position.set(-10.5, -0.4, 3.24); this.modelRoom.add(sideTable);
      const glassCup = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.3, 12), new THREE.MeshBasicMaterial({ color: "#cfe0ff", transparent: true, opacity: 0.6 }));
      glassCup.position.set(-10.5, 0.15, 3.24); this.glass.add(glassCup);
      for (const [ix, iz] of [[-0.05, 0], [0.05, 0.04]] as const) {
        const cube = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), M.ice);
        cube.position.set(-10.5 + ix, 0.22, 3.24 + iz); cube.rotation.y = ix * 20; this.glass.add(cube);
      }
      this.modelRoom.add(this.glass);
      R.add(this.modelRoom);
    }

    // ---- radio room (shot 4a only): floor, back wall, desk, telegraph key, papers, lamp ----
    {
      const floor = new THREE.Mesh(new THREE.BoxGeometry(9, 0.2, 7), M.wood);
      floor.position.set(0, -0.1, 0); floor.receiveShadow = true; this.radioRoom.add(floor);
      const wall = new THREE.Mesh(new THREE.BoxGeometry(9, 4, 0.2), M.wall);
      wall.position.set(0, 2, -3.4); this.radioRoom.add(wall);
      const desk = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.9, 1.6), M.wood);
      desk.position.set(-0.5, 0.45, -2.4); desk.castShadow = true; this.radioRoom.add(desk);
      const key = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 0.3), M.iron);
      key.position.set(-0.5, 0.98, -1.65); this.radioRoom.add(key); // P7 R3: key z -2,1→-1,65 — tepi DEKAT meja (meja z -3,2..-1,6, atas y=0,9): kunci kini tepat di depan dada operator (z=-1,7), dalam jangkauan reach-nya (ke depan, ke arah kamera). Tadinya 0,4 DI BELAKANG operator sehingga reach (lengan ke depan) tak pernah menyentuhnya (f420 R2: lengan menggantung)
      const lever = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.35, 0.08), M.iron);
      lever.position.set(-0.5, 1.1, -1.65); lever.rotation.z = 0.15; this.radioRoom.add(lever); // P7 FIX1 (R1 verdict §8.6): tuas lama (0,5 tinggi, lean 0,4) melintasi mulut operator f500. Pendekkan 0,5->0,35 + lean 0,4->0,15 + turun y 1,2->1,1 — puncak tuas kini di bawah dagu operator. Animasi update() memakai this.lever, jadi posisi konstruktor saja yang dipindah (baseline animasi ikut diubah di update()).
      this.lever = lever; // P7 F1 (H4): animated in update() — taps on each SFX click
      const paperMat = lam("paperTitanic", () => ({ color: "#f5f0e6" }));
      for (let i = 0; i < 4; i++) {
        const paper = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.02, 0.9), paperMat);
        paper.position.set(0.8 + (i % 2) * 0.9, 0.92, -2.2 - Math.floor(i / 2) * 0.5);
        paper.rotation.y = (i - 1.5) * 0.3; this.radioRoom.add(paper);
        this.radioDeskPapers.push(paper); // v3: satu kertas meja hilang f>=530 (dipindah ke dinding oleh utusan)
      }
      // P7 FIX1 (R1 verdict §8.6): surat utusan MENDARAT di meja — utusan
      // menyerahkan surat f515-537 (cast.ts), surat tergeletak di meja f>=538
      // (di samping kunci, terlihat di S3a). Bukan lenyap di udara.
      this.radioDeskLetter = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.02, 0.45), paperMat);
      this.radioDeskLetter.position.set(-0.1, 0.92, -2.0);
      this.radioDeskLetter.rotation.y = 0.3; this.radioDeskLetter.visible = false;
      this.radioRoom.add(this.radioDeskLetter);
      // v3: 7 kertas peringatan di dinding belakang (6 selalu di S3a, ke-7
      // muncul f>=530 saat utusan menempelkannya; dinding depan z=-3,3)
      // P7 FIX1 (R1 verdict §8.6): 6 kertas lama KOSONG (paperMat polos) —
      // terbaca sebagai kertas kosong, bukan peringatan. Kini tiap kertas
      // punya tekstur garis-teks (peringatan es, posisi, jam) via ctex
      // portrait 256x384; kertas ke-7 pindah ke (1,2, 2,6) — posisi lama
      // (-0,6, 1,7) tertutup badan utusan f>=530.
      const WALL_NOTES: string[][] = [
        ["ICE", "WARNING"], ["14 APRIL", "1912"], ["41°46' N", "50°14' W"],
        ["MESABA", "22:00"], ["CALIFORNIAN", "19:00"], ["BALTIC", "13:00"],
        ["ICEBERG", "AHEAD"],
      ];
      for (let i = 0; i < 7; i++) {
        const lines = WALL_NOTES[i];
        const tex = ctex(`wallNote${i}`, 256, 384, (g) => {
          g.fillStyle = "#f5f0e6"; g.fillRect(0, 0, 256, 384);
          g.strokeStyle = "#2a2018"; g.lineWidth = 6; g.strokeRect(10, 10, 236, 364);
          g.fillStyle = "#2a2018"; g.textAlign = "center"; g.textBaseline = "middle";
          g.font = "bold 34px sans-serif";
          const tw = Math.max(...lines.map((s) => g.measureText(s).width));
          if (tw > 210) g.font = `bold ${Math.floor(34 * 210 / tw)}px sans-serif`;
          lines.forEach((s, j) => g.fillText(s, 128, 150 + j * 52));
          g.fillRect(58, 250, 140, 5);
          g.font = "24px sans-serif";
          g.fillText("MARCONI", 128, 300);
        });
        const wp = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.75, 0.02),
          new THREE.MeshBasicMaterial({ map: tex }),
        );
        // kertas ke-7 (i=6): (1,2, 2,6) — tidak tertutup utusan
        wp.position.set(i === 6 ? 1.2 : -2.4 + (i % 4) * 0.9, i === 6 ? 2.6 : 2.6 - Math.floor(i / 4) * 0.9, -3.28);
        wp.rotation.z = (i - 3) * 0.04; this.radioRoom.add(wp);
        this.radioWallPapers.push(wp);
      }
      // H-V3-13: lampu radio (PointLight hangat di lampu gantung)
      this.radioLight = new THREE.PointLight("#ffd98a", 180, 12, 1.8);
      this.radioLight.position.set(0, 3.2, -1); this.radioRoom.add(this.radioLight);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), new THREE.MeshBasicMaterial({ color: "#ffd98a" }));
      lamp.position.set(0, 3.4, 0); this.radioRoom.add(lamp);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.7, 0.5, 12, 1, true), M.dark);
      shade.position.set(0, 3.7, 0); this.radioRoom.add(shade);
      // P7 F1 (A5): wall clock — fifth prop in the radio room, hands at
      // 11:40 (the collision time). Rim + face + two static hands on the wall.
      const clockRim = new THREE.Mesh(new THREE.CircleGeometry(0.48, 20), M.dark);
      clockRim.position.set(-0.5, 3.0, -3.28); this.radioRoom.add(clockRim); // P7 R2: x 1,8→-0,5 — jam kini di atas operator/meja, masuk frame S3a baru (tadinya di luar sumbu kamera)
      const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), paperMat);
      clockFace.position.set(-0.5, 3.0, -3.27); this.radioRoom.add(clockFace);
      // P7 FIX2 (F2-2): jarum DIBANGUN ULANG dengan pivot di pusat jam.
      // handH lama = box berotasi pada pusatnya SENDIRI (−0,481, 3,108) —
      // flip tanda −0,175 hampir tidak menggerakkan jarum (staging: ~12:35,
      // bukan 11:40). Kini pivot Group di pusat jam (−0,5, 3,0, −3,26); mesh
      // anak digeser agar pangkalnya di pivot. Arah jarum (−sinθ, cosθ):
      // rot.z +0,175 = 10° KIRI 12 = 11:40; rot.z 2,094 = 40 mnt (angka 8).
      const handHPivot = new THREE.Group();
      handHPivot.position.set(-0.5, 3.0, -3.26); handHPivot.rotation.z = 0.175; this.radioRoom.add(handHPivot);
      const handH = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.02), M.dark);
      handH.position.set(0, 0.11, 0); handHPivot.add(handH);
      const handMPivot = new THREE.Group();
      handMPivot.position.set(-0.5, 3.0, -3.26); handMPivot.rotation.z = 2.094; this.radioRoom.add(handMPivot);
      const handM = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.32, 0.02), M.dark);
      handM.position.set(0, 0.16, 0); handMPivot.add(handM);
    }
    R.add(this.radioRoom);

    // ---- icebergs (shots 4b-5): faceted white-blue masses ----
    // P7 F1: berg 0 moved (30,-25)→(26,-14) — v2 position put it ~20° off the
    // S4b camera axis (half-FOV ~13°), so it may never have been in frame.
    for (const [x, z, s, ry] of [[26, -14, 1.2, 0.4], [-8, -18, 1.6, 1.2], [48, -8, 0.7, 2.1], [33, -12, 2.0, 0.8]] as const) { // P7 R3: berg 1 s 1,0→1,6 — R2 (s=1,0) puncak hanya ~0,65 di atas superstruktur (atas 9,85) sehingga tersembunyi di belakang cerobong/lambung di f470 R2. Kini puncak ~16,8 (7 di atas superstruktur), terbaca sebagai gunung es di ladang es S3b. Tetap di sisi jauh (z=-18); tepinya mungkin masuk tepi kiri frame S4b (~10° di luar sumbu) — memperkuat ladang es, jauh dari haluan tabrakan (x=28). P7 FIX6 (gunung es di POV S3b): berg ke-4 (33,-12,s=2,0) — puncak (y~21, hampir setinggi kamera S3b y 22,5) masuk CU penjaga di ~65%W/71%H (probe f605); di S3b2/S4 ikut ladang es (7 m di kanan berg 0, jauh dari haluan).
      const g = new THREE.Group();
      const main = new THREE.Mesh(new THREE.IcosahedronGeometry(7 * s, 0), M.ice);
      main.position.y = 2.5 * s; main.castShadow = true; g.add(main);
      const peak = new THREE.Mesh(new THREE.IcosahedronGeometry(3.5 * s, 0), M.iceBlue);
      peak.position.set(2 * s, 7 * s, -1 * s); g.add(peak);
      const foot = new THREE.Mesh(new THREE.IcosahedronGeometry(4 * s, 0), M.iceBlue);
      foot.position.set(-3 * s, 1 * s, 2 * s); g.add(foot);
      g.position.set(x, 0, z); g.rotation.y = ry;
      R.add(g); this.icebergs.push(g);
    }
    // P7 F1 (H7): three ice chunks that fall to the deck at 28.814/29.514/30.114 s
    // (SFX ice_clink x3, Tigor — offset +0,8/+1,5/+2,1 dtk dari impact 28,014,
    // sama seperti v2 dari 22,1). CATATAN: clink ke-3 (30,114) jatuh SETELAH
    // S4 berakhir (29,683) — chunk ke-3 tak pernah terlihat (hanya id 4),
    // bunyinya terdengar di atas cutaway S5, sesuai penempatan SFX di mix.
    // Rest on deck1 (top y=7.45).
    for (const [cx, cz] of [[28, 1.5], [30, 1.5], [32, 1.5]] as const) { // P7 R3: x 18/21/24→28/30/32 — KOREKSI R2: posisi lama (x 18-24) berada DI DALAM deck2 haluan (x 5..26, y 7,35..9,85) sehingga es terkubur di dalamnya (f695/f720 R2: tak terlihat). Dek haluan TERBUKA hanya x 26..32 (deck2 berakhir di 26, deck1 sampai 32). r 0,5→0,7, sandar y 7,7→8,0 (icosahedron tak setengah tenggelam di bawah atas dek 7,45)
      // P7 FIX1 (R1 verdict §8.9): r 0,7->1,0 — dari kamera S4b (65 m) es
      // 0,7 nyaris tak terlihat; 1,0 + burst pendaratan (cast.ts) baru terbaca.
      const ch = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 0), M.ice);
      ch.position.set(cx, 8.0, cz); ch.visible = false; ch.castShadow = true; R.add(ch); this.iceChunks.push(ch);
    }
    // v3: floes kecil — ladang es S3b2 (whip, kamera [20,4,40] -> [0,3,0])
    // + S4 (di depan haluan, x 30-45, z 10-20)
    for (const [fx, fz, fs] of [[32, 12, 1.1], [38, 16, 0.8], [44, 11, 1.4], [30, 18, 0.7], [42, 20, 0.9]] as const) {
      const g = new THREE.Group();
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(fs, 0), M.iceBlue);
      m.position.y = 0.3 * fs; g.add(m);
      g.position.set(fx, 0, fz);
      R.add(g); this.floes.push(g);
    }

    // ---- lifeboats (Kenney canoes, shots 6 + foreground 7): 20 boats, 3 with
    // people (cast.ts) — v2 had 5 boats for 700 survivors (H8). Canoes are a
    // proxy for the ±9 m Titanic lifeboats, not true lifeboats — recorded
    // honestly in QA (P17: a wrong type, openly declared, beats 5 vs 20).
    const boatSpots: [number, number, number][] = [[-12, 6, 0.4], [-4, -2, -0.5], [4, 10, 1.1], [10, -6, -0.9], [-18, -8, 0.2],
      [-20, 14, 0.7], [-8, 16, -0.3], [0, 18, 0.9], [8, 16, -1.2], [16, 12, 0.5], [20, 4, -0.7], [-24, 2, 1.3], [24, -2, 0.2],
      [-16, -14, -0.6], [-8, -16, 0.8], [0, -14, -1.0], [8, -12, 0.4], [16, -8, -0.2], [-26, -4, 0.9], [26, 10, -0.4]];
    for (const [x, z, ry] of boatSpots) {
      const o = kitClone(kit, "canoe", 1.6);
      if (!o) continue;
      o.position.set(x, 0.1, z); o.rotation.y = ry; R.add(o); this.boats.push(o);
      this.boatBase.push([x, z]);
    }
    // v3 H-V3-7: ember penimba (child of boats[2] = sekoci 2 di (4,10), di
    // dekat penimba lokal (0.4, 0.3, -1.2)) + H-V3-13 lentera sekoci
    // (PointLight hangat, ikut perahu). Animasi ember di update() (S6a/S7c).
    {
      const boat2 = this.boats[2];
      if (boat2) {
        this.bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.3, 10), M.iron);
        this.bucket.position.set(0.4, 0.3, -1.2);
        boat2.add(this.bucket);
        this.boatLight = new THREE.PointLight("#ffb45e", 200, 20, 1.8);
        this.boatLight.position.set(0, 1.5, 0);
        boat2.add(this.boatLight);
      }
    }

    // ---- the wreck (shot 9 only): seabed + broken bow half-buried + debris + lights ----
    {
      this.seabed = new THREE.Mesh(new THREE.CircleGeometry(140, 32), M.seabed);
      this.seabed.rotation.x = -Math.PI / 2; this.seabed.position.y = -20; this.seabed.receiveShadow = true;
      this.wreck.add(this.seabed);
      const bowWreck = buildShip(M, { funnels: 0, len: 40, hull: "#15171c", deck: "#8a8378", funnel: "#d8a03c" });
      bowWreck.group.position.set(0, -19, 0);
      bowWreck.group.rotation.set(0, 0.7, -0.42);
      bowWreck.group.scale.set(1, 1, 1);
      this.wreck.add(bowWreck.group);
      for (let i = 0; i < 14; i++) {
        const d = new THREE.Mesh(new THREE.BoxGeometry(0.8 + (i % 3) * 0.5, 0.4, 0.6), M.dark);
        // P7 FIX1 (R1 verdict §8.8): debris i=6 (0,6, 6,2) + i=7 (3,7, 8,9)
        // jatuh TEPAT di atas koran (3, -19,6, 8) — menutupinya. Geser debris
        // apa pun yang masuk kotak koran (x 0..6, z 5..11) sejauh +8 x.
        let dx = -18 + (i * 3.1) % 36, dz = -10 + (i * 2.7) % 20;
        if (dx > 0 && dx < 6 && dz > 5 && dz < 11) dx += 8;
        d.position.set(dx, -19.7, dz);
        d.rotation.y = i * 0.9; this.wreck.add(d);
      }
      // submersible searchlight cone (translucent) + point light
      const cone = new THREE.Mesh(new THREE.ConeGeometry(6, 18, 16, 1, true),
        new THREE.MeshBasicMaterial({ color: "#bcd8ff", transparent: true, opacity: 0.10, side: THREE.DoubleSide, depthWrite: false }));
      cone.position.set(8, -9, 12); cone.rotation.set(0.5, 0, 0.9); this.wreck.add(cone);
      this.cockpitCone = cone; // v3 H-V3-9: sapuan cahaya (animasi rotation.z di update)
      this.wreckLight = new THREE.PointLight("#cfe0ff", 900, 70, 1.8);
      this.wreckLight.position.set(8, -8, 12); this.wreck.add(this.wreckLight);
      // P7 F1 (H16): the submersible the searchlight comes from — a compact
      // dark body + lit viewport at the cone's upper end, near the light.
      const sub = new THREE.Group();
      sub.add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.3, 1.5), M.dark));
      const subEye = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), new THREE.MeshBasicMaterial({ color: "#e8f2ff" }));
      subEye.position.set(0, 0.1, 0.8); sub.add(subEye);
      sub.position.set(5, -9, 12); this.wreck.add(sub); // P7 R2: (10,5,-6,5,12)→(5,-9,12) — tadinya ~33° di luar sumbu kamera S9b (tak terlihat di f1860); kini di sumbu pandang S9b + menempel di tepi kerucut cahaya (pusat kerucut (8,-9,12))
      this.sub = sub; // v3: disembunyikan di S9a (update) — kotaknya mengintrusi kokpit
      // v3 H-V3-9: kokpit kapal selam — ruangan interior di (5,-11.5,12):
      // lantai + dinding belakang + langit-langit + dinding depan dengan
      // viewport 2x1,5 di (5,-10.5,9.5) (bangkai terlihat lewat viewport =
      // P13a) + panel instrumen berdial menyala di depan pilot. Terlihat
      // HANYA di S9a (f<2076); dari luar (S9b) ruangan disembunyikan (kamera
      // di luar kapal selam — ruangan akan tampak sebagai kotak gelap
      // melayang di atas bangkai).
      {
        const floor = new THREE.Mesh(new THREE.BoxGeometry(6, 0.2, 4), M.dark);
        floor.position.set(5, -11.6, 12); this.cockpit.add(floor);
        const backWall = new THREE.Mesh(new THREE.BoxGeometry(6, 4, 0.2), M.dark);
        backWall.position.set(5, -9.5, 14.5); this.cockpit.add(backWall);
        const ceil = new THREE.Mesh(new THREE.BoxGeometry(6, 0.2, 4), M.dark);
        ceil.position.set(5, -7.6, 12); this.cockpit.add(ceil);
        // dinding depan: panel kiri/kanan + atas/bawah, menyisakan viewport 2x1,5 (x 4..6, y -11,25..-9,75)
        const mkWall = (w: number, h: number, x: number, y: number) => {
          const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.2), M.dark);
          m.position.set(x, y, 9.5); this.cockpit.add(m);
        };
        mkWall(2, 4, 3, -9.5); mkWall(2, 4, 7, -9.5);
        mkWall(2, 2.25, 5, -8.625); mkWall(2, 0.25, 5, -11.375);
        // bingkai viewport: 4 bilah di sekeliling lubang
        const frameMat = lam("frameTitanic", () => ({ color: "#8a6a44" }));
        for (const [w, h, x, y] of [[2.3, 0.15, 5, -9.65], [2.3, 0.15, 5, -11.35], [0.15, 1.8, 3.9, -10.5], [0.15, 1.8, 6.1, -10.5]] as const) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), frameMat);
          bar.position.set(x, y, 9.5); this.cockpit.add(bar);
        }
        // panel instrumen berdial menyala (di depan pilot, di bawah viewport)
        const panel = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 0.4), M.iron);
        panel.position.set(5, -11.0, 11.2); this.cockpit.add(panel);
        const dialMat = new THREE.MeshBasicMaterial({ color: "#7affc4" });
        for (let i = 0; i < 4; i++) {
          const dial = new THREE.Mesh(new THREE.CircleGeometry(0.20, 12), dialMat); // P7 FIX8 (B2, f2010): dial 0,14->0,20
          dial.position.set(4.3 + i * 0.45, -10.85, 10.98); this.cockpit.add(dial);
        }
        // P7 FIX8 (B2, f2010 colorful 35,1): lampu indikator warna-warni di panel (diegetik — panel kapal selam punya lampu status hijau/kuning/merah).
        const indCols = ["#ffb45e", "#ff6a3a", "#ffb45e", "#ff6a3a"];
        for (let i = 0; i < 4; i++) {
          const ind = new THREE.Mesh(new THREE.CircleGeometry(0.10, 12), new THREE.MeshBasicMaterial({ color: indCols[i] }));
          ind.position.set(4.3 + i * 0.45, -11.25, 10.98); this.cockpit.add(ind);
        }
        // P7 FIX9 (M2/F3): dial + indikator di dinding depan KIRI (x 2,4/2,8/3,2,
        // y -10,3/-10,75, z 9,62 — ~15° off-axis, DI DALAM frame S9a, di kiri
        // pilot). Panel kanan (x 7) 53° off-axis = di luar frame, JANGAN.
        // C1r (probe f2010: dial x 2,6-3,4 r0,20 = di tepi kanan + dial ke-3
        // terpotong — geser kiri 0,2 + kecilkan ke r0,15).
        const frontDialMat = new THREE.MeshBasicMaterial({ color: "#7affc4" });
        const frontIndCols = ["#ffb45e", "#ff6a3a", "#ffb45e"];
        for (let i = 0; i < 3; i++) {
          const fd = new THREE.Mesh(new THREE.CircleGeometry(0.15, 12), frontDialMat);
          fd.position.set(2.4 + i * 0.4, -10.3, 9.62); this.cockpit.add(fd);
          const fi = new THREE.Mesh(new THREE.CircleGeometry(0.08, 12), new THREE.MeshBasicMaterial({ color: frontIndCols[i] }));
          fi.position.set(2.4 + i * 0.4, -10.75, 9.62); this.cockpit.add(fi);
        }
        // P7 FIX9 (M2/F3): lampu gantung JADI pendulum — grup berporos di
        // langit-langit (5,-7,6,11,8); bola di y -2,4 → dunia (5,-10,0,11,8),
        // ~20° off-axis (di DALAM frame S9a, di atas kepala pilot) + ayun.
        // C1r (probe f2010: bola y -9,8 terpotong tepi atas + r0,18 terlalu
        // besar — turun 0,2 m + kecilkan ke r0,15).
        const lampGroup = new THREE.Group();
        lampGroup.position.set(5, -7.6, 12.5); // P7 FIX9 (M2, C1r2): poros z 11,8->12,5 — lampu TEPAT di atas pilot (dulu z 11,8 = -z mendorong ke tepi kanan frame).
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.4, 6), M.dark);
        cord.position.set(0, -1.2, 0); lampGroup.add(cord);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffd98a" })); // P7 FIX9 (M2, C1r3): bola r0,15->0,07 — probe f2010 C1r2: r0,15 di jarak 1,8 m (pushK) = bola raksasa ~18%H; r0,07 = ~9%H, lampu gantung yang wajar, tetap jelas terlihat.
        bulb.position.set(0, -2.4, 0); lampGroup.add(bulb);
        const lampLight = new THREE.PointLight("#ffd98a", 120, 8, 1.8);
        lampLight.position.set(0, -2.4, 0); lampGroup.add(lampLight);
        this.cockpit.add(lampGroup);
        this.cockpitLampGroup = lampGroup;
        this.panelLight = new THREE.PointLight("#7affc4", 150, 10, 1.8);
        this.panelLight.position.set(5, -10.5, 11.5); this.cockpit.add(this.panelLight);
        this.wreck.add(this.cockpit);
      }
      // v3 H-V3-10: koran "UNSINKABLE" (Lambert — sapuan wreckLight terlihat
      // di permukaannya) tergeletak di dasar laut, terlihat S9b/S9b2 (f>=2076)
      // P7 FIX1 (R1 verdict §8.9): `lit=true` membuat koran menyala sendiri
      // seperti billboard overexposed (f2115) + "NSINKAB" terpotong f2195.
      // lit=false — koran kini diterangi kerucut wreckLight, bukan menyala.
      this.newspaper = makeTextPlate("plateUnsinkable", ["UNSINKABLE"], 3.2, 1.6, "#e8dcc0", "#2a2018", false);
      this.newspaper.position.set(3, -19.6, 8); this.newspaper.rotation.x = -1.2;
      this.wreck.add(this.newspaper);
      // P7 F1 (H10/P18): "1985" expedition plate lying on the seabed near the
      // wreck — the year is never spoken in the VO, so without this plate the
      // viewer never learns when the wreck was found. Cream on dark, tilted
      // up toward the S9 cameras.
      // P7 FIX1 (R1 verdict §8.8): pelat di (5, -19,3, 6) 2,5 di kanan target
      // kamera S9b (setengah-lebar frame ~2,15) — tak pernah masuk frame.
      // Geser x 5->4.
      const plate1985 = makeTextPlate("plate1985", ["1985"], 2.4, 1.2, "#e8dcc0", "#2a2018");
      plate1985.position.set(4, -19.3, 6); plate1985.rotation.x = -1.2; this.wreck.add(plate1985);
      // drifting marine snow (points)
      const n = 220, pos = new Float32Array(n * 3);
      this.snowBase = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        pos[i * 3] = -30 + ((i * 7.3) % 60);
        pos[i * 3 + 1] = -20 + ((i * 3.7) % 14);
        pos[i * 3 + 2] = -20 + ((i * 5.1) % 40);
        this.snowBase[i] = (i * 3.7) % 14;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const snow = new THREE.Points(g, new THREE.PointsMaterial({ color: "#cfe0ff", size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.7 }));
      snow.frustumCulled = false; this.wreck.add(snow);
      this.snowPts = snow; // P7 F1 (H16): animated falling in update()
    }
    R.add(this.wreck);

    // ---- distress rocket (shot 6): red flare sphere + light ----
    this.rocket = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), new THREE.MeshBasicMaterial({ color: "#ff3a2a" }));
    this.rocket.frustumCulled = false; R.add(this.rocket);
    this.rocketLight = new THREE.PointLight("#ff3a2a", 0, 90, 1.6);
    R.add(this.rocketLight);
    // P7 FIX9 (B2/F2): wash MERAH DI TITIK PATAH (0,12,0) — rocketLight
    // terbukti no-op (roket 64° off-axis + 31 m jauhnya, wash ~3,3).
    // breakLight mengikuti burst roket: terang saat patah (f1493), padam
    // setelahnya (burst = 1 di f1490-1510, padam s.d. f1547).
    this.breakLight = new THREE.PointLight("#ff3a2a", 0, 30, 1.6);
    this.breakLight.position.set(0, 12, 0);
    R.add(this.breakLight);
    // P7 FIX9 (B2, f1493): celah merah menyala — bidang vertikal Basic di
    // titik patah, 0,5 m di depan muka lambung (z=5, terlihat, tak teroklusi),
    // mengikuti burst roket + sink kapal (diatur di update()).
    const breakGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 5), new THREE.MeshBasicMaterial({ color: "#ff3a2a", side: THREE.DoubleSide })); // P7 FIX9 (B2, f1493, C1r13): 1,2x7 -> 0,8x5 — C1r12 terlalu dominan (colorful 84 tapi lum 125,1->119,3, menutup lambung terang); lebih ramping = colorful tetap ≥70, lum pulih.
    breakGlow.position.set(-4, 2, 5);
    breakGlow.frustumCulled = false;
    breakGlow.visible = false; // awal: sembunyi; update() tampilkan saat burst
    R.add(breakGlow);
    this.breakGlow = breakGlow;

    // ---- Southampton dock (shot 2): quay + crates + lanterns ----
    {
      const quay = new THREE.Mesh(new THREE.BoxGeometry(90, 2, 14), M.quay);
      quay.position.set(0, 0.2, 17); quay.receiveShadow = true; this.dock.add(quay);
      for (const [x, z] of [[-30, 20], [-18, 22], [24, 20], [32, 22], [11, 15]] as const) {
        const crate = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 1.8), M.wood);
        crate.position.set(x, 2.1, z); crate.rotation.y = x * 0.1; crate.castShadow = true; this.dock.add(crate);
      } // P7 FIX1 (R1 verdict §8.10): peti ke-5 di (11, 15) — anak S2b berdiri
      // DI ATAS peti ini (puncak y=3,0); R1 anak melayang tanpa peti di bawahnya.
      for (const [x, z] of [[-38, 14], [-8, 14], [14, 14], [38, 14]] as const) {
        const o = kitClone(kit, "lantern", 1.6);
        if (!o) continue;
        o.position.set(x, 1.2, z); this.dock.add(o);
      }
      // P7 F1 (H10/P18): SOUTHAMPTON + 1912 dock sign — two-line diegetic
      // plate on posts at the quay's left end, visible in the S2a wide.
      // P7 FIX1 (R1 verdict §8.8): papan di (-6, 3,3, 16,5) berada DI BELAKANG
      // kamera S2a pada f250 — tak pernah terlihat. Pindah ke (2, 3,5, 13),
      // di sumbu pandang S2a (di samping gangplank); tiang ikut.
      // P7 FIX2 (F2-8): papan PINDAH ke reling gangplank — posisi lama (2, 3,5, 13)
      // 27,9° di luar sumbu S2a f250 (probe cam-probe.js); permukaan dermaga
      // (y~1,2) 27° DI BAWAH sumbu = TIDAK ADA titik dermaga yang masuk frame
      // f250. Papan kini di reling (2,85, 5,6, 9,0), 2,4×1,2, menghadap
      // dermaga/kamera (rotation.y −0,93): 6,8° dari sumbu f250, masuk frame
      // f~230–280. Tiang dihapus (papan menempel reling).
      const signPlate = makeTextPlate("plateSouthampton", ["SOUTHAMPTON", "1912"], 2.4, 1.2);
      signPlate.position.set(2.85, 5.6, 9.0); signPlate.rotation.y = -0.93; this.dock.add(signPlate);
      // P7 FIX2 (F2-8): KOPER di ramp di samping ayah — keluarga naik tanpa
      // bagasi di fix1 (firsthand f250: tidak ada koper). Koper di permukaan
      // ramp (y = 1,2+(13−9,3)/8,5×6,25 = 3,92; pusat +0,16), miring ikut
      // ramp (rotation.x 0,634 = atan2(6,25, 8,5)).
      {
        const suitcase = new THREE.Group();
        suitcase.position.set(2.9, 4.08, 9.3); suitcase.rotation.x = 0.634;
        // P7 FIX2 (F2-8, revisi probe f250): koper M.dark TERBUKTI hanya kotak
        // gelap (crop f250: tidak ada gagang/klasifikasi — terbaca "kotak", bukan
        // koper). Kini kulit cokelat terang (#a8724a) + gagang BESAR + tali terang
        // agar terbaca sebagai koper dari jauh.
        const scase = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.4, 0.18), lam("suitcaseBody", () => ({ color: "#a8724a" })));
        suitcase.add(scase);
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.57, 0.08, 0.19), lam("suitcaseStrap", () => ({ color: "#e8cfa4" })));
        suitcase.add(strap);
        const shandle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.06), lam("suitcaseHandle", () => ({ color: "#5a3a22" })));
        shandle.position.set(0, 0.24, 0); suitcase.add(shandle);
        this.dock.add(suitcase);
      }
      const cart = kitClone(kit, "cart", 1.4);
      if (cart) { cart.position.set(-22, 1.2, 21); cart.rotation.y = 0.6; this.dock.add(cart); }
    }
    R.add(this.dock);

    // ---- v3 H-V3-11: gangplank (ramp dermaga -> dek) + 2 koper (id 2)
    // Ramp dari (2,1.2,13) ke (2,7.45,4.5): panjang 10,55 m, sudut 36,3°
    // (rotation.x +0,634: ujung +z turun ke dermaga, ujung -z naik ke dek).
    {
      const rampLen = Math.hypot(8.5, 6.25);
      const rampAng = Math.atan2(6.25, 8.5);
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.15, rampLen), M.wood);
      ramp.position.set(2, 4.325, 8.75);
      ramp.rotation.x = rampAng;
      this.gangplank.add(ramp);
      for (const sx of [-0.72, 0.72]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, rampLen), M.iron);
        rail.position.set(2 + sx, 4.75, 8.45);
        rail.rotation.x = rampAng;
        this.gangplank.add(rail);
      }
      for (const [sx, sz] of [[0.8, 12.5], [3.2, 13.5]] as const) {
        const bag = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.4), M.dark);
        bag.position.set(sx, 1.45, sz); bag.rotation.y = sx;
        this.gangplank.add(bag);
      }
      R.add(this.gangplank);
    }

    // ---- funnel smoke (shot 2): grey puffs above funnels 1-2 ----
    this.smokeMat = new THREE.MeshBasicMaterial({ color: "#8a8578", transparent: true, opacity: 0.45, depthWrite: false });
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(1.6 + (i % 3) * 0.7, 10, 8), this.smokeMat);
      s.frustumCulled = false; this.smoke.push(s); R.add(s);
    }
  }

  private shotSun(key: string, id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(key);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(L.az), el = THREE.MathUtils.degToRad(L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(key, v);
    return v;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], light = lightAt(id, f);
    // P7 FIX2 (F2-4): night AGRESIF — override TITANIC-ONLY (JANGAN ubah
    // bridge/lights.ts: LIGHTS/LOOK dipakai Pompeii/Bandung/Majapahit juga).
    // Fix1 (hemi 0,9/sun 4,5 → efektif 0,405/0,99) hanya +9 lum (staging f26
    // 21,2 / f720 32,5). Kini hemi 1,4/sun 6,0 (efektif 0,63/1,32) + lift/shade
    // toon diangkat agar muka/bangunan terbaca sebagai biru-bulan, bukan hitam.
    // P7 FIX4 (F2-4, staging-07: lum 5/25 — hemi/sun TIDAK sampai ke piksel,
    // 2 ronde gagal): JANGAN naikkan hemi/sun lagi. Tuasnya PALET: langit
    // (stops, di bawah) + laut (seaTex #24486e) + grade toon (lit/shade/lift)
    // + kabut + awan + bulan. Target: lum malam 35-81 → 70-110 (mendekati
    // 120; malam murni tidak akan 120 tanpa jadi siang — bar 10/25 dipikul
    // bersama shot siang/indoor/fajar).
    // P7 FIX6 (jreng, staging-08: lum 5/25 + colorful 14/25): grade lift
    // HANYA day/indoor/storm (preset frame target f325/f410/f940/f1493/f1715,
    // semua 5-16 poin di bawah 120) — shade +25% + lift +50% + charShade +0,08
    // + hemi +15% + sun +10%, DIHITUNG dari base LIGHTS[light] (titanic-only,
    // LIGHTS bersama TIDAK disentuh). lit TIDAK diubah (D2: day P95 237).
    // night + golden TIDAK disentuh (kontrol f71 malam + f500/f2270 golden).
    // BUKTI: probe f325/f410/f940/f1493/f1715 + kontrol f500/f71, ukur jreng.py.
    // P7 FIX7 (jreng PALET — shade/lift SUDAH HABIS: permukaan LIT (sunTerm≈1)
    // tidak bergerak, f325 byte-identik fix6. Tuas baru = PALET: lit (pengali
    // albedo permukaan LIT — multiplikatif, TIDAK gerus P5-95 seperti lift
    // aditif) + bounce/sat (LOOK, di bawah) + stops langit + albedo (di atas).
    // KOREKSI atas D2 (lights.ts: "lit tidak diubah, f103 P95 237"): f103 itu
    // frame KRATATAU di file bersama — bukan Titanic; lit Titanic-ONLY di sini
    // DIBUKTIKAN probe (P95 + kliping dicek di frame, bukan dari angka).
    // night + golden + dusk TIDAK disentuh (kontrol f71 + f2270).
    const litK = light === "day" ? 1.12 : light === "indoor" ? 1.12 : light === "storm" ? 1.17 : 1; // FIX7 lit: day ×1,09→1,12 / indoor ×1,06→1,12 (iterasi 2: f325 117,6→~120, f940 113,8→~120, f1715 112,1→~120) / storm ×1,17 (f1493 sudah 125,1 — JANGAN naikkan)
    const shadeK = light === "indoor" ? 1.50 : 1.25; // FIX7 shade: indoor ×1,40→1,50 (iterasi 2: air-banjir f940 + laut-teduh f1715 di sisi teduh); day/storm tetap ×1,25 (FIX6)
    const L: LightPreset = light === "night"
      ? { ...LIGHTS.night, hemiI: 1.4, sunI: 6.0, lit: [0.95, 1.0, 1.15], lift: [0.12, 0.13, 0.17], shade: [0.34, 0.38, 0.50], charTint: [0.95, 0.92, 1.0] } // P7 FIX8 (B2): charTint malam [0,85,0,9,1,05]->[0,95,0,92,1,0] — karakter dihangatkan lentera sarang (diegetik); langit/laut TIDAK disentuh.
      : (light === "day" || light === "indoor" || light === "storm")
        ? {
            ...LIGHTS[light],
            hemiI: LIGHTS[light].hemiI * 1.15, sunI: LIGHTS[light].sunI * 1.10,
            lit: [LIGHTS[light].lit[0] * litK, LIGHTS[light].lit[1] * litK, LIGHTS[light].lit[2] * litK],
            shade: [LIGHTS[light].shade[0] * shadeK, LIGHTS[light].shade[1] * shadeK, LIGHTS[light].shade[2] * shadeK],
            lift: [Math.min(0.6, LIGHTS[light].lift[0] * 1.5), Math.min(0.6, LIGHTS[light].lift[1] * 1.5), Math.min(0.6, LIGHTS[light].lift[2] * 1.5)],
            charShade: Math.min(1, LIGHTS[light].charShade + 0.08),
          }
        : LIGHTS[light];
    const night = s.night;
    // ---- camera ----
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    // ---- light rig: camera-relative sun frozen per shot; night dims it to moonlight ----
    // checklist #7: per-sub-shot preset (lightAt) drives the rig; the presets
    // carry the hemi/sun colours now (night/storm/dusk/indoor each have their
    // own) — the night flag only gates the dimming multipliers + moon/stars.
    // P7 FIX7 (jreng PALET): bounce + sat titanic-only (day/indoor/storm).
    // bounce mengangkat sisi teduh yang menghadap lensa (dek abu f410, dinding
    // f940/f1715); sat menaikkan colorful tanpa menggerakkan lum. night/golden/
    // dusk TIDAK disentuh (K = LOOK[light] apa adanya).
    const K = { ...LOOK[light] };
    if (light === "day") { K.bounce = [0.08, 0.07, 0.05]; K.sat = 1.15; }
    else if (light === "indoor") { K.bounce = [0.10, 0.08, 0.05]; K.sat = 1.08; }
    else if (light === "storm") { K.bounce = [0.05, 0.05, 0.06]; K.sat = 1.15; } // FIX7 iterasi 2: storm sat 1,05→1,15 (f1493 colorful 61,6 — dek pucat + langit badai mendominasi, butuh saturasi albedo)
    const sunDir = this.shotSun(`${id}:${light}`, id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = L.hemiI * (night ? 0.45 : 1);
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI * (night ? 0.22 : 1);
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog, sun/moon disc + halo, stars, clouds ----
    const su = this.skyMat.uniforms;
    // P7 FIX7 (jreng PALET): stops siang diangkat (zenit #2a5fb8→#3a70c4 — langit
    // 45% frame f410, lum top 97→~113) + storm sedikit (segitiga langit f1493).
    // night TIDAK disentuh (override FIX2/FIX4 dipertahankan).
    const stops = light === "night" ? ["#16263e", "#1d3557", "#3a6a9c", "#2a4a73", "#0d1828"]
      : light === "day" ? ["#d8e8fa", "#b8d2f2", "#7cade6", "#5a94dd", "#3a70c4"]
      : light === "storm" ? ["#060a16", "#0a1226", "#14263f", "#101c30", "#04060c"]
      : K.sky.c; // P7 FIX2 (F2-4): langit malam lebih terang (horizon #1e3a66→#26507f) — checklist #7: the night preset's stops ARE the old NIGHT_SKY (lights.ts LOOK.night). P7 FIX4 (F2-4): horizon #26507f→#3a6a9c + semua band diangkat ~1,5-2x — langit adalah 40-50% frame malam; shader langit unlit jadi hex ≈ on-screen. Tetap biru malam (bukan biru siang).
    stops.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    if (night) { untone(light === "storm" ? "#0a101c" : light === "dusk" ? "#241a30" : id === 9 ? "#050a14" : "#1a2c48", this.fog.color); this.fog.near = light === "storm" ? 25 : 40; this.fog.far = light === "storm" ? 220 : id === 9 ? 160 : 380; } // P7 FIX2 (F2-4): kabut malam #0a1226→#0e162e (lebih terang). P7 FIX4: #0e162e→#1a2c48 — kabut mengangkat laut/kapal jauh.
    else { untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar; }
    scene.fog = this.fog; scene.background = null;
    const showSun = light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    this.moonDisc.visible = night && id !== 9;
    this.stars.visible = night;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    if (this.moonDisc.visible) {
      const md = new THREE.Vector3(-0.45, 0.62, -0.64).normalize();
      this.moonDisc.position.copy(cam.position).addScaledVector(md, 900);
      this.moonDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(5.0))); // P7 FIX2 (F2-4): 2,6°→3,4°. P7 FIX4: 3,4°→5,0° — bulan lebih besar = titik terang diegetik di shot laut lebar.
    }
    if (this.stars.visible) this.stars.position.copy(cam.position);
    const cloudT = t * 1.5;
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[light][i % 4];
      // night dims the clouds (P7 FIX1: 0.16->0.28 — at 0.16 the clouds were
      // near-invisible, leaving the night sky a flat black void in jreng)
      // P7 FIX2 (F2-4): 0,28→0,4 (awan malam lebih terbaca)
      // P7 FIX4 (F2-4): 0,4→0,7 — awan adalah bercak terang di langit malam.
      const g = night ? 0.7 : 1.1;
      mat.color.setRGB(g, g * 0.97, g * 1.05);
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      m.position.set(Math.cos(a) * d + cloudT * 8 - 160, 120 + (i % 4) * 38, Math.sin(a) * d);
    }
    // ---- sea: gentle swell always; heave near the ship while it sinks ----
    // P7 FIX2 (F2-12): laut fajar — tukar peta ke emas saat preset golden (S10).
    // Laut malam #0e2f52 × matahari elevasi 7° = hitam pekat (firsthand f2340).
    // Tukaran sekali saat preset berubah (bukan rep() per frame).
    const golden = light === "golden";
    if (golden !== this.seaGolden) {
      this.seaGolden = golden;
      const seaMat = this.sea.material as THREE.MeshLambertMaterial;
      seaMat.map = golden ? this.seaMapGolden : this.seaMapNight;
      seaMat.needsUpdate = true;
    }
    const heave = listAt(t) / 10 + pitchAt(t) / 34;
    const pos = this.sea.geometry.attributes.position as THREE.BufferAttribute;
    {
      for (let i = 0; i < pos.count; i++) {
        const x = this.seaBase[i * 3], z = this.seaBase[i * 3 + 2];
        const d = Math.hypot(x, z);
        let y = 0.12 * Math.sin(0.08 * x + t * 0.9) * Math.cos(0.06 * z - t * 0.7);
        if (heave > 0.01) {
          const near = smooth((90 - d) / 60);
          y += heave * 0.9 * near * Math.sin(0.22 * (x + z) - t * 5) * Math.sin(0.11 * x + t * 2.3);
        }
        pos.array[i * 3 + 1] = y;
      }
      pos.needsUpdate = true;
      this.sea.geometry.computeVertexNormals();
    }
    // ---- the ship: pose per the sinking envelope; hidden in cutaway/radio/wreck shots ----
    const inRoom = id === 3 && f < 546; // RETIME Tigor: cut S3b f546 = onset "Tapi" 18,189 dtk (v2 f436)
    const shipVisible = id === 1 || id === 2 || id === 4 || id === 6 || id === 7 || (id === 3 && !inRoom); // P7 F1 (P13a): ship VISIBLE in S6 — v2 hid it, so survivors stared at nothing
    this.ship.group.visible = shipVisible;
    if (shipVisible) {
      const deg = THREE.MathUtils.degToRad;
      if (t < BREAK_T) {
        this.ship.group.rotation.set(0, 0, -deg(pitchAt(t)));
        this.ship.group.rotation.x = deg(listAt(t));
        // P7 FIX1 (R1 verdict §8.9): kapal BERBELOK setelah tabrakan — DULU
        // heading tak pernah berubah (yaw 0 selamanya), jadi S4b "tak terbaca
        // berbelok". Hard-a-starboard: haluan mengayun ke +z (menjauhi gunung
        // es di z=-14), ramp 0 -> -0,10 rad (~5,7°) selama 20 dtk sejak impact
        // 28,014 — terbaca di S7b sebagai heading yang sudah berubah.
        this.ship.group.rotation.y = t > 28.014 ? -0.10 * smooth((t - 28.014) / 20) : 0;
        this.ship.group.position.y = -sinkAt(t);
        this.ship.bow.rotation.set(0, 0, 0); this.ship.bow.position.y = 0;
        this.ship.stern.rotation.set(0, 0, 0); this.ship.stern.position.y = 0;
      } else {
        // frozen at the break pose; the halves move on their own from here
        this.ship.group.rotation.set(0, 0, -deg(18));
        this.ship.group.rotation.x = deg(10);
        this.ship.group.rotation.y = -0.10; // P7 FIX1: belokan selesai (beku di nilai akhir ramp)
        this.ship.group.position.y = -4;
        const dt = t - BREAK_T;
        this.ship.bow.rotation.z = -deg(Math.min(52, dt * 14));
        this.ship.bow.position.y = -Math.min(26, dt * 9);
        this.ship.stern.rotation.z = deg(sternPitchAt(t));
        this.ship.stern.position.y = -(sternSinkAt(t) - 4);
      }
    }
    // ---- v3: peredupan jendela + lonceng + davit + pelat diegetik + lentera sarang ----
    if (this.shipWinMat) {
      // H-V3-13: jendela meredup ikut tenggelam (sinkAt 0->30 selama S7)
      const dim = 1 - 0.8 * smooth(sinkAt(t) / 30);
      this.shipWinMat.color.setHex(0xffd98a).multiplyScalar(dim);
    }
    if (this.bell) {
      // H-V3-2: lonceng berayun saat ditarik (S4a, f687+) — ayun tumbuh ikut
      // tarikan, meredam 80f setelah S4a berakhir
      // P7 FIX4 (motion, Hukum ke-4): redam LAMA 80f MEMBUNUH gerak S4a2 —
      // lonceng berhenti tepat saat shot teriak dimulai (proyeksi S4a2 4,5).
      // Lonceng berat terus berayun ber menit-menit; redam kini ke lantai 0,4
      // (ayun ~0,12 rad bertahan lewat S4a2) — lonceng tetap bergerak
      // sepanjang shot teriak, bukan diam setelah 5f tarikan.
      const pull = id === 4 ? clamp01((f - 687) / 12) : 0;
      const decay = id === 4 && f >= 760 ? Math.max(0.4, 1 - (f - 760) / 200) : id === 4 ? 1 : 0;
      this.bell.rotation.x = 0.3 * pull * decay * Math.sin((f - 687) * 0.21);
    }
    // H-V3-8: sekoci davit turun (id 6, S6b f1220-1308) + tali memanjang mengikutinya
    this.davitGroup.visible = id === 6;
    if (this.davitBoat) {
      const boatY = id === 6 ? 7.45 - 6.95 * smooth((f - 1220) / 88) : 7.45;
      this.davitBoat.position.y = boatY;
      const len = Math.max(0.3, 8.0 - boatY);
      for (const rope of this.davitRopes) {
        rope.scale.y = len;
        rope.position.y = boatY + len / 2;
      }
    }
    if (this.plate30m) this.plate30m.visible = id === 1 && f >= 70 && f < 150;
    if (this.bowFoam) this.bowFoam.visible = id === 3 && f >= 610 && f < 677; // P7 FIX1: buih haluan hanya di S3b2 (whip ladang es)
    if (this.plate1178) this.plate1178.visible = id === 6 && f >= 1220 && f < 1308;
    // P7 FIX1 (R1 verdict §8.3): nestLight was OFF for S3b (id 3) — the
    // lookout's narration shot was lit by moonlight only. ON for id 1/3/4.
    if (this.nestLight) this.nestLight.intensity = (id === 1 || id === 3 || id === 4) ? 750 : 0; // P7 FIX9 (B2): 450->600->700->750 (C1r2, update override).
    // ---- Carpathia (shot 10 only, Tigor 74.507-79.0 s): sails away into the sunrise ----
    this.carpathia.group.visible = id === 10;
    if (this.sunGlitter) this.sunGlitter.visible = id === 10; // P7 FIX9 (M8): kilau hanya S10.
    if (id === 10) {
      const u = smooth((t - 74.507) / 4.493);
      this.carpathia.group.position.set(-36 - 10 * u, 0.15 * Math.sin(t * 1.1), -6 - 4 * u);
    }
    // ---- cutaway (shots 5 + 8): flood the 5 forward cells; in shot 5 the
    // section lists with the ship (listAt), in shot 8 the water glows and
    // spills over the bulkhead tops into cell 6 (spillAt) ----
    // v3: S5a (f<999) = RUANG MESIN (engineRoom), cutaway disembunyikan;
    // S5b (f>=999) + S8 = cutaway + ruang model (modelRoom).
    this.cutaway.visible = (id === 5 && f >= 999) || id === 8;
    this.engineRoom.visible = id === 5 && f < 999;
    if (this.engineRoom.visible && this.engineWater) {
      // H-V3-3: air naik di kaki kru (y 0,05 -> 1,0 selama S5a)
      this.engineWater.position.y = 0.05 + 0.95 * smooth((f - 890) / 109);
    }
    this.modelRoom.visible = (id === 5 && f >= 999) || id === 8;
    if (this.plate5komp) this.plate5komp.visible = id === 5 && f >= 1010 && f < 1066;
    if (this.pourStream) {
      // H-V3-5: aliran tuangan tumbuh dari mulut jug ke bawah selama S8a
      // P7 FIX2 (F2-3, revisi probe f1750): puncak y 1,95 → 1,65 (f1750 firsthand:
      // ujung atas stream melayang ~14%H DI ATAS mulut jug). Panjang penuh 1,65 m
      // (meja y=0): skala = ps × 1,65/2,3 = ps × 0,717.
      const ps = clamp01((f - 1642) / 73);
      this.pourStream.visible = id === 8 && f < 1788;
      this.pourStream.scale.y = Math.max(0.05, ps * 0.717);
      this.pourStream.position.y = 1.65 - 1.15 * this.pourStream.scale.y;
      this.pourStream.rotation.z = 0.05 * Math.sin(t * 6); // P7 FIX8 (B1): stream BERGOYANG (±0,05 rad, ~1 Hz) — tabung lurus kaku (keluhan staging-07/08) jadi hidup; puncak geser ~4 cm, tetap di mulut jug.
    }
    this.glass.visible = id === 8; // H-V3-6: gelas hanya di S8
    if (this.tableLight) this.tableLight.intensity = this.modelRoom.visible ? 220 : 0;
    if (this.furnaceLight) this.furnaceLight.intensity = this.engineRoom.visible ? 1000 : 0; // P7 FIX9 (B2): 500->650->900->1000 (C1r2, update override).
    if (id === 5 || id === 8) {
      this.cutaway.rotation.z = -THREE.MathUtils.degToRad(listAt(t) * 0.5);
      const fl = floodAt(t);
      for (const cell of this.floodCells) {
        // water block bottom-anchored: spans [0.6, 0.6 + 5.4*fl]
        cell.scale.y = Math.max(0.01, fl);
        cell.position.y = 0.6 + 2.7 * cell.scale.y;
        cell.material = id === 8 ? this.waterGlow : this.waterMat;
        // P7 F1 (V5-3): counter-rotate the water so it stays LEVEL while the
        // cutaway group lists (listAt*0.5) — water does not tilt with the ship.
        cell.rotation.z = THREE.MathUtils.degToRad(listAt(t) * 0.5);
      }
      this.spill.visible = id === 8;
      if (id === 8) {
        const sp = spillAt(t);
        // P7 FIX1: busur lengkung tumbuh dari puncak (-10,5, 6,3) — tiap
        // segmen diskala tentang puncak (bukan pusatnya sendiri) jadi
        // sambungan busur tak pernah putus di sp parsial; skala X/Y saja,
        // Z tetap 1 (kedalaman 1,5 tetap menonjol dari muka sel).
        const s2 = Math.max(0.05, sp);
        for (const seg of this.spillArc) {
          const c = seg.userData.crest as { dx: number; dy: number };
          seg.scale.set(s2, s2, 1);
          seg.position.set(-10.5 + c.dx * s2, 6.3 + c.dy * s2, 0);
        }
        // tetesan: muncul saat aliran terbentuk (sp>0,4), jatuh berulang
        // 3,4 -> 1,2 di bawah ujung busur (x ~-7,5), fase bergantian.
        for (let i = 0; i < this.spillDrops.length; i++) {
          const drop = this.spillDrops[i];
          drop.visible = sp > 0.4;
          if (drop.visible) {
            const cycle = ((t * 1.5 + i * 0.55) % 1);
            drop.position.set(-7.5 + i * 0.12, 3.4 - cycle * 2.2, 0);
            const ds = 0.7 + 0.3 * (1 - cycle);
            drop.scale.setScalar(ds);
          }
        }
        this.spillCell.scale.y = Math.max(0.01, sp * 0.55);
        this.spillCell.position.y = 0.6 + 2.7 * this.spillCell.scale.y;
      }
    }
    // ---- radio room (shot 3a) ----
    this.radioRoom.visible = inRoom;
    if (inRoom && this.lever) {
      // P7 F1 (H4): the telegraph lever taps on each of the 3 SFX clicks
      // (15.921 / 17.139 / 17.969 s, Tigor) — same clock as the operator's
      // reachK pulse (cast.ts), so hands + key read as one act.
      let tap = 0;
      for (const tc of [15.921, 17.139, 17.969]) {
        const dt = Math.abs(t - tc);
        if (dt < 0.22) tap = Math.max(tap, 1 - dt / 0.22);
      }
      this.lever.rotation.z = 0.15 - 0.25 * tap; // P7 FIX1: baseline 0,4->0,15 (ikut konstruktor — tuas tak lagi melintasi mulut operator)
    }
    // v3: kertas ke-7 muncul f>=530 (utusan menempelkannya); satu kertas meja hilang f>=530
    if (this.radioWallPapers[6]) this.radioWallPapers[6].visible = inRoom && f >= 530;
    if (this.radioDeskPapers[3]) this.radioDeskPapers[3].visible = f < 530;
    // P7 FIX1: surat utusan mendarat di meja f>=538 (handover selesai ~f537)
    if (this.radioDeskLetter) this.radioDeskLetter.visible = inRoom && f >= 538;
    if (this.radioLight) this.radioLight.intensity = inRoom ? 180 : 0;
    // ---- icebergs (shots 3b-4): drift toward the ship, bob on the swell ----
    const iceVisible = (id === 3 && !inRoom) || id === 4;
    for (let i = 0; i < this.icebergs.length; i++) {
      const g = this.icebergs[i];
      g.visible = iceVisible;
      if (iceVisible) {
        const drift = iceDriftAt(t);
        g.position.x = [26, -22, 48, 33][i] - drift * (i === 0 ? 1 : 0.4); // P7 FIX6: berg ke-4 x=33 (POV S3b)
        g.position.y = 0.15 * Math.sin(t * 0.9 + i * 2.1);
        g.rotation.z = 0.02 * Math.sin(t * 0.7 + i);
      }
    }
    // v3: floes kecil (ladang es S3b2 + S4)
    const floeVisible = (id === 3 && !inRoom) || id === 4;
    for (let i = 0; i < this.floes.length; i++) {
      const g = this.floes[i];
      g.visible = floeVisible;
      if (floeVisible) g.position.y = 0.1 * Math.sin(t * 0.9 + i * 1.7);
    }
    // ---- ice chunks (shot 4b): fall to the deck at 28.814/29.514/30.114 s (Tigor) ----
    for (let i = 0; i < this.iceChunks.length; i++) {
      const ch = this.iceChunks[i];
      const tc = [28.814, 29.514, 30.114][i];
      ch.visible = id === 4 && t >= tc;
      if (ch.visible) {
        const dt = t - tc;
        // P7 FIX1: jatuh 4,9->3,0 (jatuh ~0,9 dtk, bukan 0,7 — sempat terbaca
        // di udara) + sandar y 8,0->8,3 (r 1,0 tak tenggelam di dek 7,45).
        ch.position.y = Math.max(8.3, 10.5 - 3.0 * dt * dt);
        ch.rotation.x = dt * 3;
      }
    }
    // ---- lifeboats (shots 6 + foreground 7): bob + drift away from the wreck site ----
    const boatVisible = id === 6 || id === 7;
    for (let i = 0; i < this.boats.length; i++) {
      const b = this.boats[i];
      b.visible = boatVisible;
      if (boatVisible) {
        const drift = boatDriftAt(t);
        const [bx, bz] = this.boatBase[i];
        b.position.set(bx - drift * 0.7, 0.1 + 0.12 * Math.sin(t * 1.1 + i * 2.1), bz + drift * 0.25);
        b.rotation.z = 0.04 * Math.sin(t * 0.9 + i);
      }
    }
    // v3 H-V3-7: ember naik-turun + miring menuang mengikuti siklus timba
    // (45f; S6a f0=1133, S7c f0=1530); H-V3-13 lentera sekoci menyala id 6+7
    if (this.bucket) {
      const f0 = id === 6 ? 1133 : id === 7 ? 1530 : -1;
      const active = (id === 6 && f < 1220) || (id === 7 && f >= 1530 && f < 1586);
      if (active && f0 >= 0) {
        const s = Math.sin((2 * Math.PI * (f - f0)) / 45);
        this.bucket.position.y = 0.3 + 0.4 * Math.max(0, s);
        this.bucket.rotation.z = 0.8 * Math.max(0, (s - 0.8) / 0.2);
      } else {
        this.bucket.position.y = 0.3;
        this.bucket.rotation.z = 0;
      }
    }
    if (this.boatLight) this.boatLight.intensity = boatVisible ? 200 : 0;
    // ---- the wreck (shot 9): seabed, broken bow, marine snow ----
    this.wreck.visible = id === 9;
    if (id === 9 && this.snowPts) {
      // P7 F1 (H16): marine snow falls slowly (Pompeii ashFall pattern) —
      // v2 snow was frozen in place.
      const pos = this.snowPts.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) pos.array[i * 3 + 1] = -6 - ((this.snowBase[i] + t * 0.5) % 14);
      pos.needsUpdate = true;
    }
    // v3 H-V3-9: kokpit hanya S9a (f<2076); badan kapal selam + koran hanya S9b/S9b2 (f>=2076)
    this.cockpit.visible = id === 9 && f < 2076;
    if (this.sub) this.sub.visible = id === 9 && f >= 2076;
    if (this.newspaper) this.newspaper.visible = id === 9 && f >= 2076;
    if (this.panelLight) this.panelLight.intensity = this.cockpit.visible ? 150 : 0;
    // P7 FIX9 (M2): lampu pendulum berayun ±0,08 rad, periode ~50f (S9a saja).
    if (this.cockpitLampGroup) this.cockpitLampGroup.rotation.z = (id === 9 && f < 2076) ? 0.08 * Math.sin((2 * Math.PI * (f - 1944)) / 50) : 0;
    if (this.cockpitCone && id === 9) {
      // sapuan cahaya: S9a satu sapuan penuh (sinus setengah periode),
      // S9b/S9b2 sapuan kontinu — cahaya melewati koran
      this.cockpitCone.rotation.z = f < 2076 ? 0.9 + 0.35 * Math.sin(((f - 1944) / 132) * Math.PI) : 0.9 + 0.35 * Math.sin(t * 0.5);
    }
    // ---- distress rocket (shot 7) ----
    const rk = rocketAt(t);
    this.rocket.visible = rk.y > -50;
    if (this.rocket.visible) {
      this.rocket.position.set(6, rk.y, 4);
      const s = 0.9 + rk.burst * 2.2;
      this.rocket.scale.setScalar(s);
      (this.rocket.material as THREE.MeshBasicMaterial).color.set(rk.burst > 0.5 ? "#ff6a3a" : "#ff3a2a");
      this.rocketLight.position.copy(this.rocket.position);
      this.rocketLight.intensity = 60 + rk.burst * 740; // P7 FIX8 (B2, f1493): burst 400->740 (max 800) — roket distress MEMANG terang merah; wash merah di buritan/laut menaikkan colorful storm.
    } else {
      this.rocketLight.intensity = 0;
    }
    // P7 FIX9 (B2): breakLight mengikuti burst roket (0 bila roket tak terlihat).
    // KOREKSI C1r (diagnosis firsthand: f1493 byte-identik — kapal TENGGELAM
    // 14 m di f1493 (sinkAt), jadi lampu di (0,12,0) TETAP 17 m di atas kapal
    // = wash ~4,7, no-op seperti rocketLight. Kini y mengikuti sinkAt).
    if (this.breakLight) {
      this.breakLight.intensity = rk.burst * 450;
      this.breakLight.position.y = 12 - sinkAt(t);
    }
    // P7 FIX9 (B2, f1493): celah merah menyala — terlihat hanya saat burst
    // roket (f1490-1510), y mengikuti sink kapal (+16 = di dalam frame S7b),
    // z=5 (di depan muka lambung). OPAK (C1r9).
    // KOREKSI C1r12 (diagnosis firsthand: bola di (0,2,5) TAK muncul tapi bola
    // di (0,4,10) MUNCUL — (0,2,5) = 23° ke kanan, DI LUAR half-FOV horizontal
    // 14,5° (portrait 9:16); kamera S7b membidik x=-4,43 (kiri titik patah
    // x=0). Kini x=-4 (di buritan dekat patah, ~4° = dekat tengah frame).
    if (this.breakGlow) {
      const b = rk.burst;
      this.breakGlow.visible = b > 0.05;
      this.breakGlow.position.y = -sinkAt(t) + 16;
      void b;
    }
    // ---- dock (shot 2) + funnel smoke rising ----
    this.dock.visible = id === 2;
    this.gangplank.visible = id === 2; // v3 H-V3-11
    for (let i = 0; i < this.smoke.length; i++) {
      const s = this.smoke[i];
      s.visible = id === 2;
      if (id === 2) {
        const u = ((t * 0.25 + i * 0.17) % 1);
        const fx = i % 2 === 0 ? -14 : -4;
        s.position.set(fx + u * 3, 19 + u * 12, (i % 3 - 1) * 1.5);
        s.scale.setScalar(0.6 + u * 1.6);
        this.smokeMat.opacity = 0.45 * (1 - u);
      }
    }
    // ---- cast ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = titanicStage(id, t, { pos: cam.position, right });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = light === "golden" ? "#ffcf9e" : "#ffffff";
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      if (a.mat.emissiveMap) a.mat.emissive.set(tint);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(!!p.soft);
      e.mesh.visible = true;
      e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e.mesh.quaternion.copy(cam.quaternion); e.mesh.rotateZ(p.rot ?? 0); }
      e.mesh.scale.set(p.w, p.h, 1);
      fused.push(e);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e of fused) e.bind();
    noInkFallback(this.root);
    return focus;
  }
}
