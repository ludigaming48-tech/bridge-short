// Bandung 1946 as one three.js scene: a divided city (British north / TRI south
// split by the railway), the ultimatum post, the MP3 council pavilion, the
// evacuation road south to the hills, the burning south side, the Dayeuhkolot
// powder depot, and modern Bandung for the closing shot.
// v2 (NASKAH-08-BANDUNG-V2.md): Pak Darma's shop just south of the railway
// (the boundary line), a GLOWING boundary line (shot 2) + GLOWING 12 km fire
// line (shot 7) as diagram-in-the-world, a wall clock at the ultimatum post
// (shot 3), a map lying on the council table (shot 4, diegetic prop — NOT a
// board at the frame edge), and `night` dimming for the fire shots 6-8.
// 10 DIFFERENT sets (format baru 2 Des 14:40) — per-shot visibility switches the
// dressing; 1946 houses + shop hide in shot 10, modern blocks only appear in shot 10.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function).
// Fire is emissive additive planes + a blast sprite + (P8 H9) a flickering
// orange PointLight at the active fire (S6 shop / S7 city / S8 depot); smoke
// columns rise in shots 7 and 9. P8 H6/H7: shockwave ring (S8) + ember streaks
// (S6/S8). P8 P18/P7: diegetic text plates (makeTextPlate, port p7-titanic) +
// glowing evacuation route line (S2/S5).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { V, lam, Kit, kitClone } from "../bridge/build";
import { ctex, stoneHD, cobbleHD, grassHD, cloudHD } from "../bridge/paint";
import { LIGHTS, LOOK, LightPreset } from "../bridge/lights";
import { TONE, CHAR, untone } from "../bridge/shade";
import { NOINK, noInkFallback } from "../bridge/ink";
import { Pool, Actor, Fx, bandungStage } from "./cast";
import { FPS, SHOTS, SHOT_STARTS_S, SHOP_POS, camAt, fireAt, blastAt, fuseSpark, smooth, clamp01, evacSlot, V3, ShotDef } from "./story";

const KENNEY = ["tree_oak", "tree_default", "tree_detailed", "tree_cone", "tree_fat", "plant_bushDetailed", "plant_bush", "lantern", "cart", "stall-green", "stall-red"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    kitP = Promise.all(KENNEY.map((n) => loader.loadAsync(staticFile(`bridge/kenney/${n}.glb`)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const)))
      .then((list) => Object.fromEntries(list.filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit);
  }
  return kitP;
};

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});

// P8 (port p7-titanic H10): pelat teks diegetik — tekstur canvas 512x256
// (rasio 2:1), bg krem + fg hijau gelap, huruf kapital tebal yang mengecil
// otomatis bila terlalu lebar. Teks yang hidup di dunia, BUKAN overlay —
// sintesis studi Cashiers/Katanya (P7). Spec K7 terkoreksi: kotak krem
// ~(240,240,208), teks hijau gelap.
const makeTextPlate = (key: string, lines: string[], w: number, h: number, bg = "#f0ead0", fg = "#1f4d2e") => {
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
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
};

type Mats = Record<string, THREE.Material>;

export class BandungWorld {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden" | "dusk" | "indoor" | "night" | "storm", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private houses46 = new THREE.Group();
  private modern = new THREE.Group();
  private tent = new THREE.Group();
  private pavilion = new THREE.Group();
  private depot = new THREE.Group();
  private hills = new THREE.Group();
  private shop = new THREE.Group();
  private boundaryMesh: THREE.Mesh;
  private boundaryMat: THREE.MeshBasicMaterial;
  private fireLineMesh: THREE.Mesh;
  private fireLineMat: THREE.MeshBasicMaterial;
  private labels: { obj: THREE.Object3D; f0: number; f1: number }[] = [];
  private routeMesh: THREE.Mesh;
  private routeMat: THREE.MeshBasicMaterial;
  private shockRing: THREE.Mesh;
  private shockMat: THREE.MeshBasicMaterial;
  private embers6: THREE.LineSegments;
  private embers7: THREE.LineSegments;
  private embers8: THREE.LineSegments;
  private fireLight: THREE.PointLight;
  private torchLight: THREE.PointLight;
  private debris: THREE.Mesh[] = [];
  private cart: THREE.Object3D | null = null;
  private fuseCord: THREE.Mesh | null = null; // rev6: sumbu S8 (depot → jalan)
  private fuseSparkMesh: THREE.Mesh | null = null; // rev6: percikan berjalan di sumbu
  private car10: THREE.Group | null = null; // rev6: mobil S10 (melintas jalan)
  private fireGlow = new THREE.Group();
  private fireMat: THREE.MeshBasicMaterial;
  private fireMatY: THREE.MeshBasicMaterial; // rev7: inti api kuning (variasi warna, pecah bidang oranye datar S7b).
  private smoke = new THREE.Group();
  private smoke6 = new THREE.Group(); // rev5: asap S6 (2 kolom di atas toko)
  private smokeMat!: THREE.MeshBasicMaterial; // rev5: material asap (untuk napas opacity)
  private blastSprite: THREE.Sprite;
  private blastMat: THREE.SpriteMaterial;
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
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)), dusk: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.dusk.cloud)), indoor: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.indoor.cloud)), night: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.night.cloud)), storm: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.storm.cloud)) };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- materials ----
    M.plaster = lam("plasterBdg", () => ({ map: stoneHD("plasterBdg", ["#f2e8d5", "#e8dcc2", "#f7f0e0", "#dccfb2"], "#b8a988") }));
    M.plaster2 = lam("plaster2Bdg", () => ({ map: stoneHD("plaster2Bdg", ["#e8d8c0", "#dfcdb2", "#efe2c8", "#c9b894"], "#b3a184") }));
    M.roof = lam("roofBdg", () => ({ color: "#a8442e" }));
    M.roof2 = lam("roof2Bdg", () => ({ color: "#7a4a30" }));
    M.wood = lam("woodBdg", () => ({ map: stoneHD("woodBdg", ["#8a6a44", "#7d5f3c", "#96744e", "#745736"], "#5d4526") }));
    M.iron = lam("ironBdg", () => ({ color: "#3d414c" }));
    M.dark = lam("darkBdg", () => ({ color: "#2a2622" }));
    M.road = lam("roadBdg", () => ({ color: "#5a564e" }));
    M.railbed = lam("railbedBdg", () => ({ color: "#4a4238" }));
    M.khaki = lam("khakiBdg", () => ({ color: "#9a8f68" }));
    M.flag = new THREE.MeshBasicMaterial({ color: "#b03a3a" });
    M.glass = lam("glassBdg", () => ({ color: "#7fa8c8" }));
    M.modern = lam("modernBdg", () => ({ map: stoneHD("modernBdg", ["#e8e4da", "#ddd8cc", "#f0ece2", "#cfc8b8"], "#a89e8a") }));
    M.grass = lam("grassHD", () => ({ map: grassHD() }));
    M.cobble = lam("cobbleHD", () => ({ map: cobbleHD() }));
    M.crate = lam("crateBdg", () => ({ color: "#8a6f42" }));
    M.clockFace = lam("clockBdg", () => ({ color: "#f2ead8" }));
    M.awning = lam("awningBdg", () => ({ color: "#b03a3a" }));
    M.map = lam("mapBdg", () => ({
      map: ctex("mapBdg", 256, 160, (g) => {
        g.fillStyle = "#e8dcc2"; g.fillRect(0, 0, 256, 160);
        g.fillStyle = "#9aa578"; g.fillRect(0, 84, 256, 76); // TRI south, green
        g.fillStyle = "#c9b48a"; g.fillRect(0, 0, 256, 76); // British north, khaki
        g.strokeStyle = "#b03a3a"; g.lineWidth = 4; g.setLineDash([10, 6]);
        g.beginPath(); g.moveTo(0, 80); g.lineTo(256, 80); g.stroke(); // boundary line
        g.setLineDash([]);
        g.fillStyle = "#3d414c";
        for (const [x, y] of [[40, 40], [120, 30], [200, 50], [60, 120], [150, 115], [210, 130]] as const) {
          g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fill();
        }
        g.strokeStyle = "#3d414c"; g.lineWidth = 2;
        g.beginPath(); g.moveTo(20, 140); g.lineTo(90, 100); g.lineTo(170, 120); g.lineTo(236, 95); g.stroke(); // road south
      }),
    }));
    for (const [m, r] of [[M.cobble, 7], [M.grass, 45]] as const) {
      const mm = m as THREE.MeshLambertMaterial;
      if (mm.map) { mm.map.wrapS = mm.map.wrapT = THREE.RepeatWrapping; mm.map.repeat.set(r, r); }
    }

    // ---- ground: grass far out; streets + railway as flat boxes ----
    const grassG = new THREE.PlaneGeometry(900, 900); grassG.rotateX(-Math.PI / 2);
    const grass = new THREE.Mesh(grassG, M.grass); grass.position.y = -3.0; grass.receiveShadow = true; R.add(grass);
    const streetX = new THREE.Mesh(new THREE.BoxGeometry(110, 0.12, 9), M.cobble); streetX.position.set(0, 0.06, 10); streetX.receiveShadow = true; R.add(streetX);
    const roadZ = new THREE.Mesh(new THREE.BoxGeometry(8, 0.12, 62), M.road); roadZ.position.set(0, 0.06, 50); roadZ.receiveShadow = true; R.add(roadZ);
    const railbed = new THREE.Mesh(new THREE.BoxGeometry(110, 0.16, 12), M.railbed); railbed.position.set(0, 0.08, 0); railbed.receiveShadow = true; R.add(railbed);
    for (const z of [-1.6, 1.6]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(110, 0.1, 0.35), M.iron); rail.position.set(0, 0.18, z); R.add(rail);
    }

    // ---- sandbags + barrier at the boundary line (shot 2, ground angle S2b) ----
    for (const [sx, sz] of [[2.5, 2], [-2.5, -2]] as const) {
      for (let k = 0; k < 3; k++) {
        const sack = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.35, 0.5), M.khaki);
        sack.position.set(sx + (k % 2) * 0.4 - 0.2, 0.18 + Math.floor(k / 2) * 0.36, sz);
        sack.rotation.y = (sx * 3 + k) % 1; sack.castShadow = true; R.add(sack);
      }
    }
    const barrier = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 0.14), M.flag);
    barrier.position.set(0, 0.9, 0); barrier.castShadow = true; R.add(barrier);
    for (const px of [-1.5, 1.5]) {
      const bpost = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.12), M.wood);
      bpost.position.set(px, 0.45, 0); R.add(bpost);
    }

    // ---- 1946 houses: north (British side) + south (TRI side), road gap at |x|<5, z>18 ----
    const wallCols = [M.plaster, M.plaster2];
    const roofCols = [M.roof, M.roof2];
    let hi = 0;
    for (let gx = -44; gx <= 44; gx += 8) {
      for (const gz of [-36, -28, -20, -12, 12, 20, 28, 36]) {
        if (Math.abs(gx) < 5 && gz > 10) continue; // evacuation road gap
        // rev6 (R3 gate: S3 VOID — rumah grid(-12,-12) menutup kedua pria
        // dengan PINTU gelapnya (0,07 m di depan bidang British), rumah
        // grid(-4,-12) menutup jam S3b): dua grid ini DIHAPUS dari loop.
        // hi++ tetap jalan agar hash rumah-rumah lain TIDAK bergeser.
        if ((gx === -12 && gz === -12) || (gx === -4 && gz === -12)) { hi++; continue; }
        if (hh(gx * 3 + gz, 1) < 0.25) continue;
        const w = 4 + hh(hi, 2) * 2.5, h = 3 + hh(hi, 3) * 1.5, d = w * 0.8;
        const x = gx + (hh(hi, 4) - 0.5) * 3, z = gz + (hh(hi, 5) - 0.5) * 2;
        const g = new THREE.Group();
        const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallCols[hi % 2]);
        walls.position.y = h / 2; walls.castShadow = true; walls.receiveShadow = true; g.add(walls);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.72, 1.9, 4), roofCols[hi % 2]);
        roof.position.y = h + 0.95; roof.rotation.y = Math.PI / 4 + (hh(hi, 6) - 0.5) * 0.4; roof.castShadow = true; g.add(roof);
        const door = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.9, 0.2), M.dark);
        door.position.set(0, 0.95, d / 2 + 0.06); g.add(door);
        g.position.set(x, 0, z); g.rotation.y = (hh(hi, 7) - 0.5) * 0.3;
        this.houses46.add(g);
        hi++;
      }
    }
    R.add(this.houses46);

    // ---- Pak Darma's shop (shots 1-9): toko kelontong just south of the railway,
    // front wall facing north toward the boundary line. Darma stands at (0.5, 0, 5).
    {
      const [sx, , sz] = SHOP_POS;
      const walls = new THREE.Mesh(new THREE.BoxGeometry(4.5, 3.2, 3), M.plaster);
      walls.position.set(sx, 1.6, sz); walls.castShadow = true; walls.receiveShadow = true; this.shop.add(walls);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.7, 4), M.roof);
      roof.position.set(sx, 4.05, sz); roof.rotation.y = Math.PI / 4; roof.castShadow = true; this.shop.add(roof);
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 0.2), M.dark);
      door.position.set(sx, 1.0, sz - 1.56); this.shop.add(door);
      const awning = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.1, 1.4), M.awning);
      awning.position.set(sx, 2.7, sz - 2.0); awning.rotation.x = 0.35; awning.castShadow = true; this.shop.add(awning);
      for (const [x, y, z] of [[-2.8, 0.55, 6.8], [2.6, 0.5, 7.0], [-2.5, 1.5, 6.9]] as const) {
        const c = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 1.0), M.crate);
        c.position.set(x, y, z); c.rotation.y = (x * 7) % 1; c.castShadow = true; this.shop.add(c);
      }
      const lamp = kitClone(kit, "lantern", 2.0);
      if (lamp) { lamp.position.set(2.2, 0, 6.6); this.shop.add(lamp); }
      // P8 21.00 (bar L 05:22/05:28): jam dinding toko — penanda "pukul sembilan"
      // (S6, kata 35,86-36,06 dtk) + terlihat di S1. Jarum tetap 21.00 (jam 9 ke
      // kiri, menit ke atas) — preseden jam S3 (tengah malam). Benda dunia
      // permanen (bukan label P21 yang muncul/hilang). Posisi (-1,2, 2,6, 6,35):
      // di bingkai S1a/S6a (8°/23,5° off-axis), TIDAK menutupi wajah Darma.
      const sc = new THREE.Group();
      sc.position.set(-1.2, 2.6, 6.35); sc.rotation.y = Math.PI;
      const srim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 24), M.dark);
      srim.rotation.x = Math.PI / 2; srim.position.z = -0.02; sc.add(srim);
      const sface = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.07, 24), M.clockFace);
      sface.rotation.x = Math.PI / 2; sc.add(sface);
      const smin = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.22, 0.03), M.dark);
      smin.position.set(0, 0.1, 0.05); sc.add(smin);
      const shr = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.03), M.dark);
      shr.position.set(-0.07, 0, 0.05); shr.rotation.z = Math.PI / 2; sc.add(shr);
      this.shop.add(sc);
    }
    R.add(this.shop);

    // ---- modern Bandung (shot 10 only): taller glass + plaster blocks near the centre ----
    const modernSpots: [number, number, number, number][] = [
      [-18, -12, 10, 16], [16, -14, 14, 20], [-24, 6, 8, 12], [22, 8, 12, 18], [-10, 16, 9, 11], [12, 18, 10, 14],
    ];
    for (const [x, z, w, h] of modernSpots) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w * 0.8), M.modern);
      b.position.set(x, h / 2, z); b.castShadow = true; b.receiveShadow = true; this.modern.add(b);
      const top = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, 1.2, w * 0.6), M.glass);
      top.position.set(x, h + 0.6, z); this.modern.add(top);
    }
    R.add(this.modern);

    // ---- British ultimatum post (shots 2-3): khaki tent + flag pole + table ----
    {
      const tent = new THREE.Mesh(new THREE.ConeGeometry(3.2, 3.2, 4), M.khaki);
      tent.position.set(-14, 1.6, -14); tent.rotation.y = Math.PI / 4; tent.castShadow = true; this.tent.add(tent);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 5.5, 6), M.wood);
      pole.position.set(-10.5, 2.75, -14); this.tent.add(pole);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.0), M.flag);
      flag.position.set(-9.6, 4.9, -14); flag.rotation.y = Math.PI / 2; this.tent.add(flag);
      const table = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 1.1), M.wood);
      table.position.set(-13, 0.85, -11); table.castShadow = true; this.tent.add(table);
      for (const [dx, dz] of [[-0.9, -0.4], [0.9, -0.4], [-0.9, 0.4], [0.9, 0.4]] as const) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.85, 0.1), M.wood);
        leg.position.set(-13 + dx, 0.42, -11 + dz); this.tent.add(leg);
      }
      // wall clock on a post beside the table — hands just before midnight
      // (the ultimatum deadline, shot 3 second angle)
      // rev6 (stills uji f605: tiang 3,2 m menembus PUSAT piringan — jarum
      // tersembunyi di balik tiang; jarum 7 cm terlalu tipis): tiang DIPENDEK
      // jadi 2,2 m (ujung di tepi bawah piringan y=2,2 — menopang jam dari
      // bawah, tidak menutupi muka) + jarum DILEBARKAN (0,07/0,08→0,12).
      const clockPost = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.2, 6), M.wood);
      clockPost.position.set(-10.8, 1.1, -11.8); this.tent.add(clockPost);
      const cg = new THREE.Group();
      cg.position.set(-10.8, 3.2, -11.8); cg.rotation.y = Math.PI / 4;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.1, 24), M.dark);
      rim.rotation.x = Math.PI / 2; rim.position.z = -0.03; cg.add(rim);
      const face = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.12, 24), M.clockFace);
      face.rotation.x = Math.PI / 2; cg.add(face);
      const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.75, 0.05), M.dark);
      minHand.position.set(0, 0.32, 0.09); cg.add(minHand);
      const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.05), M.dark);
      hourHand.position.set(0, 0.2, 0.09); hourHand.rotation.z = 0; cg.add(hourHand); // rev7 (R4: jam 11:00 statis, bukan tengah malam — jarum pendek rotZ 0,35→0 (di 12) + posisi x -0,1→0 + lebar 0,12→0,14 (terbedakan dari jarum panjang). Kini 00:00: kedua jarum di 12.
      this.tent.add(cg);
    }
    R.add(this.tent);

    // ---- MP3 council pavilion (shot 4): open bale — 4 posts, pitched roof, round table ----
    {
      for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]] as const) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.6, 6), M.wood);
        post.position.set(14 + dx, 1.8, 18 + dz); post.castShadow = true; this.pavilion.add(post);
      }
      const roof = new THREE.Mesh(new THREE.ConeGeometry(5.2, 2.2, 4), M.roof);
      roof.position.set(14, 4.7, 18); roof.rotation.y = Math.PI / 4; roof.castShadow = true; this.pavilion.add(roof);
      // rev6 Tier B: tiang foreground S4a — (11,9,0,10): tepi kanan-bawah
      // bingkai S4a (kamera (7,3,7)→(14,1,5,18)), 0,4× jarak fokus.
      const fgPost = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 4, 8), M.wood);
      fgPost.position.set(11.9, 2, 10); fgPost.castShadow = true; this.pavilion.add(fgPost);
      const table = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.25, 16), M.wood);
      table.position.set(14, 0.85, 18); table.castShadow = true; this.pavilion.add(table);
      const tleg = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 0.85, 8), M.dark);
      tleg.position.set(14, 0.42, 18); this.pavilion.add(tleg);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + 0.4;
        const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.5, 10), M.wood);
        stool.position.set(14 + Math.sin(a) * 2.2, 0.25, 18 + Math.cos(a) * 2.2); this.pavilion.add(stool);
      }
      // map of the divided city lying flat on the council table (shot 4) —
      // a diegetic prop at the centre of the scene, NOT a board at the frame edge
      const mapGeo = new THREE.PlaneGeometry(2.4, 1.6); mapGeo.rotateX(-Math.PI / 2);
      const map = new THREE.Mesh(mapGeo, M.map);
      map.position.set(14, 1.0, 18); this.pavilion.add(map);
    }
    R.add(this.pavilion);

    // ---- Dayeuhkolot powder depot (shots 1-9): warehouse + crates ----
    {
      const hall = new THREE.Mesh(new THREE.BoxGeometry(9, 4.5, 6), M.plaster2);
      hall.position.set(-18, 2.25, 34); hall.castShadow = true; hall.receiveShadow = true; this.depot.add(hall);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.5, 6.6), M.roof2);
      roof.position.set(-18, 4.75, 34); roof.castShadow = true; this.depot.add(roof);
      const door = new THREE.Mesh(new THREE.BoxGeometry(2.0, 3.0, 0.25), M.dark);
      door.position.set(-18, 1.5, 37.1); this.depot.add(door);
      const crates: [number, number, number][] = [[-13.5, 0.6, 38.5], [-12.2, 0.5, 37.6], [-13.2, 1.7, 38.2], [-22.5, 0.55, 38], [-21.2, 0.5, 37.2]];
      for (const [x, y, z] of crates) {
        const c = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), M.crate);
        c.position.set(x, y, z); c.rotation.y = (x * 7) % 1; c.castShadow = true; this.depot.add(c);
      }
      // rev6 (R3 gate: S8fuse f1533 = dinding biru gelap, TIDAK ADA sumbu —
      // "fuse" hanya billboard statis + insertCU; percikan sudah 4,4 m dari
      // titik bingkai): sumbu DIBANGUN — silinder r=0,05, 12,5 m dari
      // (-18,0,5,50) ke pintu gudang (-18,0,5,37,5), kuning terang #ffd76a
      // (basic, tak kena cahaya malam) + percikan bola r=0,12 yang berjalan
      // di sepanjangnya (fuseSpark, story.ts — single source of truth).
      // KOREKSI stills uji f1533: rute LURUS ke utara (dulu diagonal —
      // kamera tracking menabrak rumah (−8,28)); arah DIBALIK (dulu menjauhi
      // gudang — percikan HARUS tiba di pintu f1557 lalu ledakan).
      const fuseDir = new THREE.Vector3(0, 0, -1);
      const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 12.5, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd76a") }));
      fuse.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), fuseDir);
      fuse.position.set(-18, 0.5, 43.75); this.depot.add(fuse); this.fuseCord = fuse;
      const spark = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe9a8") }));
      spark.position.set(-18, 0.5, 50); this.depot.add(spark); this.fuseSparkMesh = spark;
    }
    R.add(this.depot);

    // ---- hills south (evacuation destination + dawn hill) ----
    for (const [x, z, r, h] of [[-30, 82, 26, 16], [10, 88, 32, 20], [48, 80, 22, 13], [-58, 74, 20, 11]] as const) {
      const hill = new THREE.Mesh(new THREE.ConeGeometry(r, h, 20), M.grass);
      hill.position.set(x, h / 2 - 3, z); hill.receiveShadow = true; this.hills.add(hill);
    }
    R.add(this.hills);

    // ---- fire glow: additive orange planes over the south houses (scaled by fireAt) ----
    // rev7 (R4 gate: S7b "bidang api oranye datar ~55% frame" — 14 bidang oranye SERAGAM (4,5×6 m, satu warna) + garis api lebar 3,2 m = wash warna, bukan api berbentuk. Kini: 2 warna (oranye + kuning inti) + 2 ukuran (4,5×6 / 3×4,5) berselang-seling + garis api dipersempit 3,2→2,2 m — api punya variasi warna/tinggi, bidang pecah.
    this.fireMat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff7a1a"), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    this.fireMatY = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffcf5a"), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const fireSpots: [number, number][] = [[-28, 14], [-16, 20], [-6, 14], [4, 22], [14, 16], [24, 24], [30, 14], [-22, 30], [8, 32], [20, 32], [-10, 26], [2, 14], [0, 8], [-4, 8]];
    fireSpots.forEach(([x, z], idx) => {
      const isCore = idx % 2 === 1;
      const p = new THREE.Mesh(new THREE.PlaneGeometry(isCore ? 3 : 4.5, isCore ? 4.5 : 6), isCore ? this.fireMatY : this.fireMat);
      p.position.set(x, 3, z); p.rotation.y = (x * 13 + z * 7) % 3; this.fireGlow.add(p);
    });
    R.add(this.fireGlow);

    // ---- diagram = world: GLOWING boundary line over the railway (shot 2) +
    // GLOWING 12 km fire line east-west over the south city (shot 7) ----
    this.boundaryMat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#7fd4ff"), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const bGeo = new THREE.PlaneGeometry(110, 1.4); bGeo.rotateX(-Math.PI / 2);
    this.boundaryMesh = new THREE.Mesh(bGeo, this.boundaryMat);
    this.boundaryMesh.position.set(0, 0.35, 0); this.boundaryMesh.layers.set(NOINK); R.add(this.boundaryMesh);
    this.fireLineMat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff5a1a"), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const flGeo = new THREE.PlaneGeometry(110, 2.2); flGeo.rotateX(-Math.PI / 2); // rev7: lebar 3,2→2,2 m (R4: garis api lebar = bagian dari wash oranye datar S7b).
    this.fireLineMesh = new THREE.Mesh(flGeo, this.fireLineMat);
    this.fireLineMesh.position.set(0, 1.2, 20); this.fireLineMesh.layers.set(NOINK); R.add(this.fireLineMesh);

    // ---- P8 P7/P18/P21: diegetic text plates (makeTextPlate) ----
    // Standing plates get a group (plate + 2 posts); flat plates lie on the
    // ground (aerial-readable). P21 (prinsip label): tiap label punya jendela
    // FRAME sendiri [f0, f1] — muncul hanya selama beat angka itu disebut
    // (maks 3-4 dtk, dari kata Whisper Edge v2), hilang saat beat berganti.
    // Pengecualian: plateBANDUNG = papan nama jalan (set-dressing permanen,
    // bukan label info) — terlihat sepanjang S10. Jam toko (21.00) + jam S3
    // (tengah malam) juga benda dunia permanen, bukan label P21.
    const standingPlate = (key: string, lines: string[], w: number, h: number, x: number, y: number, z: number, rotY: number, f0: number, f1: number) => {
      const g = new THREE.Group();
      const plate = makeTextPlate(key, lines, w, h);
      plate.position.set(0, y, 0); g.add(plate);
      const postMat = M.dark;
      for (const dx of [-w / 2 - 0.15, w / 2 + 0.15]) { // rev7 (R4 gate: tiang di DALAM lebar teks menutupi "2"/"T" 24 MARET + "B" BANDUNG — tiang lama ±(w/2-0,3) duduk di dalam rentang teks (teks span ±0,43w). Tiang kini DI LUAR tepi papan (seperti papan jalan di dua tiang) — tak ada huruf yang tertutup, untuk semua papan.
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, y, 0.12), postMat);
        post.position.set(dx, y / 2, 0); g.add(post);
      }
      g.position.set(x, 0, z); g.rotation.y = rotY;
      R.add(g);
      this.labels.push({ obj: g, f0, f1 });
    };
    const flatPlate = (key: string, lines: string[], w: number, h: number, x: number, y: number, z: number, f0: number, f1: number, rotZ = 0) => {
      const plate = makeTextPlate(key, lines, w, h);
      plate.rotation.x = -Math.PI / 2;
      plate.rotation.z = rotZ; // rotZ=0 untuk semua papan (rev8: rotZ π untuk plate12km DICABUT — terbukti membalik teks 180° di S7a; hipotesis "terbalik di S7b" salah, lihat plate12km).
      plate.position.set(x, y, z);
      R.add(plate);
      this.labels.push({ obj: plate, f0, f1 });
    };
    // Jendela dari kata Whisper Edge v2 (work/voice/words-bandung-v2.json):
    // "1946." 8,15-9,05 dtk; "garis batas." 14,89-15,41; "11 km," 18,25-18,77 +
    // "24 Maret" 19,97-20,63 (satu papan di tepi tenda, 8° off-axis S3a, 14° S3b);
    // "200 ribu" 29,02-29,52 + "keselatan," 30,0-30,42; "12 km," 43,76-44,3;
    // timeline = pembuka S8 (lompatan waktu P24), f1456-1555 (3,31 dtk, berakhir
    // tepat sebelum cut ledakan f1557).
    flatPlate("plate1946", ["1946"], 8, 2, -14, 0.35, -2, 233, 300); // rev7 (R4: terbaca "946" — "1" terpotong tepi kiri S2a; papan x -18→-14, geser timur 4 m ke dalam framing). rev7.1 (stills uji f250: papan di (-14,5) TERTUTUP rumah (-11,4,12) — sightline S2a hanya clearance 0,2 m di atas atap (borderline, atap kerucut menutup teks). Pindah z 5→-2 (14 m di utara rumah, clearance 3,6 m — lolos) + tetap di rumput (utara jalan), di dalam framing S2a (tengah, half-width 20 m).
    // rev6 (R3 gate: "GARIS BATAS" tak pernah penuh — papan 14 m di (18,5):
    // pusat ~14° off-axis kamera S2c, punch zoom mendorongnya keluar):
    // papan BARU 10x2,5 m di (8,0.35,2) — ~5,7° off-axis, rentang 1,3°..10,1°
    // (setengah-h ~13,4°) — muat penuh di frame S2c.
    flatPlate("plateBoundary", ["GARIS BATAS"], 10, 2.5, 8, 0.35, 2, 440, 490);
    // rev6 (stills uji f605: papan di (-9,6,-12,3) menutupi British + TRI[2]
    // — papan 1,6 m di 7 m dari kamera S3b = 13° dari 27° lebar bingkai):
    // papan PINDAH ke BAWAH jam (-10,8,1,0,-11,5) — di sumbu pandang S3b,
    // di bawah piringan (y 0,6-1,4), tidak menutupi siapa pun; jendela tetap
    // 545-660 (di S3a 27° off-axis = di luar bingkai, hanya terbaca di S3b).
    standingPlate("plateUltimatum", ["11 KM", "24 MARET"], 1.6, 0.8, -10.8, 1.0, -11.5, 0.83, 545, 660);
    standingPlate("plateEvac", ["SELATAN", "200.000"], 3.0, 1.5, -1, 1.9, 40, 3.65, 870, 930); // rev7 (R4: label HILANG total f870-930 — papan x=4 ~0,4 m di luar tepi kanan S5a; pindah ke x=-1, di sumbu pandang S5a (look x≈-1,6 di z=40)).
    // rev7 (R4: papan TIDAK ADA di S7b — z 20→24, ke arah look S7b (0,26); tetap di aerial S7a. + whip S7a digeser +5f (story.ts) agar f1330 bersih dari palang atap. rev7.2 (stills uji f1415: papan di (0,24) TERTUTUP lapangan api oranye (fire field z 20-28) — TIDAK TERLIHAT di S7b. Pindah z 24→32 (utara fire field, di area pejalan z 26-32, dekat look S7b (0,26); di S7a 12° off-axis, masih dalam frame). rev7.4 (stills uji f1415 re-render: papan di (0,32) MASIH TIDAK TERLIHAT — sha256 IDENTIK; fire spots [8,32]/[20,32]/[-10,26] tumpang-tindih di atas papan (additive, wash-out total). Pindah ke (0,28) — DI ATAS JALAN (marka jalan, kontras gelap), minim tumpang-tindih spot (hanya ujung barat/timur), dekat pejalan (menarik mata); di S7a dekat look (0,10). rev7.5 (ROOT CAUSE: jendela papan f1313-1370 HANYA S7a — f1415 (S7b) DI LUAR jendela, papan disembunyikan update() apapun posisinya; 3× sha256 identik = bukti. Jendela diperpanjang 1370→1455 (S7a+S7b penuh)).
    flatPlate("plate12km", ["12 KM"], 8, 2, 0, 0.35, 28, 1313, 1455, 0); // rev8 (R5 §9.6 + audit §6: papan 16×4 m di y=1,5 MELAYANG setinggi dada — pejalan tertutup sampai leher (hanya kepala+bahu menyembul) + sumbu panjang diagonal curam (X% 1→97, turun ~27%H). Kini 8×2 m, y 0,35 (menempel jalan seperti papan datar lain — bebaskan pejalan). // KOREKSI rotZ (bukti still batch #2 — JANGAN ulangi): rotZ π DICABUT. Hipotesis desain "teks terbalik 180° di S7b" SALAH — dibantah firsthand: r7-test/f1415.png dilevelkan (`/tmp/r7f1415-plate-level.png`) membuktikan teks R7.5 di S7b BUKAN terbalik (urutan "12 KM" benar sepanjang sumbu papan; yang curam hanya SUMBU diagonalnya, bukan glyph-nya). Geometri: flatPlate rotation.x=-π/2 menaruh texture-up di -Z (utara) → tegak dari SEMUA kamera selatan; rotZ π memindahnya ke +Z (selatan) → teks terbalik 180° di S7a (bukti: r8-test/f1330.png, crop 3× `/tmp/r8f1330-plate.png` = "W⅃ ⅃Ƨ" vs r7 `/tmp/r7f1330-plate.png` = "12 KM" tegak) DAN akan terbalik juga di S7b. Kesalahan tanda yang sama kelasnya dengan P29. Ukuran 8×2 + y 0,35 DIPERTAHANKAN (itu perbaikan yang benar); hanya putarannya yang dicabut. Re-render batch #3: f1330, f1337, f1350, f1382, f1415, f1419, f1429.
    standingPlate("plateTimeline", ["24 MAR 1946", "→ 10 JUL 1946"], 2.0, 1.0, -18, 2.0, 38.0, 0, 1456, 1619); // rev7 (R4: timeline TIDAK TERLIHAT di S8a — papan di luar frame kiri tracking sumbu; pindah x -20,5→-19 + besar 2,4→3,0 m + jendela diperpanjang ke f1619 (wide S8b, ~8,6° off-axis, terbaca)). rev7.2 (stills uji f1580: papan 3,0 m di (-19,38) hanya terlihat selintir ("94"/"9") — frame S8b sempit (fov 42, half-width 0,85 m di z=38), ujung barat papan di luar frame. Pindah x -19→-18 (tepat di sumbu look S8b) + kecil 3,0→2,0 m (85% papan dalam frame). rev8 (R5 §9.9 + audit §9: rotY 1,22 (70°) adalah AKAR papan terpotong f1483 — sumbu lebar nyaris sejalan garis pandang, sudut barat X% -42; rotY → 0 memasukkan papan (W X% 5, E X% 73); aman untuk emas f1580 secara hitungan (W 19%, E 31%) — wajib re-render emas f1580 + baca ulang f1483).
    // P8 rev4 (R2 gate): papan LAMA (0,2,8,8) 3,0x1,0 m — di S10a terbaca
    // "NDUNG" (tepi kiri terpotong; papan 3 m > lebar pandang horizontal
    // ±11,3° pada jarak 7,6 m). Papan BARU di (1,2,2,8,7,5), 2,4x0,8 m —
    // terbingkai penuh di S10a (rentang -7,5°..+10,9°) + tetap terbaca di
    // S10b (orbit) + S10c (kejauhan).
    standingPlate("plateBandung", ["BANDUNG"], 2.4, 0.8, 1.2, 2.8, 7.5, 0.1, 1783, 2025);

    // ---- P8 P18a: glowing evacuation route line (road south, S2 aerial + S5) ----
    this.routeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffa02a"), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const rGeo = new THREE.PlaneGeometry(2.2, 60); rGeo.rotateX(-Math.PI / 2);
    this.routeMesh = new THREE.Mesh(rGeo, this.routeMat);
    this.routeMesh.position.set(0, 0.3, 50); this.routeMesh.layers.set(NOINK); R.add(this.routeMesh);

    // ---- P8 H6: shockwave ring (S8 depot blast) — flat additive ring on the ground ----
    this.shockMat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffb347"), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const shGeo = new THREE.RingGeometry(0.82, 1, 48); shGeo.rotateX(-Math.PI / 2);
    this.shockRing = new THREE.Mesh(shGeo, this.shockMat);
    this.shockRing.position.set(-18, 0.5, 34); this.shockRing.layers.set(NOINK); R.add(this.shockRing);

    // ---- P8 H7: ember streaks (S6 shop wall + S8 depot door) — 36 line
    // streaks each, positions recomputed per frame in update() (pure function
    // of f: burst ~0,5 dtk berulang dari titik kontak, pola referensi §3.5).
    // rev5: 12→24 streak (desain Tier A).
    // rev6 (R3 gate: ~1 streak S6a, ~6-10 S7a/S8b — asal di BIDANG dinding
    // (z=6,5 / z=37) + streak TERBANG keluar frame (jarak asal→segmen 2,5-6,5 m
    // vs bingkai CU ~2,6 m)): 24→36 streak, warna #ffcf5a→#ffe066 (lebih
    // terang/kontras), opacity 1,0, emberPose di-rewrite (kipas di bidang
    // menghadap kamera + asal di DEPAN permukaan + sp per ukuran bingkai).
    const emberGeo = (n: number) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3));
      return g;
    };
    const emberMat = new THREE.LineBasicMaterial({ color: new THREE.Color("#ffe066"), transparent: true, opacity: 1.0, blending: THREE.AdditiveBlending });
    // KOREKSI stills uji f1415: bara S7 ~5 terhitung (target ≥24) — 1px kuning
    // pucat di atas oranye terang dari udara = tak kontras; busur naik hanya
    // 0,44 m. embers7: material near-white #fff3b0 (percikan terpanas = putih)
    // + 48 streak + busur naik s.d. ~1,2 m (dyMax 4,0) agar terbaca dari udara.
    const emberMat7 = new THREE.LineBasicMaterial({ color: new THREE.Color("#fff3b0"), transparent: true, opacity: 1.0, blending: THREE.AdditiveBlending });
    // rev6.1 (f1100 re-render ~18 terhitung, target ≥24): embers6 36→54
    // (tubuh Darma menutup pusat kipas; 18·54/36 ≈ 27 terlihat).
    this.embers6 = new THREE.LineSegments(emberGeo(54), emberMat);
    this.embers6.frustumCulled = false; R.add(this.embers6);
    // rev6.1 (f1415 re-render ~12-15 terhitung, target ≥24): embers7 48→72.
    this.embers7 = new THREE.LineSegments(emberGeo(72), emberMat7);
    this.embers7.frustumCulled = false; R.add(this.embers7);
    // KOREKSI stills uji f1580: bara S8 ~15 terhitung (target ≥24) — sepertiga
    // tercuci kilat ledakan (kuning pucat di atas kuning terang = tak kontras).
    // rev6.1: embers8 48→64 + material oranye jenuh #ff8c1a (kontras vs kilat
    // kuning pucat — bukan sekadar tambah jumlah).
    const emberMat8 = new THREE.LineBasicMaterial({ color: new THREE.Color("#ff8c1a"), transparent: true, opacity: 1.0, blending: THREE.AdditiveBlending });
    this.embers8 = new THREE.LineSegments(emberGeo(64), emberMat8);
    this.embers8.frustumCulled = false; R.add(this.embers8);
    // P8 P25: debris/serpihan ledakan S8 (24 bongkah, balistik dari pintu) — rev6.1: 20→24 (f1580 re-render ~9 terlihat, target ≥10).
    // rev6 (R3 gate: ~3-4 terlihat, gelap #2a2018 + 0,28 m + setengah terbang
    // ke utara masuk depot lalu hilang): 0,45 m, #6a4a2a (coklat terang —
    // kontras di dinding biru-abu), arah dz = 37+|sin a|·sp·0,7·age (keluar
    // SEMUA ke selatan/tenggara/barat-daya — 14/14 tetap terlihat).
    // KOREKSI stills uji f1580: hanya ~6 kubus kecil yang jelas terhitung
    // (3 kubus besar di tengah = peti gudang, BUKAN debris; sisanya tersebar/
    // tertutup): jumlah 14→20 + ukuran 0,45→0,55 m agar ≥10 terhitung.
    const debrisMat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#6a4a2a") });
    for (let i = 0; i < 24; i++) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), debrisMat);
      d.frustumCulled = false; d.castShadow = true; R.add(d); this.debris.push(d);
    }

    // ---- P8 H9: fire point light (flickering orange, no shadow) ----
    this.fireLight = new THREE.PointLight("#ff7a1a", 0, 60, 1.5);
    R.add(this.fireLight);
    // P8 H9b + L 05:24: torch light — pantulan api obor di wajah Darma + dinding
    // toko (S1/S6). Tanpa ini wajah/jalan gelap-datar seperti #7 v2.
    this.torchLight = new THREE.PointLight("#ff9a3c", 0, 9, 1.8);
    R.add(this.torchLight);

    // ---- P8 H5: evacuation cart (Kenney `cart`) — position per frame in update() ----
    const cartObj = kitClone(kit, "cart", 2.2);
    if (cartObj) {
      this.cart = cartObj;
      const sh = new THREE.Mesh(new THREE.CircleGeometry(1.3, 20), new THREE.MeshBasicMaterial({ color: "#1a1512", transparent: true, opacity: 0.35, depthWrite: false }));
      sh.rotation.x = -Math.PI / 2; sh.position.y = 0.04;
      cartObj.add(sh);
      R.add(cartObj);
    }

    // ---- smoke columns (shots 7 + 9) ----
    // rev5: smokeMat di-hoist ke field (napas opacity di update) + grup
    // smoke6 terpisah utk S6 (2 kolom di atas toko); userData.bx = x dasar
    // utk drift per-shot di update().
    // rev6 (R3 gate: "12 KM" tertutup 4 kolom asap hitam S7a — kolom (5,26)
    // & (-8,32) berdiri TEPAT di atas papan (x -8..8)): kolom digeser ke
    // (12,26) & (-14,32) (siluet ±2 m di LUAR rentang x papan, z tetap —
    // masih di area api); smoke6 2→4 kolom (napas asap S6a lebih hidup).
    this.smokeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#5a5650"), transparent: true, opacity: 0.32, depthWrite: false });
    const smokeMat = this.smokeMat;
    // rev6 (stills uji f1330: 4 garis asap MASIH menutup papan "12 KM" —
    // silinder 20 m dari aerial 80 m memproyeksikan garis ~13 m ke utara,
    // menjangkau papan walau alas sudah digeser): tinggi kolom 20→10 m
    // (proyeksi utara ~6,5 m — garis tak lagi menjangkau papan) + alas
    // tetap di area api. Berlaku kedua grup (smoke + smoke6).
    for (const [x, z, r] of [[-20, 20, 1.6], [12, 26, 2.0], [18, 16, 1.4], [-14, 32, 1.8]] as const) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r, 10, 10), smokeMat);
      col.position.set(x, 5, z); col.userData.bx = x; this.smoke.add(col);
    }
    R.add(this.smoke);
    for (const [x, z, r] of [[-6, 15, 1.6], [8, 15, 1.8], [-6, 11, 1.5], [4, 11, 1.7]] as const) { // rev8 (R5 §9.8 + audit §8: kolom smoke6 (-3,11) hanya ~1,4 m dari pelari (-2,12) — sumber wash f1220/f1235; geser ke (-6,11), menjauh dari jalur lari. Jangan ubah fireMat.opacity global (menyentuh S7/S8).
      const col = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r, 10, 10), smokeMat);
      col.position.set(x, 5, z); col.userData.bx = x; this.smoke6.add(col);
    }
    R.add(this.smoke6);

    // ---- depot blast flash sprite (scaled by blastAt) ----
    this.blastMat = new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color("#ffd27a"), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    this.blastSprite = new THREE.Sprite(this.blastMat);
    this.blastSprite.position.set(-18, 5, 34); this.blastSprite.scale.setScalar(4); this.blastSprite.layers.set(NOINK);
    this.blastSprite.frustumCulled = false;
    R.add(this.blastSprite);

    // ---- trees + bushes along the road and city edge ----
    const treeSpots: [number, number, string, number][] = [
      [-38, -28, "tree_oak", 9], [44, -30, "tree_default", 8], [-58, 8, "tree_detailed", 10], [58, 14, "tree_cone", 9],
      [-30, 42, "tree_fat", 8], [36, 44, "tree_oak", 9], [-70, -14, "tree_default", 11], [70, -8, "tree_detailed", 10],
      [-8, 30, "tree_oak", 8], [8, 40, "tree_default", 8], [-8, 55, "tree_detailed", 9], [8, 62, "tree_cone", 8],
      [5, 78, "tree_oak", 13], [14, 72, "tree_detailed", 12], [18, 82, "tree_cone", 14], // rev8 (R5 §9.10 + audit §11c: bukit S5a segitiga hijau datar — 1 material + 1 tekstur di seluruh kerucut, tanpa variasi): +3 pohon KENNEY 12–14 m di lereng bukit tengah (0–20, 70–85). Bukit yang sama dipakai S9 — cek f1667 agar bukit S9 tidak jadi hutan.
    ];
    for (const [x, z, kind, h] of treeSpots) {
      const o = kitClone(kit, kind, h);
      if (!o) continue;
      o.position.set(x, 0, z); o.rotation.y = (x * 13 + z * 7) % 6; R.add(o);
    }
    for (const [x, z] of [[-20, 30], [24, 30], [-14, -18], [18, -16]] as const) {
      const o = kitClone(kit, "plant_bushDetailed", 1.4);
      if (!o) continue;
      o.position.set(x, 0, z); R.add(o);
    }
    // ---- modern street stalls (shot 10 only — hidden with the modern group) ----
    // rev5: stall-red PINDAH (-7,9) → (-2,5,14,0) — P12 proyeksi S10a:
    // 22% terlihat di tepi kiri (ndc x[-2,81,-0,20]), tidak menutup kepala
    // Darma tua (x=50%). R3 stills S10a yang menilai; bila blob / menutup
    // Darma → KEMBALIKAN ke (-7,9) (DROP per desain).
    for (const [x, z, kind] of [[6, 8, "stall-green"], [-2.5, 14, "stall-red"], [10, 4, "cart"], [4, 6, "lantern"], [-4, 7, "lantern"]] as const) {
      const o = kitClone(kit, kind, kind === "cart" ? 2.2 : kind === "lantern" ? 2.0 : 3.2);
      if (!o) continue;
      o.position.set(x, 0, z); o.rotation.y = (x * 11 + z * 5) % 3; this.modern.add(o);
    }
    // P8 A5: mobil modern parkir (kotak + kabin kaca + 4 roda) — penanda era kini
    // di S10a (11° off-axis, tidak menutupi anak/Darma tua).
    {
      const car = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.75, 1.6), M.iron);
      body.position.y = 0.55; body.castShadow = true; car.add(body);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.65, 1.4), M.glass);
      cabin.position.set(-0.2, 1.2, 0); car.add(cabin);
      for (const [wx, wz] of [[-1.1, -0.75], [1.1, -0.75], [-1.1, 0.75], [1.1, 0.75]] as const) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.25, 12), M.dark);
        wheel.rotation.x = Math.PI / 2; wheel.position.set(wx, 0.34, wz); car.add(wheel);
      }
      car.position.set(-3.5, 0, 5); car.rotation.y = 0.15;
      this.modern.add(car); this.car10 = car; // rev6 Tier B: mobil MELINTAS
      // jalan S10b f1910-1940 (x -10→+10) — animasi di update().
    }
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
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
    this.sunCache.set(id, v);
    return v;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light];
    // ---- camera ----
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    // ---- light rig: camera-relative sun frozen per shot, two-tone uniforms, shadow fit ----
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    // rev6 (R3 gate: jreng mode GELAP — lum_mean <120 di 18/25, f1533 43,9):
    // angkat cahaya malam (hemi ×0,45→×0,7, sun ×0,4→×0,6) + S8 ×0,55→×0,75.
    // Mood malam TETAP (bukan siang) — langit tetap gelap, api tetap sumber
    // terang utama; verifikasi di stills uji.
    // rev7 (R4 gate: lum_mean MACET 7/25, sama persis R3 — GRADE menaikkan colorful tapi TIDAK menyentuh luminansi. Angkat lagi: malam hemi ×0,7→×0,9, sun ×0,6→×0,8; S8 ×0,75→×0,9; + dusk (S1/S3/S5) ×1,25 — dusk juga gelap (f50 76,7, f547 99,2, f896 88,7). Mood malam/senja TETAP — langit tetap gelap, api tetap sumber terang utama; target ≥10/25 f-mid lum_mean ≥120.
    if (s.night) { this.hemi.intensity = L.hemiI * 0.9; this.sun.intensity = L.sunI * 0.8; }
    if (s.light === "dusk") { this.hemi.intensity = L.hemiI * 1.25; this.sun.intensity = L.sunI * 1.25; }
    // rev8 (R5 §9.5 + audit §10: lum_mean 9/25 — gagal tipis, kurang 1; f370 (S2b, day) 117,8 + f1838 (S10a, golden) 113,9, keduanya memakai P8_DAY (gradeOf: hanya dusk/indoor → golden) dan keduanya sudah lolos 4/5 bar jreng — lift kecil saja. Cabang per-shot, lokal #8, pola rev7: id===2 hemi/sun ×1,10, id===10 hemi/sun ×1,15 (sesudah blok night/dusk, sebelum id===8). Prediksi: f370 → ~126–130, f1838 → ~126–130 (linear, sebelum grade — angka PASTI dari still ukur ulang). JANGAN sentuh bridge/lights.ts / GRADE global / TONE.
    if (id === 2) { this.hemi.intensity *= 1.10; this.sun.intensity *= 1.10; }
    if (id === 10) { this.hemi.intensity *= 1.15; this.sun.intensity *= 1.15; }
    // P8 P24: S8 dibuka lebih gelap/dingin dari S7 (palet putus di lompatan
    // Mar 1946 -> 10 Jul 1946); ledakan putih + timeline jadi penandanya.
    if (id === 8) { this.hemi.intensity *= 0.9; this.sun.intensity *= 0.9; }
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog, sun disc + halo, clouds ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden" && !s.night; // rev8.1 (KOREKSI fix 11(a) — DICABUT: `&& id !== 9` DIHAPUS. Bukti firsthand: (1) R5 f1710 (4ed46c50…) — matahari = cakram PUTIH BERSIH top-left, BUKAN "donat cokelat"; donat cokelat = AWAN (top-right + tengah). Audit §11a SALAH IDENTIFIKASI (awan dikira matahari). (2) Uji sun-on /tmp/sun-on-test/f1710.png (b126a278…) — matahari ON → donat kembali COKELAT (seperti R5) + matahari putih bersih; sun-off justru MENGHITAMKAN awan (halo backlight 48° hilang) → donat hitam (23,4,17). Jadi fix 11(a) adalah REGRESI, bukan perbaikan. Matahari S9 ON lagi (S10 tetap punya matahari). Anomali: uji hide-awan #1 (408d6880…) donat tetap — belum terjelaskan (kemungkinan bundle/pass), TAPI tidak mengubah keputusan: sun-on = langit R5 yang sudah diterima gate R5. JANGAN ubah discTex (dipakai blastMat S8).
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    const cloudT = t * 1.5;
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      m.position.set(Math.cos(a) * d + cloudT * 8 - 160, 120 + (i % 4) * 38, Math.sin(a) * d);
    }
    // ---- fire + blast envelopes ----
    const fire = fireAt(t), blast = blastAt(t);
    this.fireGlow.visible = fire > 0.01;
    if (this.fireGlow.visible) {
      this.fireMat.opacity = 0.55 * fire;
      this.fireMatY.opacity = 0.7 * fire; // rev7: inti kuning lebih terang dari oranye (variasi warna api).
      this.fireGlow.scale.y = 0.4 + fire;
    }
    // rev6: asap juga di S8 (S8b butuh asap ledakan) + drift 0,15→0,6 m/dtk
    // (R3 gate: drift 0,15 m/dtk ≈ 1-2 px dari aerial — TIDAK TERBUKTI) +
    // napas opacity 0,32±0,15 (dulu ±0,08 — terlalu halus).
    this.smoke.visible = id === 7 || id === 9 || id === 8;
    this.smoke6.visible = id === 6;
    // rev5: asap hanyut +x 0,15 m/dtk + opacity bernapas (0,32±0,08).
    // Drift dari shot-start agar kolom tidak "melompat" saat cut masuk.
    if (this.smoke.visible || this.smoke6.visible) {
      const dt = t - SHOT_STARTS_S[id - 1];
      for (const col of this.smoke.children) col.position.x = (col.userData.bx as number) + 0.6 * dt;
      for (const col of this.smoke6.children) col.position.x = (col.userData.bx as number) + 0.6 * dt;
      this.smokeMat.opacity = 0.32 + 0.15 * Math.sin(t * 0.8);
    }
    this.boundaryMesh.visible = id === 2;
    if (this.boundaryMesh.visible) this.boundaryMat.opacity = 0.5 + 0.2 * Math.sin(t * 3);
    this.fireLineMesh.visible = id === 7 && fire > 0.01;
    // rev5: garis api BERNAPAS — opacity 0,75·fire·(0,9+0,1·sin(t·5)) +
    // lebar glow ±8% via scale.z (geometri di-rotateX(−π/2): lebar 3,2 m
    // memetakan ke sumbu Z dunia — scale.y SALAH di sini).
    // rev6 (R3 gate: napas api ±2% kuning — TIDAK TERBUKTI, butuh ±10%):
    // opacity (0,85+0,15·sin) + lebar ±15%.
    if (this.fireLineMesh.visible) {
      this.fireLineMat.opacity = 0.75 * fire * (0.85 + 0.15 * Math.sin(t * 5));
      this.fireLineMesh.scale.z = 1 + 0.15 * Math.sin(t * 5);
    }
    this.blastMat.opacity = blast;
    this.blastSprite.scale.setScalar(4 + blast * 34);
    // ---- P8 labels (P21: jendela frame) / route / shockwave / embers / fire light / cart ----
    for (const l of this.labels) l.obj.visible = f >= l.f0 && f <= l.f1;
    const routeOn = id === 2 || id === 5;
    this.routeMesh.visible = routeOn;
    if (routeOn) this.routeMat.opacity = 0.45 + 0.2 * Math.sin(t * 3);
    this.shockRing.visible = blast > 0.02;
    if (this.shockRing.visible) {
      // rev6 Tier B: pulsa KEDUA (Gaussian di blast u≈0,5, +10) — gelombang
      // kejut berdenyut, bukan sekali mengembang lalu mati.
      const bu = blast > 0 ? Math.min(1, (t - (SHOT_STARTS_S[7] + 101 / FPS)) / 3.5) : 0;
      const pulse2 = 10 * Math.exp(-(((bu - 0.5) / 0.15) ** 2));
      this.shockRing.scale.setScalar(4 + blast * 34 + pulse2);
      this.shockMat.opacity = Math.min(1, blast * 1.4);
    }
    // P8 P25: debris — bongkah balistik dari pintu gudang selama ledakan S8b
    const blastAge = t - (SHOT_STARTS_S[7] + 101 / FPS);
    for (let i = 0; i < this.debris.length; i++) {
      const d = this.debris[i];
      d.visible = id === 8 && blast > 0.02;
      if (!d.visible) continue;
      const a = i * 2.399, sp = 6 + (i % 3) * 3, vy = 5 + (i % 4) * 2;
      // rev6: dz = 37+|sin a|·sp·0,7·age — keluar SEMUA ke selatan (dulu sin a
      // negatif → setengah bongkah terbang ke utara masuk depot lalu hilang).
      const dx = -18 + Math.cos(a) * sp * blastAge, dz = 37 + Math.abs(Math.sin(a)) * sp * 0.7 * blastAge;
      d.position.set(dx, Math.max(0.2, 2.5 + vy * blastAge - 4.9 * blastAge * blastAge), dz);
      d.rotation.set(blastAge * (i + 1), blastAge * (i + 2), 0);
    }
    // rev6: emberPose di-rewrite — streak TIDAK lagi terbang radial menjauhi
    // asal (dulu segmen duduk 2,5-6,5 m dari asal = di luar bingkai CU) tapi
    // mengipasi di BIDANG MENGHADAP KAMERA ("face": dx=cos θ, dy=sin θ·0,9,
    // dz=dzK·r — S6/S8) atau DATAR ("flat": dx=cos θ, dz=sin θ, dy kecil —
    // S7 aerial). Jarak asal→segmen = sp·age (sp per ukuran bingkai: S6
    // 0,6-1,4 (CU portrait ~1,5 m lebar — kipas ELIPS dxK 0,55/dyK 0,7 agar
    // muat), S7 3,5-7,0 (aerial ~43 m), S8 2,5-5,5 (wide ~22 m)); panjang
    // segmen 0,6×jarak + 0,15. S6 kipas 280° (fanStart -20° — kerucut
    // lurus-bawah tersembunyi di balik tubuh Darma).
    // KOREKSI stills uji f1100: ~12 streak terlihat (target ≥24) — kipas
    // lingkaran r s.d. 2,4 m di bingkai CU 1,5 m lebar: streak kiri/kanan
    // keluar frame. Elips (dxK 0,55, dyK 0,7) + sp 1,2-2,4→0,6-1,4 + asal
    // y 2,2→2,0 (pusat kipas lebih ke tengah bingkai).
    // dzK: -0,35 (S6 — kamera di utara dinding toko) / +0,35 (S8 — kamera di
    // selatan pintu gudang). sp tersebar golden-ratio (deterministik).
    const emberPose = (lines: THREE.LineSegments, ox: number, oy: number, oz: number, on: boolean, mode: "face" | "flat", spMin: number, spMax: number, fanStart = 0, fanSpan = Math.PI * 2, dyMax = 2.2, dzK = -0.35, dxK = 1, dyK = 0.9) => {
      lines.visible = on;
      if (!on) return;
      const pos = (lines.geometry.getAttribute("position") as THREE.BufferAttribute).array as Float32Array;
      const n = pos.length / 6; // jumlah streak = geometri (36, rev6)
      for (let i = 0; i < n; i++) {
        const th = fanStart + (i / n) * fanSpan;
        const sp = spMin + ((i * 0.6180339887) % 1) * (spMax - spMin);
        const age = ((t * 2 + i * 0.13) % 0.5) / 0.5; // burst ~0,5 dtk berulang
        const r = sp * age;
        const dx = Math.cos(th) * r * (mode === "face" ? dxK : 1);
        const dy = mode === "face" ? Math.sin(th) * dyK * r : (dyMax * age - 1.1 * age * age) * 0.4;
        const dz = mode === "face" ? dzK * r : Math.sin(th) * r;
        const m = Math.hypot(dx, dy, dz) || 1;
        const len = 0.6 * r + 0.15;
        pos[i * 6] = ox + dx; pos[i * 6 + 1] = oy + dy; pos[i * 6 + 2] = oz + dz;
        pos[i * 6 + 3] = ox + dx + (dx / m) * len; pos[i * 6 + 4] = oy + dy + (dy / m) * len; pos[i * 6 + 5] = oz + dz + (dz / m) * len;
      }
      (lines.geometry.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
    };
    emberPose(this.embers6, 0.5, 2.0, 5.9, id === 6 && fire > 0.05, "face", 0.6, 1.4, -Math.PI / 9, (Math.PI * 14) / 9, 2.2, -0.35, 0.55, 0.7);
    emberPose(this.embers7, 0, 1.5, 20, id === 7 && fire > 0.05, "flat", 3.5, 7.0, 0, Math.PI * 2, 4.0);
    emberPose(this.embers8, -18, 2.5, 37.8, id === 8 && blast > 0.02, "face", 2.5, 5.5, 0, Math.PI * 2, 2.2, 0.35);
    // rev6: sumbu S8 — tali terlihat selama S8 sebelum ledakan (f<1557),
    // percikan berjalan di sepanjangnya f1456-1557 (fuseSpark, story.ts).
    if (this.fuseCord) this.fuseCord.visible = id === 8 && f < 1557;
    if (this.fuseSparkMesh) {
      this.fuseSparkMesh.visible = id === 8 && f >= 1456 && f < 1557;
      if (this.fuseSparkMesh.visible) { const sp = fuseSpark(f); this.fuseSparkMesh.position.set(sp[0], 0.5, sp[2]); }
    }
    // rev6 Tier B: mobil S10b melintas jalan f1910-1940 (x -10→+10, z=5).
    if (this.car10) {
      this.car10.visible = id === 10;
      if (this.car10.visible) this.car10.position.x = -10 + 20 * smooth(clamp01((f - 1910) / 30));
    }
    // fire light: shop (S6) / city centre (S7) / depot (S8); flicker pola obor
    const flick = 0.8 + 0.2 * Math.sin(t * 9) + 0.1 * Math.sin(t * 23);
    if (id === 6) { this.fireLight.position.set(0.5, 3, 7); this.fireLight.intensity = 60 * fire * flick; }
    else if (id === 7) { this.fireLight.position.set(0, 6, 20); this.fireLight.intensity = 80 * fire * flick; }
    // P8 rev4 (R2 gate): fireLight LAMA di (-18,4,35) — DI DALAM hall gudang
    // (x -22,5..-13,5, z 31..37, y 0..4,5): cahaya tak menyinari dinding luar
    // (f1565 firsthand: gudang gelap sesudah kilat padam). Posisi BARU
    // (-18,5,40): di udara terbuka selatan gudang — menyinari dinding selatan
    // + tanah + puing sepanjang S8b.
    else if (id === 8) { this.fireLight.position.set(-18, 5, 40); this.fireLight.intensity = 90 * Math.max(fire, blast) * flick; }
    else this.fireLight.intensity = 0;
    // torch light (S1/S6): pantulan api obor di wajah Darma + dinding toko.
    // Posisi mengikuti tangan obor — disesuaikan kCurve (S1: penuh f9, S6:
    // penuh f1052): S1 clamp01((f-4)/5), S6 clamp01((f-1047)/5).
    const lift = id === 1 ? clamp01((f - 4) / 5) : id === 6 ? clamp01((f - 1047) / 5) : 0;
    if (id === 1 || id === 6) { this.torchLight.position.set(1.0, 1.7 + 1.3 * lift, 5.3); this.torchLight.intensity = 16 * flick; }
    else this.torchLight.intensity = 0;
    if (this.cart) {
      this.cart.visible = id === 5;
      if (this.cart.visible) {
        const [cx, cz] = evacSlot(4, t);
        this.cart.position.set(cx, 0, cz);
        this.cart.rotation.y = Math.PI; // cart faces south (direction of travel)
      }
    }
    // ---- per-shot set dressing (10 different sets) ----
    this.houses46.visible = id !== 10;
    this.shop.visible = id !== 10;
    this.modern.visible = id === 10;
    this.tent.visible = id === 2 || id === 3;
    this.pavilion.visible = id !== 10;
    this.depot.visible = id !== 10;
    this.hills.visible = true;
    // ---- cast ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = bandungStage(id, t, { pos: cam.position, right });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = s.light === "golden" ? "#ffcf9e" : "#ffffff";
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
