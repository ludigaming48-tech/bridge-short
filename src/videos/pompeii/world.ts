// Pompeii as one three.js scene: a busy Roman town at the foot of Vesuvius,
// the volcano itself with its smoke column, the bay + Misenum terrace to the
// south, falling pumice, the pyroclastic surge, the buried town under smooth
// ash mounds, and the 1748/1863 dig pit with Fiorelli's plaster cast.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { V, lam, Kit, kitClone } from "../bridge/build";
import { ctex, stoneHD, brickHD, cobbleHD, grassHD, cloudHD } from "../bridge/paint";
import { LIGHTS, LOOK, LightPreset } from "../bridge/lights";
import { TONE, CHAR, untone } from "../bridge/shade";
import { NOINK, noInkFallback } from "../bridge/ink";
import { Pool, Actor, Fx, pompeiiStage } from "./cast";
import { FPS, SHOTS, camAt, eruptionAt, ashAt, surgeAt, ashDarkAt, buriedAt, digAt, ashFallAt, smooth, V3, ShotDef } from "./story";

const KENNEY = ["tree_cone", "tree_oak", "tree_default", "plant_bush", "plant_bushDetailed", "lantern", "cart", "stall-green", "stall-red", "hedge"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    kitP = Promise.all(KENNEY.map((n) => loader.loadAsync(staticFile(`bridge/kenney/${n}.glb`)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const)))
      .then((list) => Object.fromEntries(list.filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit);
  }
  return kitP;
};

const VESUVIUS: V3 = [-30, 0, -280]; // crater base centre; cone peak ~y 130
const PIT: V3 = [8, 0, 8]; // dig pit centre (shot 9)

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

/** P5v3 §6.9: pelat teks DIEGETIC — teks kapital tebal di atas tekstur kanvas
 * (latar batu/kertas + bingkai), di-render sebagai bidang 3D di dunia (bukan
 * overlay). `lines`: 1-2 baris; ukuran font menyesuaikan agar muat (measureText,
 * lebar maks 440/512). Tekstur 512x256 (2:1) — pelat HARUS berasio 2:1 agar
 * teks tidak melar. MeshBasicMaterial (tak kena cahaya) supaya terbaca. */
const makeTextPlate = (key: string, lines: string[], w: number, h: number, bg = "#e8dcc0", fg = "#2a2018") => {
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
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex })));
  const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.02), new THREE.MeshBasicMaterial({ color: bg }));
  back.position.z = -0.011; g.add(back); // R3: backing 0.02m (pelat tak hollow dari belakang)
  return g;
};

type Mats = Record<string, THREE.Material>;

export class PompeiiWorld {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden" | "storm" | "dusk" | "indoor", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private volcano = new THREE.Group();
  private smoke: THREE.Mesh[] = [];
  private smokeCols: THREE.Mesh[] = []; // R3c: kolom asap S7 (gate shot — R3b: muncul di semua shot)
  private craterGlow: THREE.Mesh;
  // R3: label lifetime — field pelat (diisi di constructor, visibility di update()).
  private plate3m: THREE.Group; private plate79: THREE.Group; private plate1000: THREE.Group;
  private plate1748: THREE.Group; private plate1863: THREE.Group; private platePliny: THREE.Group;
  private plateGate: THREE.Group; private plateFiorelli: THREE.Group; private timeline: THREE.Group;
  private splashDisc: THREE.Mesh;
  private surge = new THREE.Group();
  private surgePuffs: THREE.Mesh[] = [];
  private ashFall: THREE.Points;
  private ashFallBase: Float32Array;
  private digDust: THREE.Points; // R4: debu galian S13/S14/S16
  private digDustBase: Float32Array;
  private ashOverlay: THREE.Mesh;
  private ashPatches: THREE.Mesh[] = [];
  private mounds: THREE.Mesh[] = [];
  private pit = new THREE.Group();
  private castFigure = new THREE.Group();
  private oven = new THREE.Group();
  private peel = new THREE.Group(); // oven peel (S1a pull) — blade + handle + loaf, animasi di update()
  private strata = new THREE.Group();
  private breadSlab = new THREE.Group();
  // P5v2 (A1 "ATAU" — prop berubah keadaan): garis tinta S6, debu cetakan S8b,
  // garis telusur S7, puing S4, roti slab S9b (menyusut saat diangkat).
  private inkLine: THREE.Mesh;
  private quill3d = new THREE.Group(); // P5v3 ronde-3: quill 3D di atas kertas (S6b insert)
  private castDust: THREE.Mesh;
  private traceLine: THREE.Mesh;
  private debris = new THREE.Group();
  private breadLoaf: { m: THREE.Mesh; b: THREE.Vector3 }[] = [];
  private ship = new THREE.Group();
  private terrace = new THREE.Group();
  private town = new THREE.Group();
  private sea: THREE.Mesh;
  // P5v3: atap runtuh (S3b) — panel + 3 balok + debu, jatuh sinkron roof_thud
  // f495/555/600; tumpukan abu 3 m + mistar "3 METER" (S3, P15).
  private roofPanel: THREE.Mesh; private roofBeams: THREE.Mesh[] = []; private roofDust: THREE.Mesh[] = [];
  private ashPileGroup = new THREE.Group(); private ashPile: THREE.Mesh; private ashRuler: THREE.Mesh;
  // P5v3: stream plester + kolam plester (S9a, H2); tumbuhan timelapse (S8a).
  // R5 P-D1: stream DUA segmen + riak; R5: gerobak S13 + debu S14.
  private pourTop: THREE.Mesh; private pourBot: THREE.Mesh; private pourCap: THREE.Mesh; private plasterPool: THREE.Mesh;
  private ripple1: THREE.Mesh; private ripple2: THREE.Mesh;
  private pourDrops: THREE.Mesh[] = []; // R5fix2 (butir 1): 4 tetes plester jatuh di sepanjang stream (bukti tuang, bukan pipa statis)
  private cart13: THREE.Object3D | null = null;
  private dustPuff1: THREE.Mesh; private dustPuff2: THREE.Mesh;
  private timelapsePlants: THREE.Object3D[] = [];
  // P18 (L 2026-12-04 19:39): penanda garis waktu 79 -> 1748 -> 1863 (S8).
  private timelineMarker: THREE.Mesh;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();
  private tmpC = new THREE.Color();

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
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)), storm: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.storm.cloud)), dusk: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.dusk.cloud)), indoor: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.indoor.cloud)) };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- materials ----
    M.plaster = lam("plasterPomp", () => ({ map: stoneHD("plasterPomp", ["#e8d9b8", "#dfcda6", "#efe2c2", "#d3bf96"], "#a8894e") }));
    M.plasterRed = lam("plasterRedPomp", () => ({ map: stoneHD("plasterRedPomp", ["#b0563a", "#a34a30", "#bc6042", "#96422c"], "#6e3120") }));
    // Fase 1 §4.2: oven pakai brickHD (bukan plasterRed/stoneHD) — bata merah terbaca
    // sebagai oven roti, bukan dinding plester. brickHD = tekstur bata 1024 (paint.ts).
    M.brick = lam("brickPomp", () => ({ map: brickHD() }));
    M.roof = lam("roofPomp", () => ({ map: stoneHD("roofPomp", ["#b45a32", "#a34e2a", "#c06640", "#93452a"], "#6e3a22") }));
    M.marble = lam("marblePomp", () => ({ map: stoneHD("marblePomp", ["#f7f1e2", "#efe7d3", "#faf5e8", "#e8dec9"], "#c9bb9e") }));
    M.marbleDark = lam("marbleDarkPomp", () => ({ map: stoneHD("marbleDarkPomp", ["#ddd2ba", "#d3c6ab", "#e2d7bf", "#c9bb9e"], "#a89a7e") }));
    M.cobble = lam("cobblePomp", () => ({ map: cobbleHD() }));
    M.grass = lam("grassPomp", () => ({ map: grassHD() }));
    M.wood = lam("woodPomp", () => ({ map: stoneHD("woodPomp", ["#8a6a44", "#7d5f3c", "#96744e", "#745736"], "#5d4526") }));
    M.dark = lam("darkPomp", () => ({ color: "#2a2622" }));
    M.volcano = lam("volcanoPomp", () => ({ color: "#8a8a8a", map: stoneHD("volcanoPomp", ["#4a4038", "#423832", "#54483e", "#38302a"], "#2a241e") })); // R3c: color #8a8a8a x map gelap (R3: #4a4038; fog siang bikin pucat — ukur f930)
    M.volcanoTop = lam("volcanoTopPomp", () => ({ color: "#8a8a8a", map: stoneHD("volcanoTopPomp", ["#4a4038", "#423832", "#54483e", "#38302a"], "#2a241e") })); // R3c: color #8a8a8a x map gelap
    M.ash = lam("ashPomp", () => ({ map: stoneHD("ashPomp", ["#9a938a", "#8d867c", "#a39c92", "#7e776c"], "#5d574e") }));
    M.ashFlat = new THREE.MeshBasicMaterial({ color: "#8d867c", transparent: true, opacity: 0.85 });
    M.sea = lam("seaPomp", () => ({ color: "#3d7ea6" }));
    M.smoke = new THREE.MeshBasicMaterial({ color: "#5a534c", transparent: true, opacity: 0.55, depthWrite: false });
    M.smokeDark = new THREE.MeshBasicMaterial({ color: "#3a3430", transparent: true, opacity: 0.7, depthWrite: false });
    M.glow = new THREE.MeshBasicMaterial({ color: "#ff7a26", transparent: true, opacity: 0.0 });
    M.sail = lam("sailPomp", () => ({ color: "#f1efe6" }));
    // P5v3 §6.3: layar kapal TAN (#e0b96a) — layar putih #f1efe6 TIDAK TERBACA
    // di atas kuil putih + asap abu-abu (firsthand t=28/30). M.sail TETAP
    // putih/krem untuk kertas/gulungan (jangan diubah).
    M.sailShip = lam("sailShipPomp", () => ({ color: "#e0b96a" }));
    M.castWhite = lam("castWhitePomp", () => ({ color: "#efece2" }));
    // R5: material baru (JANGAN ubah M.sail/M.sailShip/M.castWhite global).
    M.quillShaft = lam("quillShaftPomp", () => ({ color: "#cbb37e" })); // batang quill tan (dulu putih #f1efe6 = batang putih tebal f1040)
    M.quillVane = lam("quillVanePomp", () => ({ color: "#f0e2c0" })); // bulu krem terang (dulu tan #e0b96a = tak terbaca)
    M.papyrus = lam("papyrusPomp", () => ({ color: "#d8c49a" })); // gulungan papirus (dulu putih #f1efe6 = pipa)
    M.papyrusDark = lam("papyrusDarkPomp", () => ({ color: "#b89a68" })); // ujung gulungan
    M.plasterWet = new THREE.MeshStandardMaterial({ color: "#e8e2d0", roughness: 0.25 }); // stream basah mengkilap (dulu matte #efece2 = pilar)
    M.loafFresh = lam("loafFreshPomp", () => ({ color: "#c98f3d" }));
    M.loafBurnt = lam("loafBurntPomp", () => ({ color: "#241f1a" }));
    // Fase 1 §4.2: remah (crumb) roti gosong — lebih terang dari kerak (#241f1a),
    // dipakai untuk "belahan" di atas roti S9 (2 zona: kerak gelap vs remah terang).
    // FIX restill-1: #5a4632 terlalu dekat dengan kerak di cahaya golden (roti
    // terbaca bola gelap, 2 zona TIDAK terbaca = OK-LEMAH) — naik ke #8a6a42.
    M.crumb = lam("crumbPomp", () => ({ color: "#8a6a42" }));
    M.mud = new THREE.MeshBasicMaterial({ map: stoneHD("mudPomp", ["#7a6248", "#6b543a", "#866b4d", "#5d4a33"], "#4a3823") });
    for (const [m, r] of [[M.cobble, 7], [M.grass, 45]] as const) {
      const mm = m as THREE.MeshLambertMaterial;
      if (mm.map) { mm.map.wrapS = mm.map.wrapT = THREE.RepeatWrapping; mm.map.repeat.set(r, r); }
    }

    // ---- ground: grass far out, cobble town ----
    const grassG = new THREE.PlaneGeometry(900, 900); grassG.rotateX(-Math.PI / 2);
    const grass = new THREE.Mesh(grassG, M.grass); grass.position.y = -3.0; grass.receiveShadow = true; R.add(grass);
    // P5v3 §6.3 (BUG v2, firsthand t=28/30): tanah kota 220x220 (z -130..90, y=0)
    // MENUTUPI laut (y=-0.6) di z 55..90 — teluk TIDAK PERNAH terlihat.
    // Dipendekkan jadi 220x170, pusat (0,-30) -> z -115..55: laut (z 55..395)
    // kini terlihat. Aman: semua objek kota di z<=55 (rumah<=24, kuil -38,
    // stan<=12, oven 11, strata -14, galian 8, slab 12, puing<=17.5, mound<=8).
    // R3b: townGround DENGAN LUBANG galian (pit) — R3 hapus pitMouth saja TIDAK
    // membuat lubang (townGround menutupi pit; S17 f1640 lantai abu datar).
    // ShapeGeometry + hole; UV dikoreksi ke pemetaan plane (u=(x+110)/220, v=(y+85)/170).
    const tgShape = new THREE.Shape();
    tgShape.moveTo(-110, -85); tgShape.lineTo(110, -85); tgShape.lineTo(110, 85); tgShape.lineTo(-110, 85); tgShape.closePath();
    const pitHole = new THREE.Path(); // pit world x 4.5-11.5, z 5.5-10.5 -> local y -40.5..-35.5
    pitHole.moveTo(4.5, -40.5); pitHole.lineTo(11.5, -40.5); pitHole.lineTo(11.5, -35.5); pitHole.lineTo(4.5, -35.5); pitHole.closePath();
    tgShape.holes.push(pitHole);
    const townG = new THREE.ShapeGeometry(tgShape);
    { const tp = townG.attributes.position as THREE.BufferAttribute; const tu = townG.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < tp.count; i++) tu.setXY(i, (tp.getX(i) + 110) / 220, (tp.getY(i) + 85) / 170); }
    townG.rotateX(-Math.PI / 2);
    const townGround = new THREE.Mesh(townG, M.cobble); townGround.receiveShadow = true; townGround.position.set(0, 0, -30); R.add(townGround);
    // ---- sea: the bay south of the town (Misenum side) ----
    const seaG = new THREE.PlaneGeometry(700, 340); seaG.rotateX(-Math.PI / 2);
    this.sea = new THREE.Mesh(seaG, M.sea); this.sea.position.set(0, -0.6, 225); this.sea.receiveShadow = true; R.add(this.sea);

    // ---- Vesuvius: broad cone + dark crater top + glow ----
    {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(150, 130, 32), M.volcano);
      cone.position.set(VESUVIUS[0], 65, VESUVIUS[2]); cone.castShadow = true; this.volcano.add(cone);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(28, 42, 18, 24), M.volcanoTop);
      top.position.set(VESUVIUS[0], 122, VESUVIUS[2]); this.volcano.add(top);
      this.craterGlow = new THREE.Mesh(new THREE.CircleGeometry(12, 24), M.glow); // R3c: r 26->12 (R3b: kubah pink di puncak)
      this.craterGlow.rotation.x = 0; this.craterGlow.position.set(VESUVIUS[0], 122, VESUVIUS[2] + 5); // R3c: y 128->122 masuk mulut kawah (R3: vertikal di bibir kawah selatan)
      this.volcano.add(this.craterGlow);
      // smoke column: stacked puffs rising and drifting south with the wind
      for (let i = 0; i < 8; i++) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), i < 3 ? M.smokeDark : M.smoke);
        s.position.set(VESUVIUS[0] + i * 3.5, 140 + i * 22, VESUVIUS[2] + i * 6);
        s.scale.setScalar(18 + i * 7);
        this.smoke.push(s); this.volcano.add(s);
      }
    }
    R.add(this.volcano);

    // ---- the town: houses with terracotta pyramid roofs, a forum temple, stalls ----
    const house = (x: number, z: number, w: number, d: number, h: number, rot: number, red = false) => {
      const g = new THREE.Group();
      const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), red ? M.plasterRed : M.plaster);
      walls.position.y = h / 2; walls.castShadow = true; walls.receiveShadow = true; g.add(walls);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, h * 0.55, 4), M.roof);
      roof.position.y = h + h * 0.27; roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, d / w); roof.castShadow = true; g.add(roof);
      const door = new THREE.Mesh(new THREE.BoxGeometry(w * 0.22, h * 0.5, 0.15), M.dark);
      door.position.set(0, h * 0.25, d / 2 + 0.05); g.add(door);
      for (const sx of [-1, 1]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(w * 0.16, h * 0.22, 0.12), M.dark);
        win.position.set(sx * w * 0.28, h * 0.62, d / 2 + 0.04); g.add(win);
      }
      g.position.set(x, 0, z); g.rotation.y = rot;
      this.town.add(g);
      return g;
    };
    house(-14, -8, 9, 7, 5, 0.1); house(12, -12, 8, 7, 4.5, -0.15); house(-20, 8, 7, 6, 4, 0.2, true);
    house(18, 6, 9, 6, 5, -0.1, true); house(-8, -24, 8, 7, 4.5, 0.05); house(8, -26, 7, 6, 4, 0.0);
    house(-26, -18, 7, 6, 4, 0.3); house(24, -16, 8, 6, 4.5, -0.2);
    // forum temple: steps + columns + architrave + pediment
    {
      const temple = new THREE.Group();
      for (let i = 0; i < 3; i++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(16 - i * 1.2, 0.5, 12 - i * 1.2), M.marbleDark);
        step.position.y = 0.25 + i * 0.5; step.receiveShadow = true; temple.add(step);
      }
      for (let k = 0; k < 6; k++) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 7, 10), M.marble);
        col.position.set(-6.25 + k * 2.5, 5, 4.5); col.castShadow = true; temple.add(col);
      }
      const arch = new THREE.Mesh(new THREE.BoxGeometry(16, 1.2, 2), M.marble);
      arch.position.set(0, 9, 4.5); arch.castShadow = true; temple.add(arch);
      // R5fix1: pelat "POMPEII" di architrave (S20) — gatePlate lama di
      // (-3.5,5.15,18.35) ada DI BELAKANG kamera S20 (z 15.5-20) sehingga
      // tidak pernah terbaca di f2000/f2015. Pelat baru 5.0x1.2 di depan arch
      // (lokal (0,9,5.6) ~ dunia (-2,9,-33.2)), menghadap +z ke kamera S20.
      const templePlate = makeTextPlate("plateTemple", ["POMPEII"], 5.0, 1.2);
      templePlate.position.set(0, 9, 5.6); temple.add(templePlate);
      const ped = new THREE.Mesh(new THREE.ConeGeometry(11.5, 3.2, 4), M.marbleDark);
      ped.position.set(0, 11.2, 4.5); ped.rotation.y = Math.PI / 4; ped.scale.set(1, 1, 0.32); temple.add(ped);
      const cella = new THREE.Mesh(new THREE.BoxGeometry(10, 7, 8), M.marble);
      cella.position.set(0, 5, -1); cella.castShadow = true; temple.add(cella);
      temple.position.set(-2, 0, -38); temple.rotation.y = 0.08;
      this.town.add(temple);
    }
    // market stalls + cart + lanterns + cypress trees
    for (const [x, z, kind] of [[-6, 10, "stall-green"], [12, 16, "stall-red"], [14, 2, "stall-green"]] as const) { // R3b: stall-red (4,12)->(12,16), keluar foreground S5a
      const o = kitClone(kit, kind, 3.2);
      if (o) { o.position.set(x, 0, z); o.rotation.y = (x * 7) % 3; this.town.add(o); }
    }
    {
      const o = kitClone(kit, "cart", 2.6);
      if (o) { o.position.set(-10, 0, 2); o.rotation.y = 0.7; this.town.add(o); }
    }
    // R5 crosser S13: gerobak kedua di area strata (didorong penggali i:32,
    // R5fix2 (butir 9): f1230-1270, (3.0,-10.0)->(1.5,-10.0) — dulu f1180-1230 (-6,-9)->(-4.5,-9) = di luar frame S13a/a2 (close-up); kini jendela S13b (lebar ~4,8 m), masuk frame dari kanan; animasi + visibility di update().
    {
      // R5fix1: cart13 DIBANGUN TANGAN (dulu kitClone "cart" = lempeng abu-abu
      // datar, tidak terbaca sebagai kereta). Bak + 2 roda berjari-jari +
      // gagang + karung; antarmuka sama (this.cart13 Group, posisi (-6,0,-9),
      // animasi x -6->-4.5 + visible id 13 di update()). Bedjang memanjang
      // sumbu x (arah dorong), gagang di belakang (-x, sisi pendorong).
      const cart = new THREE.Group();
      const bed = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 1.1), M.wood);
      bed.position.y = 0.62; bed.castShadow = true; cart.add(bed);
      for (const s of [-1, 1]) {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 8, 18), M.woodDark);
        rim.rotation.y = Math.PI / 2; rim.position.set(0, 0.55, s * 0.62); rim.castShadow = true; cart.add(rim);
        for (let k = 0; k < 4; k++) {
          const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.0, 0.05), M.wood);
          spoke.rotation.x = k * Math.PI / 4; spoke.position.set(0, 0.55, s * 0.62); cart.add(spoke);
        }
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 10), M.woodDark);
        hub.rotation.x = Math.PI / 2; hub.position.set(0, 0.55, s * 0.62); cart.add(hub);
      }
      for (const s of [-1, 1]) {
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8), M.wood);
        handle.rotation.z = Math.PI / 2 + 0.5; handle.position.set(-1.6, 0.45, s * 0.4); cart.add(handle);
      }
      for (const [sx, sz, s] of [[-0.5, -0.25, 0.9], [0.3, 0.2, 0.75]] as const) {
        const sack = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), M.plaster);
        sack.scale.set(1.4, s, 1); sack.position.set(sx, 0.85, sz); sack.castShadow = true; cart.add(sack);
      }
      cart.position.set(3.0, 0, -10.0);
      cart.rotation.y = Math.PI; // R5fix2: gagang ke TIMUR (ke pendorong di (4.9,-10.0) — dulu gagang barat, pendorong mendorong dari sisi yang salah)
      // R5fix2 (butir 9): cart di `strata`, BUKAN `town` — town.visible = buried<0.5
      // (l.1264) sehingga town (dan cart di dalamnya) TERSEMBUNYI di S13 (buried>=0.5);
      // strata.visible = id 13/14, jadi cart kini benar-benar render di S13b f1250.
      this.cart13 = cart; this.strata.add(cart);
    }
    // R5 crosser S14: 2 kepul debu foreground (ambient, bukan karakter — suasana
    // khidmat menyikat cetakan; debu melintas = crosser yang benar secara narasi).
    {
      const dm = new THREE.MeshBasicMaterial({ color: "#b8a98a", transparent: true, opacity: 0.25, depthWrite: false });
      this.dustPuff1 = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), dm);
      this.dustPuff1.position.set(2.5, 1.2, -7.5); this.dustPuff1.visible = false; this.town.add(this.dustPuff1);
      this.dustPuff2 = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), dm.clone());
      this.dustPuff2.position.set(3.5, 1.0, -8); this.dustPuff2.visible = false; this.town.add(this.dustPuff2);
    }
    for (const [x, z] of [[5, 18], [14, 14], [-12, -2], [16, -6]] as const) { // R3b: lentera (1,18)->(5,18), keluar garis S5a (tiang di belakang kepala Titus f424)
      const o = kitClone(kit, "lantern", 2.2);
      if (o) { o.position.set(x, 0, z); this.town.add(o); }
    }
    // R3: foreground pasar S1/S2 (isi bawah frame yang kosong ~45% jalan batu — YT4/INK).
    for (const [bx, bz, br] of [[-3, 20, 0.35], [0, 22, 0.28], [-2, 18, 0.3], [1, 18, 0.25]] as const) {
      const fb = new THREE.Mesh(new THREE.CylinderGeometry(br, br * 0.8, 0.5, 12), M.wood);
      fb.position.set(bx, 0.25, bz); fb.castShadow = true; this.town.add(fb);
    }
    // R3: puing di jalan S4/S8 (isi bawah frame — YT4: S4 f390 bawah 45% batu kosong, S8 semua key).
    for (const [rx, rz, rs] of [[-1.5, 10, 0.3], [-0.5, 11, 0.22], [-2.5, 9, 0.25], [0, 12, 0.2]] as const) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 0), M.ash);
      rock.position.set(rx, rs * 0.5, rz); rock.castShadow = true; this.town.add(rock);
    }
    // R3 INK: kolom asap di langit S7 (R2: f690 langit oranye DATAR void tanpa detail).
    for (const [sx, sy, sz] of [[-15, 20, -40], [-25, 25, -60]] as const) {
      const sm = new THREE.Mesh(new THREE.CylinderGeometry(3, 4, 20, 10), new THREE.MeshBasicMaterial({ color: "#5a4a3a", transparent: true, opacity: 0.55, fog: false }));
      sm.position.set(sx, sy, sz); this.town.add(sm); this.smokeCols.push(sm); // R3c: gate ke S7 saja
    }
    // ---- P5v4 R2: GAPURA "POMPEII" (S1 wide) — pelat diegetik di ambang
    // gerbang kota (belum pernah dibangun — grep 0 hit di R1). Tiang batu di
    // (-6.8,18)/(2.5,18), ambang (-2.15,5.15,18), pelat "POMPEII" 2,0x1,0
    // (rasio 2:1, tekstur 512x256) di muka selatan ambang. NDC wide S1a:
    // tiang 22%W/95%W, pelat 57%W/63%H. Garis pandang S4a lewat ambang di
    // y≈4,1 < 4,5 (ambang bawah) + S2 lewat bukaan di bawah ambang — aman.
    {
      for (const px of [-6.8, 2.5] as const) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.5, 0.5), M.marble);
        post.position.set(px, 2.25, 18); post.castShadow = true; this.town.add(post);
      }
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(9.8, 1.3, 0.6), M.marble);
      lintel.position.set(-2.15, 5.15, 18); lintel.castShadow = true; this.town.add(lintel);
      const gatePlate = (this.plateGate = makeTextPlate("plateGate", ["POMPEII"], 2.0, 1.0, "#e8dcc0", "#2a2018")); // R3: field (lifetime)
      gatePlate.position.set(-3.5, 5.15, 18.35); this.town.add(gatePlate); // R3b: (-2.15)->(-3.5), "POMPEII" penuh di S1c f75
    }
    for (const [x, z, h] of [[-32, -6, 9], [30, -2, 8], [-28, 20, 7], [28, 22, 9], [-36, -30, 8], [34, -30, 7]] as const) {
      const o = kitClone(kit, "tree_cone", h);
      if (o) { o.position.set(x, 0, z); o.rotation.y = (x * 13 + z * 7) % 6; this.town.add(o); }
    }
    for (const [x, z] of [[-24, 30], [20, 24], [-30, 12]] as const) { // R3b: oak (-18,24)->(-24,30), keluar sudut S17b
      const o = kitClone(kit, "tree_oak", 8);
      if (o) { o.position.set(x, 0, z); this.town.add(o); }
    }
    for (const [x, z] of [[-16, 16], [16, 16]] as const) {
      const o = kitClone(kit, "plant_bushDetailed", 1.4);
      if (o) { o.position.set(x, 0, z); this.town.add(o); }
    }
    // ---- P5v3 §6.1: atap runtuh (S3b) — kanopi jalan di (1,10), BUKAN stan (4,12).
    // NDC probe v3: atap di stan OUT dari frame S3 (ndc x s.d. 7,96) — kamera S3
    // tidak bisa memuat Titus + stan sekaligus (jarak sudut ~50° vs lebar frame
    // ~27°). Kanopi (1,10) ada di sumbu pandang S3b (panel ~atas-tengah frame).
    // 2 tiang kayu di (-0.5,10)/(2.5,10) — di luar jalur lari S4b (Titus x=0,
    // tiang barat 0,5 m di kiri jalurnya) + tidak menutup Titus di S3a (tiang
    // timur 0,5 m di kanan garis pandang). Panel + 3 balok jatuh 3 tahap sinkron
    // roof_thud f495/555/600 (animasi di update()). Di S1-S2 kanopi UTUH; di S3
    // jatuh; di S4 tergeletak di tanah.
    {
      for (const px of [-0.5, 2.5] as const) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.15, 3, 0.15), M.wood);
        post.position.set(px, 1.5, 10); post.castShadow = true; this.town.add(post);
      }
      const panel = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.15, 2.6), M.roof);
      panel.position.set(1, 3.5, 10); panel.castShadow = true; this.town.add(panel);
      this.roofPanel = panel;
      for (let k = 0; k < 3; k++) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 3.2), M.wood);
        beam.position.set(0.1 + k * 0.9, 3.2, 10); beam.rotation.y = 0.06 * (k - 1); beam.castShadow = true;
        this.town.add(beam); this.roofBeams.push(beam);
        const dust = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8),
          new THREE.MeshBasicMaterial({ color: "#cfc8bc", transparent: true, opacity: 0, depthWrite: false }));
        dust.position.set(0.1 + k * 0.9, 0.7, 10.5); dust.scale.setScalar(0.001);
        this.town.add(dust); this.roofDust.push(dust);
      }
    }
    // ---- P5v3 §6.1 (P15): tumpukan abu 3 m + mistar "3 METER" (S3) ----
    // Kerucut abu di (0,5.5) — TUMBUH selama S3 (scale.y mengikuti ashAt);
    // mistar vertikal 3 m di (0.8,5.5) + pelat "3 METER" di atasnya.
    // Di sumbu pandang S3b (kamera (5,2.5,14) -> Titus (2,8)) — abu setinggi
    // manusia = perbandingan ukuran langsung (P15). Grup ini hanya tampil
    // saat abu mulai turun (update(): ash > 0.02).
    {
      const pile = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3, 14), M.ash);
      pile.position.set(0, 0, 5.5); pile.castShadow = true; this.ashPileGroup.add(pile);
      this.ashPile = pile;
      const ruler = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3, 0.05), M.dark);
      ruler.position.set(0.8, 1.5, 5.5); this.ashPileGroup.add(ruler);
      this.ashRuler = ruler;
      const plate = (this.plate3m = makeTextPlate("plate3m", ["3 METER"], 1.0, 0.5)); // R3: field (lifetime)
      plate.position.set(0.8, 3.35, 5.5); this.ashPileGroup.add(plate);
      this.town.add(this.ashPileGroup);
    }
    // ---- P5v3 §6.9: prasasti "79 MASEHI" (S2) — tablet batu di dekat kuil,
    // di sumbu pandang S2a (kamera (-2,2,15.5) -> Vesuvius; ~5.7° dari sumbu).
    {
      const tablet = (this.plate79 = makeTextPlate("plate79", ["79 MASEHI"], 3.0, 1.5, "#d8cba8", "#2a2018")); // R3: field (lifetime)
      tablet.position.set(-8.5, 0.75, -20); tablet.rotation.y = 0.1; this.town.add(tablet); // R5fix1: x -6 -> -8.5 (tablet tertutup kepala Titus di S2 f135)
      const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.3, 0.6), M.marbleDark);
      base.position.set(-8.5, 0.15, -20); base.rotation.y = 0.1; this.town.add(base);
    }
    R.add(this.town);

    // ---- ash overlay + scattered ash patches (streets greying under the fall) ----
    // P5v3 §6.3: sama seperti tanah kota — dipendekkan ke 220x170, pusat (0,-30),
    // agar tidak menutupi laut di z 55..90.
    {
      const g = new THREE.PlaneGeometry(220, 170); g.rotateX(-Math.PI / 2);
      this.ashOverlay = new THREE.Mesh(g, (M.ashFlat as THREE.MeshBasicMaterial).clone());
      this.ashOverlay.position.set(0, 0.08, -30); this.ashOverlay.receiveShadow = true; R.add(this.ashOverlay);
      const patchGeo = new THREE.CircleGeometry(1, 20); patchGeo.rotateX(-Math.PI / 2);
      for (let i = 0; i < 12; i++) {
        const p = new THREE.Mesh(patchGeo, (M.ashFlat as THREE.MeshBasicMaterial).clone());
        const a = i * 2.4, d = 8 + (i % 4) * 7;
        p.position.set(Math.cos(a) * d, 0.12, -20 + Math.sin(a) * d);
        p.scale.setScalar(3 + (i % 3) * 2.5);
        this.ashPatches.push(p); R.add(p);
      }
    }
    // ---- buried mounds: smooth ash domes that hide the town (shots 7-8) ----
    {
      const mGeo = new THREE.SphereGeometry(1, 20, 12);
      for (const [x, z, s] of [[-14, -8, 9], [12, -12, 8], [-20, 8, 7], [18, 6, 9], [-2, -38, 12], [0, -20, 10]] as const) {
        const m = new THREE.Mesh(mGeo, M.ash);
        m.position.set(x, 0.4, z); m.scale.set(s, s * 0.28, s * 0.8);
        this.mounds.push(m); R.add(m);
      }
      // P5v3 §6.8: tumbuhan timelapse (S8a) — semak di lereng atas tiap bukit,
      // TUMBUH (scale 0->1.4) selama S8a f1350-1451 (animasi di update()).
      // y = 0.4 + s*0.28*0.7 (di lereng atas, di bawah puncak). Hanya tampil
      // saat bukit terlihat (buried > 0.02) + sudah tumbuh (update()).
      for (const [x, z, s] of [[-14, -8, 9], [12, -12, 8], [-20, 8, 7], [18, 6, 9], [-2, -38, 12], [0, -20, 10]] as const) {
        const p = kitClone(kit, "plant_bush", 1.0);
        if (p) {
          p.position.set(x + 1, 0.4 + s * 0.28 * 0.7, z + 0.5);
          p.scale.setScalar(0.001); p.visible = false;
          this.timelapsePlants.push(p); R.add(p);
        }
      }
    }
    // ---- pyroclastic surge: FIRE wall racing from the volcano (shot 4) ----
    // P5v3 §6.2: v2 abu-abu gelap #3a3430 (M.smokeDark) TIDAK TERBACA di langit
    // gelap (firsthand t=23: surge ada tapi terbaca "langit gelap"). Kini
    // gradien api->asap: puff depan (paling dekat kota, tiba duluan) paling
    // terang oranye; belakang makin gelap merah-cokelat. MeshBasicMaterial
    // (tak kena cahaya) = warna terang terbaca sebagai pijar di langit gelap.
    // Geometri/posisi TIDAK diubah (puff sudah mengisi frame — hanya kontras).
    {
      const surgeCols = ["#ff8a2a", "#ff6a1a", "#d84a12", "#8a4a30"];
      for (let i = 0; i < 4; i++) {
        const mat = new THREE.MeshBasicMaterial({ color: surgeCols[i], transparent: true, opacity: 0.7, depthWrite: false });
        const s = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), mat);
        s.scale.set(26 + i * 8, 12 + i * 3, 20);
        this.surgePuffs.push(s); this.surge.add(s);
      }
    }
    R.add(this.surge);
    // ---- falling pumice + ash: 1200 points, y is a pure function of t ----
    {
      const N_P = 1200;
      const base = new Float32Array(N_P * 3);
      for (let i = 0; i < N_P; i++) {
        base[i * 3] = -45 + Math.random() * 90;
        base[i * 3 + 1] = Math.random() * 60;
        base[i * 3 + 2] = -55 + Math.random() * 110;
      }
      this.ashFallBase = base;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(base.slice(), 3));
      const mat = new THREE.PointsMaterial({ color: "#cfc8bc", size: 0.4, transparent: true, opacity: 0 });
      this.ashFall = new THREE.Points(geo, mat);
      this.ashFall.frustumCulled = false;
      R.add(this.ashFall);
    }
    // ---- R4: debu galian (S13/S14/S16) — 60 partikel di dekat strata/sikat,
    // period-correct (debu dari menyikat, BUKAN hujan abu 1748).
    {
      const N_D = 60;
      const base = new Float32Array(N_D * 3);
      for (let i = 0; i < N_D; i++) {
        base[i * 3] = -2 + Math.random() * 6;
        base[i * 3 + 1] = Math.random() * 3;
        base[i * 3 + 2] = -16 + Math.random() * 6;
      }
      this.digDustBase = base;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(base.slice(), 3));
      const mat = new THREE.PointsMaterial({ color: "#b8a98a", size: 0.15, transparent: true, opacity: 0.35 });
      this.digDust = new THREE.Points(geo, mat);
      this.digDust.frustumCulled = false;
      R.add(this.digDust);
    }
    // ---- Misenum terrace (shots 5-6): stone platform + writing desk + scroll ----
    {
      const plat = new THREE.Mesh(new THREE.BoxGeometry(14, 1, 10), M.marbleDark);
      plat.position.set(0, 0.5, 100); plat.receiveShadow = true; this.terrace.add(plat);
      for (let k = 0; k < 5; k++) {
        const bal = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.1, 0.5), M.marble);
        bal.position.set(-6 + k * 3, 1.5, 95.2); this.terrace.add(bal);
      }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(14, 0.3, 0.4), M.marble);
      rail.position.set(0, 2.1, 95.2); this.terrace.add(rail);
      const deskTop = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 1.2), M.wood);
      deskTop.position.set(-2, 1.9, 97); deskTop.castShadow = true; this.terrace.add(deskTop);
      for (const [dx, dz] of [[-1, -0.4], [1, -0.4], [-1, 0.4], [1, 0.4]] as const) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.9, 0.14), M.wood);
        leg.position.set(-2 + dx, 0.95, 97 + dz); this.terrace.add(leg);
      }
      // R5 P-C3: gulungan PAPIRUS (bukan pipa putih) — badan papirus + ujung tergulung.
      const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.1, 10), M.papyrus);
      scroll.rotation.z = Math.PI / 2; scroll.position.set(-2, 2.05, 97); this.terrace.add(scroll);
      for (const sx of [-0.58, 0.58]) {
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.06, 16), M.papyrusDark);
        cap.rotation.z = Math.PI / 2; cap.position.set(-2 + sx, 2.05, 97); this.terrace.add(cap);
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.07, 8), M.dark);
        core.rotation.z = Math.PI / 2; core.position.set(-2 + sx, 2.05, 97); this.terrace.add(core);
      }
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.02, 0.7), M.sail);
    const sheet2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.02, 0.7), M.sail); sheet2.position.set(-1.0, 2.01, 97.3); sheet2.rotation.y = -0.15; this.terrace.add(sheet2); // R3 YT8: lembar datar KEDUA (DUA surat di meja)
      sheet.position.set(-1.2, 2.0, 97); sheet.rotation.y = 0.2; this.terrace.add(sheet);
      // P5v2: garis tinta di lembaran — TUMBUH saat Pliny menulis (S6, f1000-1100,
      // update(): scale.x 0.001 -> 1, tumbuh kiri->kanan). Anak sheet (koordinat lokal).
      // Panjang 0.5 m (bukan 0.7): ujung timur garis (x dunia -1.05) tetap IN di CU
      // S6b (fov 30 sempit; garis 0.7 m ujungnya -0.85 = OUT ndc 1.09-1.49, probe v2).
      // P5v3 ronde-3: tinta DITEBALKAN + DIANGKAT (was 0.015 tebal, 0.05 lebar,
      // y=0.02 — hanya 2.5 mm di atas kertas, z-fighting/tak terbaca di S6b,
      // GAGAL f1030/f1065). Kini 0.03 tebal, 0.08 lebar, y=0.035 (jelas di atas
      // kertas, terbaca sebagai goresan).
      // P5v3 ronde-4: tinta DIPERPANJANG (0.5 -> 0.7 m) + DIPERSempit (0.08 ->
      // 0.06) — di ronde-3 tinta 0.33 m (ik=0.65) terbaca sebagai BLOK gelap,
      // bukan goresan (LOLOS-LEMAH f1065). Kini 0.46 m di f1065, jelas garis.
      this.inkLine = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.03, 0.06), M.dark);
      this.inkLine.position.set(-0.35, 0.035, 0); sheet.add(this.inkLine);
      // P5v3 ronde-3: QUILL 3D di atas kertas (S6b insert) — quill 2D di sprite
      // karakter TIDAK terbaca dari kamera top-down (tangan di bawah tepi meja,
      // terhalang meja; GAGAL f1030/f1065). Quill 3D ini bergerak mengikuti ujung
      // garis tinta + sapuan (sweep) selama menulis (f1000-1100) — bukti visual
      // "tangan MEMEGANG quill" + tinta TUMBUH. Anak terrace (koordinat dunia).
      {
        // R5 P-C1: quill 3D — batang TAN tipis (bukan putih tebal) + bulu BESAR
        // krem terang + ujung tinta PANJANG + rotasi lebih miring ke kertas.
        const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.012, 0.016), M.quillShaft);
        shaft.position.set(0.12, 0.05, 0); this.quill3d.add(shaft);
        const vane = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.13), M.quillVane);
        vane.position.set(0.14, 0.13, 0); vane.rotation.x = -0.35; vane.rotation.z = 0.25;
        this.quill3d.add(vane);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.16, 6), M.dark);
        tip.rotation.z = Math.PI / 2; tip.position.set(-0.18, 0.01, 0); this.quill3d.add(tip);
        // P5v3 ronde-5: TANGAN 3D memegang quill (S6b) — tangan 2D di sprite
        // karakter tak pernah terlihat di atas meja (di bawah tepi meja y=1.9,
        // terhalang meja; S6b LOLOS-LEMAH f1065: quill + tinta jelas, tangan
        // TAK ADA). Tangan ini (bola pipih warna kulit, menggenggam batang
        // quill) adalah anak quill3d — ikut bergerak mengikuti ujung tinta +
        // sapuan, jadi 'tangan MEMEGANG quill' terbaca di insert.
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 8), new THREE.MeshLambertMaterial({ color: "#e8b88a" }));
        hand.scale.set(1, 0.72, 1); hand.position.set(0.02, 0.07, 0); this.quill3d.add(hand);
        this.quill3d.scale.setScalar(1.3);
        this.quill3d.position.set(-1.54, 2.06, 97.0);
        this.quill3d.rotation.set(0, 0.6, 0.55); // R5 P-C1: rotasi 0.25->0.55 (lebih miring ke kertas, ujung ke garis tinta)
        this.quill3d.visible = false;
        this.terrace.add(this.quill3d);
      }
      // P5v3 §6.4: GULUNGAN KEDUA di meja (S6b insert: DUA gulungan terlihat —
      // satu sedang ditulis, satu menunggu). Di (-2.8,2.05,97), sejajar gulungan 1.
      // R5 P-C3: papirus + ujung tergulung (sama seperti gulungan 1).
      const scroll2 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.1, 10), M.papyrus);
      scroll2.rotation.z = Math.PI / 2; scroll2.position.set(-2.8, 2.05, 97); this.terrace.add(scroll2);
      for (const sx of [-0.58, 0.58]) {
        const cap2 = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.06, 16), M.papyrusDark);
        cap2.rotation.z = Math.PI / 2; cap2.position.set(-2.8 + sx, 2.05, 97); this.terrace.add(cap2);
        const core2 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.07, 8), M.dark);
        core2.rotation.z = Math.PI / 2; core2.position.set(-2.8 + sx, 2.05, 97); this.terrace.add(core2);
      }
      // P5v3 §6.9: lencana "PLINIUS MUDA" (S5) — papan kecil di tepi selatan
      // teras, di depan Pliny (-4,98), menghadap kamera selatan (S5a/S5b).
      // P5v4 R2: PINDAH (-4.5,1.0,95.5) -> (-3.5,1.0,96.5) — posisi lama
      // 24%W/55%H, terpotong tepi kiri (pelat 1,6 m); NDC R2: 51%W/52%H
      // f900, 52%W/47%H f930 — tengah frame, tidak menutupi Pliny (29-36%W).
      const badge = (this.platePliny = makeTextPlate("platePliny", ["PLINIUS MUDA"], 0.6, 0.3)); // R3: 0.8x0.4 muka meja (R2 1.6x0.8 di belakang meja = "US MU") | R5fix1: 0.6x0.3 + x -2.8 -> -1.3 (badge terpotong tepi kiri "NIUS MUDA"/"A" di semua kunci S12)
      badge.position.set(-1.3, 2.2, 97.7); this.terrace.add(badge); // R3c: x -3.0->-2.8 (angka stickman; R3: berdiri di atas meja)
      const badgeBase = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.1), M.woodDark);
      badgeBase.position.set(-1.3, 2.0, 97.7); this.terrace.add(badgeBase); // R3c: ikut lencana
      // P5v4 R2 — JRENG S10 (colorful 61,6-63,7, bar 70): mangkuk buah +
      // kain teal di meja tulis — aksen hue hangat/dingin di foreground bawah
      // frame (oranye/merah/ungu/teal) tanpa menaikkan saturasi global.
      // Mangkuk di (-1.3,2.0,97.3) di atas meja (-2,1.9,97); kain di ujung
      // barat meja (-2.8,2.0,97). Keduanya di selatan Pliny — tidak menutupi
      // kapal (59%W/20%H) maupun wajah.
      {
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.18, 0.12, 14), M.plasterRed);
        bowl.position.set(-0.5, 2.0, 97.3); this.terrace.add(bowl); // R5fix1: x -1.3 -> -0.5 (ikut badge geser — mangkuk jangan menutupi badge baru)
        const fruits: [number, number, number, string][] = [
          [-0.65, 2.1, 97.25, "#e07b2a"], [-0.4, 2.1, 97.35, "#c0353a"], [-0.52, 2.12, 97.45, "#7b5ac9"],
        ];
        for (const [fx, fy, fz, col] of fruits) {
          const fr = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshLambertMaterial({ color: col }));
          fr.position.set(fx, fy, fz); this.terrace.add(fr);
        }
        const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.9), new THREE.MeshLambertMaterial({ color: "#2f6f6a" }));
        cloth.position.set(-2.8, 2.0, 97); cloth.rotation.y = 0.15; this.terrace.add(cloth);
      }
    }
    R.add(this.terrace);
    // ---- rescue ship (shots 5-6): hull + mast + sail on the bay ----
    // P5v3 §6.3: v2 di (2,80) — di ATAS tanah kota (laut tertutup, firsthand
    // t=28/30: TIDAK ADA laut/kapal). Kini di (1,62), di atas laut yang terlihat
    // (tanah kota dipendekkan ke z<=55); berlayar ke utara z=62-(t-26.865)*0.55.
    // P5v3 ronde-3: kapal pindah (1,86) -> (1,62) — di z=86 lambung terhalang
    // rail teras (y=2.1) dari kamera S5 (garis pandang ke lambung lewat DI
    // BAWAH rail); di z=62 lambung lewat DI ATAS rail (kamera S5a/S5b kini
    // y=3.0). Layar TAN (M.sailShip #e0b96a) — putih tidak terbaca di atas
    // kuil/asap. Wake (jejak buih) di belakang kapal = bukti ia BERLAYAR.
    {
      const hull = new THREE.Mesh(new THREE.BoxGeometry(5, 1.1, 1.8), M.wood);
      hull.position.y = 0.4; hull.castShadow = true; this.ship.add(hull);
      const bow = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.6, 4), M.wood);
      bow.rotation.z = -Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.position.set(3.2, 0.4, 0); this.ship.add(bow);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 6.5, 8), M.wood); // R3: tiang dipertebal
      mast.position.y = 3.8; this.ship.add(mast);
      const sailShape = new THREE.Shape(); sailShape.moveTo(-2.25, 0); sailShape.lineTo(2.25, 0); sailShape.lineTo(0, 3.6); sailShape.closePath();
      const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape), M.sailShip); // R3: layar SEGITIGA 4.5x3.6 (R2 kotak cokelat datar)
      sail.position.set(0, 3.4, 0.3); sail.material.side = THREE.DoubleSide; this.ship.add(sail);
      // P5v3 ronde-3: pennant merah di puncak tiang — penanda kapal (layar
      // tan polos dari jauh terbaca sebagai dinding/bangunan; pennant + tiang
      // + lambung + wake = kapal). Segitiga kecil (cone 3 sisi, horizontal).
      const pennant = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.7, 3), M.plasterRed);
      pennant.rotation.z = Math.PI / 2; pennant.rotation.y = Math.PI / 2;
      pennant.position.set(0.45, 7.2, 0); this.ship.add(pennant);
      // R3 YT8: Plinius Tua berdiri di geladak (kapal R2 KOSONG — tanpa awak)
      const deckman = new THREE.Group();
      const dmBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.6, 4, 8), new THREE.MeshLambertMaterial({ color: "#a33c2a" })); dmBody.position.y = 0.5; deckman.add(dmBody);
      const dmHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshLambertMaterial({ color: "#c8a06a" })); dmHead.position.y = 1.05; deckman.add(dmHead);
      deckman.position.set(0.8, 0.95, 0); this.ship.add(deckman);
      // wake: 2 bidang putih translusen di belakang kapal (lokal +z = buritan,
      // kapal berlayar ke utara/-z) — melebar + memudar ke belakang.
      const wakeMat = new THREE.MeshBasicMaterial({ color: "#e8f0f0", transparent: true, opacity: 0.45, depthWrite: false });
      const wake1 = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 4), wakeMat);
      wake1.rotation.x = -Math.PI / 2; wake1.position.set(0, -0.05, 4.5); this.ship.add(wake1);
      const wakeMat2 = wakeMat.clone(); wakeMat2.opacity = 0.28;
      const wake2 = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 5), wakeMat2);
      wake2.rotation.x = -Math.PI / 2; wake2.position.set(0, -0.05, 8.5); this.ship.add(wake2);
      this.ship.position.set(1, -0.2, 74); // R3 STICKMAN: z 62->74 (lambung di air biru, bukan jalur hijau)
      this.ship.rotation.y = -0.5;
    }
    R.add(this.ship);
    // ---- dig pit (shot 9): trench + exposed wall + Fiorelli's plaster cast ----
    {
      const [px, pz, W, D, L] = [PIT[0], PIT[2], 7, 2.6, 5];
      for (const [mat, y0, y1] of [[M.ash, 0, 0.85], [M.mud, 0.85, 1.7], [M.ash, 1.7, 2.6]] as [THREE.Material, number, number][]) {
        const h = y1 - y0;
        for (const [w, d, x, z] of [[W, 0.15, 0, -L / 2], [W, 0.15, 0, L / 2], [0.15, L, -W / 2, 0], [0.15, L, W / 2, 0]] as const) {
          const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
          wall.position.set(px + x, -(y0 + h / 2), pz + z); this.pit.add(wall);
        }
      }
      const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.15, L), M.mud);
      floor.position.set(px, -D, pz); this.pit.add(floor);
      // P5v3 ronde-5: MULUT GALIAN (bidang gelap = lubang) — pit 2.6 m di bawah
      // tanah kota (y=0) TERTUTUP bidang tanah, jadi dari kamera S9 pit terbaca
      // DATAR (cetakan tampak melayang di atas tanah; tuangan tak terhubung;
      // GAGAL f1615/f1791). Bidang gelap ini (6.8x4.8 m, y=0.05, anak pit —
      // hanya terlihat saat dig>0) adalah mulut lubang: cetakan NAIK KELUAR
      // dari kegelapan, aliran plester MASUK ke kegelapan. Warna gelap = dalam
      // (sedikit cahaya mencapai dasar). Sedikit lebih kecil dari W x L agar
      // tepi tanah/abu di sekeliling mulut tetap terlihat.
      // R3 BOT TELE: pitMouth DIHAPUS — bidang datar opak y=0.05 menutupi dinding/cetakan/kolam (NDC 137-151%H OUT).
      // Galian jadi LUBANG sungguhan (dinding + lantai + cetakan + kolam terlihat dari atas) + rim kayu di tepi mulut.
      for (const [rx, rz, rw, rd] of [[px, pz - 2.5, 7.2, 0.2], [px, pz + 2.5, 7.2, 0.2], [px - 3.5, pz, 0.2, 4.8], [px + 3.5, pz, 0.2, 4.8]] as const) {
        const rim = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.15, rd), M.wood);
        rim.position.set(rx, 0.08, rz); rim.castShadow = true; this.pit.add(rim);
      }
      // R3: splash disc — genangan plester di kaki stream (tumbuh bersama pourK, terlihat di S17)
      this.splashDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.60, 0.03, 16), new THREE.MeshBasicMaterial({ color: "#d8cbb0" }));
      this.splashDisc.position.set(8.04, -2.33, 10.42); // R5fix2 (butir 1): r 0.45->0.60 + warna #d8cbb0 (dulu M.castWhite #efece2 = nyaris sama dgn kolam, tak terlihat) + posisi ke kaki stream baru (8.3,9.75) | R5fix3: (8.3,9.75)->(8.04,10.26) — ikut kaki stream baru (di bawah bibir kendi) | R5fix3b: ->10.42 (ikut kaki stream tilt 0.17) this.splashDisc.scale.set(0.001, 1, 0.001); this.splashDisc.visible = false; this.pit.add(this.splashDisc);
      // exposed house wall fragment at the pit edge — P5v4 R2: PINDAH dari
      // (6.5,0.8,5.1) ke tepi UTARA pit timur (9.5,0.8,5.3). Posisi lama = di
      // DALAM sumbu pandang S16b (look point (6.5,0.9,5.0) di dalam volume
      // fragmen → dinding merah memenuhi frame f1520) + menutupi papan situs
      // "1.700 TAHUN" + mengisi 25% bawah frame S17a. Posisi baru: NDC OUT
      // dari S16a/S16b/K3-barat/S17a — dinding jadi latar timur, bukan oklusi.
      const frag = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 0.5), M.plasterRed);
      frag.position.set(9.5, 0.8, 5.3); frag.rotation.y = -0.3; frag.castShadow = true; this.pit.add(frag);
      // ash spoil heaps beside the pit
      for (const [hx, hz] of [[px + 5, pz + 1], [px - 5.5, pz - 1]] as const) {
        const heap = new THREE.Mesh(new THREE.ConeGeometry(1.8, 1.4, 12), M.ash);
        heap.position.set(hx, 0.7, hz); heap.castShadow = true; this.pit.add(heap);
      }
      // ---- P5v4 R2: foreground tepi BARAT pit (S16 K3-barat) — lantai abu
      // R1 kosong ~40% frame bawah = dead. Keranjang + sekop bersandar +
      // 2 gundukan tanah di dekat kamera K3 (1,3,8). Dari S17a titik-titik ini
      // di barat (luar frame, pandangan ke tenggara) — aman.
      {
        const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.28, 0.5, 12), M.wood);
        basket.position.set(4.8, 0.25, 8.2); basket.castShadow = true; this.pit.add(basket); // R3c: (5.5,7.5)->(4.8,8.2) keluar badan K3 (R3b: keranjang memotong badan)
        const spade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, 0.3), M.wood);
        spade.position.set(3.5, 0.05, 11.5); spade.rotation.set(0, 0.4, Math.PI / 2); this.pit.add(spade); // R5 P-D3: sekop TERBARING di tanah (dulu bersandar miring 20° — terbaca papan mengambang di kanan stream f1660) | R5fix1: (6.0,7.9) -> (3.5,11.5) keluar sumbu stream
        for (const [mx, mz] of [[3.8, 11.0], [12.0, 8.5]] as const) { // R3: gundukan geser timur (R2 OUT bawah 131-163%H) | R5fix1: (4.0,8.5)/(7.0,8.5) -> (3.8,11.0)/(12.0,8.5) — kerucut bata mengambang di tengah pit f1660/f1700
          const mound = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.4, 10), M.ash);
          mound.position.set(mx, 0.2, mz); mound.castShadow = true; this.pit.add(mound);
        }
        // R5fix1: platform kayu di bawah digger K3 (6.2,7.3) — kakinya melayang
        // di atas void pit (lantai pit y=-2.59, digger y=0 di tepi galian).
        const plat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.3, 1.4), M.wood);
        plat.position.set(6.2, -0.15, 7.3); plat.castShadow = true; this.pit.add(plat);
      }
      // R3d S17a': cetakan geser TIMUR 0.5 m (ujung barat terpotong dinding pit
      // di f1600; kepala tetap dalam frame ~7%W, ujung barat ~54%W lepas dari dinding)
      const cx = px + 0.5;
      // the plaster cast: a still white figure lying in the ash (respectful, no gore)
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.1, 6, 12), M.castWhite);
      body.rotation.z = Math.PI / 2 - 0.12; body.position.set(cx, -D + 0.35, pz); body.castShadow = true;
      this.castFigure.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), M.castWhite);
      head.position.set(cx + 0.95, -D + 0.38, pz + 0.1); head.castShadow = true;
      this.castFigure.add(head);
      // R3c-fix1: wajah pada cetakan (S18 "wajah muncul" — R3c kepala polos terbaca pil/roti)
      // R5fix1: mata .05 -> .09 + mulut .055 -> .10 (wajah tidak terbaca di f1693/f1700)
      // R5fix2 (butir 10): wajah PINDAH ke sisi barat-daya-atas kepala — dulu mata di timur-atas (x+0,09, arah kamera S18 dari barat-daya: dot product -0,31 = sisi JAUH, terhalang bola kepala) + mulut di barat-atas; kini mata/mulut/hidung di sisi yang menghadap kamera S18 (dot product +0,46..+0,88 = terlihat) + mata .09->.11, mulut .10->.12.
      const faceMat = new THREE.MeshBasicMaterial({ color: "#2a2018" });
      for (const s of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), faceMat);
        eye.position.set(cx + 0.95 + s * 0.10, -D + 0.38 + 0.20, pz + 0.1 - 0.16);
        this.castFigure.add(eye);
      }
      const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), faceMat);
      mouth.scale.set(1.8, 0.5, 1); mouth.position.set(cx + 0.95, -D + 0.38 + 0.05, pz + 0.1 - 0.24);
      this.castFigure.add(mouth);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), faceMat);
      nose.position.set(cx + 0.95, -D + 0.38 + 0.14, pz + 0.1 - 0.22);
      this.castFigure.add(nose);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.6, 4, 8), M.castWhite);
      arm.rotation.z = Math.PI / 2 - 0.9; arm.position.set(cx + 0.2, -D + 0.5, pz + 0.2); // R3c: lengan melintang di dada (R3b: kapsul putih terbaca pil/roti)
      this.castFigure.add(arm);
      // R5fix1: lengan KEDUA + KAKI (dulu 1 lengan + kapsul badan — terbaca sosis raksasa di S18c)
      const arm2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.6, 4, 8), M.castWhite);
      arm2.rotation.z = Math.PI / 2 - 0.9; arm2.rotation.x = 0.5; arm2.position.set(cx + 0.2, -D + 0.5, pz - 0.25);
      this.castFigure.add(arm2);
      for (const s of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.55, 4, 8), M.castWhite);
        leg.rotation.z = Math.PI / 2 - 0.12; leg.position.set(cx - 0.75, -D + 0.30, pz + s * 0.17); leg.castShadow = true;
        this.castFigure.add(leg);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.14), M.castWhite);
        foot.position.set(cx - 1.2, -D + 0.28, pz + s * 0.17);
        this.castFigure.add(foot);
      }
      this.pit.add(this.castFigure);
      // P5v2: debu abu di atas cetakan — MEMUDAR saat arkeolog menyikat (S8b,
      // update(): opacity 0.75 -> 0, f1451-1556). Kapsul sedikit lebih besar dari
      // badan cetakan, menutupi bentuk putihnya saat masih berdebu; saat disikat,
      // bentuk tubuh muncul (A1: prop berubah keadaan).
      const dustMat = new THREE.MeshBasicMaterial({ color: "#b9ac93", transparent: true, opacity: 0.75 });
      this.castDust = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 1.2, 4, 10), dustMat);
      this.castDust.rotation.z = Math.PI / 2 - 0.12; this.castDust.position.set(cx, -D + 0.35, pz);
      this.pit.add(this.castDust);
      // ---- P5v3 §6.9: papan tanda "FIORELLI" + "1863" (S9) ----
      // Tiang penanda di tepi selatan galian (8,5.0) — TEPAT di sumbu pandang S9
      // (kamera S9a (8,2.2,3) -> (8,1,9); kamera S9b (8,2.5,2) -> (8,0.5-1,8.5)).
      // NDC probe v3: tiang lama (8.3,5.0) OUT di S9b (di samping kamera (8,2,5),
      // 0,3 m) + papan 1863 di bawah frame S9a. Papan DINAIKKAN (FIORELLI 1.6,
      // 1863 1.25) agar masuk frame S9a (garis pandang y~1.87 di z=5) + S9b.
      // P5v4 R2: lencana "FIORELLI" DIPUTAR menghadap UTARA (rot.y π) — pelat
      // single-sided (MeshBasicMaterial FrontSide): menghadap selatan (+z) ia
      // TAK TERLIHAT dari kamera S17/S18 (semuanya di utara tiang); v3/R1
      // pelat ini tidak pernah terbaca. Pelat "1863" + peti PINDAH dari
      // (9.3,4.6) — di luar frame S17a (45,7° off-axis) — ke (7.6,9.0) di
      // samping bejana (di koridor sumbu S17, NDC ~50%W/44%H, di samping
      // stream, tidak menutupinya); pelat menghadap barat-laut (rot.y -2,86)
      // ke kamera S17. Peti ikut (peralatan Fiorelli).
      {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.9, 0.1), M.wood);
        post.position.set(9, 0.95, 5.0); this.pit.add(post); // R3: ikut pelat FIORELLI
        const fiorelli = (this.plateFiorelli = makeTextPlate("plateFiorelli", ["FIORELLI"], 0.8, 0.4)); // R3: field (lifetime)
        fiorelli.position.set(9, 1.6, 5.0); fiorelli.rotation.y = Math.PI; this.pit.add(fiorelli); // R3: geser 1m kanan (R2 "…ELLI" terpotong)
        const y1863 = (this.plate1863 = makeTextPlate("plate1863", ["1863"], 0.9, 0.45)); // R3: field (lifetime)
        y1863.position.set(10.8, 0.95, 12.2); y1863.rotation.y = -2.86; this.pit.add(y1863); // R3c: (9.5,10.5)->(10.8,12.2) keluar koridor stream S17
        // peti peralatan (set dressing A5) di tepi galian tenggara.
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.9), M.wood);
        crate.position.set(10.8, 0.35, 12.2); crate.rotation.y = -2.86; crate.castShadow = true; this.pit.add(crate); // R3c: ikut pelat 1863
      }
      // ---- P5v3 §6.9: papan situs "1.700 TAHUN" / "1748" (S8) ----
      // Di (5.5,5.0), selatan galian — ~4.7° dari sumbu S8a (kamera (9,3.2,11)
      // -> (7,0.8,7)), dalam frame. Menghadap kamera timur-laut (rot y 0.52).
      {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.2, 0.12), M.wood);
        post.position.set(2.95, 0.6, 4.76); this.pit.add(post); // R3c: ikut papan (R3: tiang ke BELAKANG papan)
        const board = (this.plate1748 = makeTextPlate("plate1748", ["1.700 TAHUN", "1748"], 1.6, 0.8, "#d8cba8", "#2a2018")); // R3: 1.6x0.8 (R2 2.2x1.1 terpotong kanan f1480)
        board.position.set(2.5, 1.15, 5.2); board.rotation.y = 0.52; this.pit.add(board); // R3c-fix1: (3.2)->2.5 keluar dari balik kepala penggali S16 K1 f1440 (R3c: tertutup kepala)
      }
      // ---- P18 (L 2026-12-04 19:39): GARIS WAKTU 79 -> 1748 -> 1863 (S8) ----
      // Kronologi WAJIB garis waktu berlabel tahun lengkap, bukan hanya subtitle.
      // Monumen garis waktu di galian (papan museum): alas + papan belakang +
      // 3 pelat tahun (79 / 1748 / 1863) + batang garis + 3 simpul + penanda
      // pijar (bola oranye) yang BERGERAK 79 -> 1748 selama timelapse S8a
      // (f1350-1451, waktu berlalu) lalu menetap di 1748 saat penggalian S8b
      // (animasi di update() §(k)). Papan situs "1.700 TAHUN"/"1748" (§6.9)
      // tetap ada (label situs) — garis waktu ini kronologinya (79 letusan ->
      // 1748 gali -> 1863 cetakan). ORIENTASI UTARA-SELATAN (sepanjang sumbu
      // z, x=6.5): frame S8a 9:16 fov 46 hanya ~±1,5 m di sekitar sumbu
      // pandang — garis waktu timur-barat 3,6 m (versi pertama, di (3.2,4.3))
      // terbukti probe OUT (ndc x 0.99-1.94); utara-selatan menempel sumbu
      // pandang (79 di utara/jauh z=3.5, 1863 di selatan/dekat z=6.5) sehingga
      // ketiga pelat IN. Pelat menghadap tenggara (rot y 0.4) ke kamera S8.
      // Anak this.pit -> tampil hanya saat dig>0.02 (S8+, update(): pit.visible).
      // Peta S2/S5 (P18): TIDAK ada papan peta terpisah — frame S5a sendiri
      // adalah peta 3D-nya (teluk + kota + gunung + kapal BERLAYAR dalam satu
      // frame, NDC-terverifikasi IN; S2 gunung + kota dari darat). Papan peta
      // di teras tidak muat tanpa menutup Pliny/kapal (frame 9:16 fov 50,
      // lebar terlihat ~±1,5 m di sekitar sumbu pandang) — didokumentasikan
      // di audit §P18, bukan diam-diam.
      {
        const tl = (this.timeline = new THREE.Group());
        tl.position.set(6.5, 0, 5.0); // R3: field (lifetime)
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 3.6), M.marbleDark);
        plinth.position.set(0, 0.125, 0); plinth.castShadow = true; tl.add(plinth);
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.7, 3.6), M.marbleDark);
        back.position.set(0, 0.6, 0); back.castShadow = true; tl.add(back);
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 3.4), M.dark);
        bar.position.set(0.08, 0.32, 0); tl.add(bar);
        // P5v4 (shot list S16): pelat DIPERBESAR — 79: 0,7x0,35 -> 0,9x0,45;
        // 1748/1863: 0,9x0,45 -> 1,1x0,55 — v3 "1863" terbaca "63" (terpotong).
        const years: [string, number, number, number][] = [
          ["79", -1.5, 0.9, 0.45],
          ["1748", 0, 1.1, 0.55],
          ["1863", 1.5, 1.1, 0.55],
        ];
        // P5v4 R2: pelat DIGESER KELUAR dari papan belakang — local x 0,07 ->
        // 0,40 + lengan pemasang per pelat. Posisi lama: rot.y 0,4 mengayun
        // tepi barat pelat 0,21 m ke DALAM papan (muka timur x 0,06) → "1863"
        // hanya "63", "79" tampak belakangnya. Kini tepi barat 0,40-0,21 =
        // 0,19 > 0,06 — pelat utuh di luar papan, terbaca penuh (NDC K2:
        // TL79 70%W, TL1748 54%W, TL1863 32%W).
        for (const [label, lz, w, h] of years) {
          const plate = makeTextPlate(`plateTL${label}`, [label], w, h);
          plate.position.set(0.40, 0.62, lz); plate.rotation.y = 0.4; tl.add(plate);
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.05, 0.05), M.dark); // R3: 0.34->0.30 (ujung menembus pelat = noda hitam)
          arm.position.set(0.21, 0.62, lz); tl.add(arm); // R3: x 0.23->0.21 (berhenti 0.04m sebelum muka pelat)
          const node = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), M.dark);
          node.position.set(0.1, 0.32, lz); tl.add(node);
        }
        this.timelineMarker = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10),
          new THREE.MeshBasicMaterial({ color: "#ff7a26" }));
        this.timelineMarker.position.set(0.07, 0.45, -1.5); tl.add(this.timelineMarker); // R3c: y 1.08->0.45 duduk di bar (R3b: melayang 13cm di atas papan)
        this.pit.add(tl);
      }
      // ---- P5v3 §6.6 (H2): stream plester + kolam plester (S9a) ----
      // Stream putih dari bejana Fiorelli (tangan ~y 1.5, z ~10.3) ke rongga
      // (kolam di dasar galian y -2.45): silinder r 0.12, panjang 3.9, TUMBUH
      // ke bawah selama S9a (f1556-1674, animasi di update(): scale.y 0->1,
      // pusat turun agar ujung atas TETAP di y 1.5). Kolam: cakram datar r 1.8
      // di dasar galian, MEMBESAR selama S9a (rongga terisi plester).
      // P5v4 (shot list S17): stream DIPERTEBAL r 0,12 -> 0,20 (pita tebal, bukan
      // garis tipis) + digeser z 9,8 -> 10,3 (lebih dekat ke mulut bejana Fiorelli
      // yang miring di (8,11) — v3 offset ~300px dari bejana).
      {
        // R5 P-D1: stream DUA segmen (meruncing ke bawah, bukan pilar) + material
        // basah mengkilap. pourTop r 0.20->0.14 (2.0 m) + pourBot r 0.14->0.09
        // (2.05 m) — total 4.05 m, puncak y 1.60 (naik 0.15, bertemu mulut jug),
        // dasar y -2.39 (menembus permukaan kolam -2.325, bukan melayang).
        // R5fix2 (butir 1): stream TIPIS + TERANG — dulu r 0,20/0,14 (diameter 0,40 m = ~12%W, pipa abu-abu seragam f1660) + M.plasterWet #e8e2d0 (terbaca logam abu-abu di pit gelap). Kini r 0,07->0,035 (diameter 0,14->0,07 m = ~4%W->2%W, meruncing) + MeshBasicMaterial #f2ead8 (terang tanpa lampu, putih hangat plester).
        const streamMat = new THREE.MeshBasicMaterial({ color: "#f2ead8" });
        const rippleMat = new THREE.MeshBasicMaterial({ color: "#c4b694" }); // R5fix2: riak kontras (dulu M.plasterWet #e8e2d0 = nyaris sama dgn kolam #efece2, tak terlihat)
        // R5fix3 (butir 3, S17): TAPER DIPERKUAT + TUTUP DATAR DIHAPUS + posisi
        // baru (8.04,11.11). Taper: atas 0,11 -> bawah 0,025 (dulu 0,07->0,035
        // = kolom seragam terbaca pipa); atas jauh lebih tebal dari bawah.
        // openEnded=true + bola pourCap (r 0,11) di puncak = ujung membulat
        // (meniskus plester di bibir kendi), bukan cakram datar. Posisi:
        // puncak (8.04,1.50,11.11) = ray-cast bibir kendi (91%W/24%H) dari
        // kamera S17b f1660 (tiga.js, /tmp/proj17b.mjs) setelah Fiorelli
        // pindah ke (8.6,10.65); tilt 0.17->0.22 agar kaki stream (kolam)
        // R5fix3b: tilt 0.22->0.17 (stream lebih tegak — geser layar atas/bawah
        // mengecil) + kolam/riak/splash z 10.26->10.42 (ikut kaki stream baru);
        // tetes z 0.85->0.69*u (ikut kemiringan baru). Puncak TETAP (8.04,1.50,
        // 11.11) di bibir kendi — verifikasi frame f1640/f1660.
        this.pourTop = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.06, 2.0, 16, 1, true), streamMat);
        this.pourTop.rotation.x = 0.17; // R5fix3b: 0.22->0.17 (stream lebih tegak — celah layar atas/bawah mengecil, kaki ke 10.42)
        this.pourBot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.025, 2.05, 16, 1, true), streamMat);
        this.pourBot.rotation.x = 0.17; // R5fix3b: 0.22->0.17
        this.pourCap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), streamMat);
        this.pourCap.scale.set(1, 0.001, 1); this.pourCap.visible = false; this.pit.add(this.pourCap);
        // R5fix2: 4 tetes plester jatuh (r 0,06-0,09) — animasi di update() (jatuh sepanjang stream, loop).
        for (let i = 0; i < 4; i++) {
          const drop = new THREE.Mesh(new THREE.SphereGeometry(0.06 + 0.01 * i, 8, 6), streamMat);
          drop.visible = false; this.pourDrops.push(drop); this.pit.add(drop);
        }
        // R5fix1: x=8 — dulu x TIDAK PERNAH diset (default 0,0,0) sehingga
        // stream me-render di x=0, jauh di luar frame S17 (kamera menatap
        // (8,0.2,9)) — akar stream "tidak muncul" di R5.
        this.pourTop.position.x = 8.04; this.pourBot.position.x = 8.04; // R5fix2: x 8->8,3 (di bawah mulut jug Fiorelli baru (8,0,10,9) — kendi ~8,44) | R5fix3: ->8.04 (puncak di bibir kendi, ray-cast S17b)
        this.pourTop.scale.set(1, 0.001, 1); this.pourBot.scale.set(1, 0.001, 1);
        this.pourTop.visible = false; this.pourBot.visible = false;
        this.pit.add(this.pourTop); this.pit.add(this.pourBot);
        // R5 P-D1: 2 cincin riak deterministik di kolam (tumbuh bersama pourK).
        this.ripple1 = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.015, 24), rippleMat);
        this.ripple1.position.set(8.04, -2.32, 10.42); this.ripple1.scale.set(0.001, 1, 0.001); this.ripple1.visible = false; this.pit.add(this.ripple1);
        this.ripple2 = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.012, 24), rippleMat);
        this.ripple2.position.set(8.04, -2.32, 10.42); this.ripple2.scale.set(0.001, 1, 0.001); this.ripple2.visible = false; this.pit.add(this.ripple2);
    // R3: splashDisc dibuat SEKALI di atas (pit, l.630) — duplikat di sini DIHAPUS (scene tak ada di scope).
    // R3 BOT TELE: dinding strata S16c (digger menyikat dinding barat galian — R2 dinding tak ada di frame).
    // R3b: digWall PINDAH — (4.8,8.0) menutupi badan penggali dari S16c (f1544
    // hanya kepala di atas tembok). Kini di utara penggali, sumbu timur-barat.
    const digWall = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 0.2), M.mud);
    digWall.position.set(5.6, 0.45, 6.6); digWall.castShadow = true; this.pit.add(digWall); // R5fix1: (6.2,6.0) -> (5.6,6.6) — dalam jangkauan digger K3 (6.2,7.3)
    // R3b: lantai pit (dasar rongga padat, bukan void) — bidang gelap y=-2.59.
    const pitFloor = new THREE.Mesh(new THREE.PlaneGeometry(7, 5), M.mud);
    pitFloor.rotation.x = -Math.PI / 2; pitFloor.position.set(8, -2.59, 8); this.pit.add(pitFloor); // R5 P-D1: pourStream diganti pourTop/pourBot (di atas) — baris scale/visible lama dihapus
        this.plasterPool = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.25, 20), new THREE.MeshStandardMaterial({ color: "#cfc8b8", roughness: 0.35 })); // R3d: r 1.8->1.0 + plester BASAH (R3c: tersembunyi di bawah cetakan, tak terbaca)
        this.plasterPool.position.set(8.04, -2.45, 10.42); // R5fix2: (8,9.4)->(8.3,9.75) — kolam ke kaki stream baru (di bawah kendi) this.plasterPool.scale.set(0.001, 1, 0.001);
        this.plasterPool.visible = false; this.pit.add(this.plasterPool);
      }
    }
    R.add(this.pit);
    // ---- bakery oven (shot 1 + shot 4 dilemma bg): brick oven + fresh loaves on the slab and side table ----
    {
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.5, 1.9), M.brick);
      base.position.set(-7, 0.75, 11); base.castShadow = true; this.oven.add(base);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.25, 2.1), M.marbleDark);
      slab.position.set(-7, 1.62, 11); slab.castShadow = true; this.oven.add(slab);
      const chim = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.3, 0.5), M.brick);
      chim.position.set(-7.8, 2.4, 10.6); this.oven.add(chim);
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.15), M.dark);
      mouth.position.set(-7, 0.75, 12.0); this.oven.add(mouth);
      // Fase 1: oven peel — dayung kayu panjang (gagang + bilah + roti di atasnya).
      // S1a: Titus menariknya keluar dari mulut oven (animasi z di update(): bilah
      // dari z=12.0 (di mulut) ke z=13.5 (keluar, dekat Titus di z=14.5); gagang
      // memanjang +z sampai z~15.1 — tangan push Titus mendarat di gagang.
      // S4a: peel bersandar di mulut oven (posisi istirahat, k=0).
      {
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 1.6), M.wood);
        handle.position.set(0, 0.02, 0.8); handle.castShadow = true; this.peel.add(handle);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.9), M.wood);
        blade.position.set(0, 0, -0.15); blade.castShadow = true; this.peel.add(blade);
        const peelLoaf = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), M.loafFresh);
        peelLoaf.scale.set(1, 0.45, 0.8); peelLoaf.position.set(0, 0.16, -0.15); peelLoaf.castShadow = true;
        this.peel.add(peelLoaf);
        this.peel.position.set(-7, 1.0, 12.0);
        this.oven.add(this.peel);
      }
      const loafGeo = new THREE.SphereGeometry(0.32, 14, 10);
      for (const [lx, lz] of [[-7.6, 11], [-7, 10.9], [-6.4, 11.1]] as const) {
        const loaf = new THREE.Mesh(loafGeo, M.loafFresh);
        loaf.scale.set(1, 0.45, 0.8); loaf.position.set(lx, 1.88, lz); loaf.castShadow = true;
        this.oven.add(loaf);
      }
      const table = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 0.7), M.wood);
      table.position.set(-4.8, 0.45, 11.5); table.castShadow = true; this.oven.add(table);
      for (const [lx, lz] of [[-5.1, 11.5], [-4.5, 11.4]] as const) {
        const loaf = new THREE.Mesh(loafGeo, M.loafFresh);
        loaf.scale.set(1, 0.45, 0.8); loaf.position.set(lx, 1.03, lz); loaf.castShadow = true;
        this.oven.add(loaf);
      }
    }
    R.add(this.oven);
    // ---- strata cutaway (shot 7, DIAGRAM = DUNIA): a cross-section face of the
    // buried town — horizontal ash/pumice/mud bands with a buried roof, a wall
    // fragment and a loaf embedded in the layers. No text, no numbers, no board.
    {
      const bands: [THREE.Material, number, number][] = [
        [M.volcanoTop, 0, 1.4], [M.ash, 1.4, 2.8], [M.mud, 2.8, 4.2],
        [M.plaster, 4.2, 5.6], [M.ash, 5.6, 7.0],
      ];
      for (const [mat, y0, y1] of bands) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(16, y1 - y0, 3.5), mat);
        band.position.set(0, (y0 + y1) / 2, -14); band.castShadow = true; band.receiveShadow = true;
        this.strata.add(band);
      }
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.2, 4), M.roof);
      roof.position.set(-4, 3.6, -12.1); roof.rotation.y = Math.PI / 4; roof.castShadow = true;
      this.strata.add(roof);
      const frag = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 0.5), M.plasterRed);
      frag.position.set(4.5, 2.2, -12.1); frag.rotation.y = -0.12; frag.castShadow = true;
      this.strata.add(frag);
      const loaf = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), M.wood);
      loaf.scale.set(1, 0.45, 0.8); loaf.position.set(1.5, 4.9, -12.1); loaf.castShadow = true;
      this.strata.add(loaf);
      // P5v2: garis telusur di dinding strata — TUMBUH mengikuti tangan arkeolog
      // (S7, f1167-1350, update(): scale.x 0.001 -> 1, tumbuh dari tangan ke barat).
      // Muka strata di z=-12.25; garis di z=-12.2 (tepat di depannya), y=1.6 (lapisan abu).
      this.traceLine = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.05), M.plaster);
      this.traceLine.position.set(0.8, 1.6, -12.2); this.traceLine.scale.set(0.001, 1, 1);
      this.strata.add(this.traceLine);
      // P5v3 §6.9: hitungan "1.000+" (S7) — pelat di muka strata (z=-12.2,
      // di depan dinding), di (3,1,-12.2): jumlah jenazah yang ditemukan.
      const count = (this.plate1000 = makeTextPlate("plate1000", ["1.000+"], 1.2, 0.6)); // R3: field (lifetime)
      count.position.set(3, 1.0, -12.2); this.strata.add(count);
      // R3 YT4/YT8: konteks galian S13/S14 (R2: dinding cokelat polos) — timbunan + perkakas.
      const spoil = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.2, 10), M.ash);
      spoil.position.set(-2, 0.6, -14); spoil.castShadow = true; this.strata.add(spoil);
      const pick2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, 0.3), M.wood);
      pick2.position.set(2, 0.3, -13); pick2.rotation.z = 0.4; this.strata.add(pick2);
    }
    R.add(this.strata);
    // ---- bread callback (shot 9): the carbonised loaf, black but whole, on a stone slab ----
    // Fase 1 §4.2: roti gosong BUKAN bola hitam polos — 2 zona terbaca: kerak gelap
    // (#241f1a) + belahan remah terang (#5a4632) di atasnya + 2 garis retak gelap.
    {
      const ped = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.5, 1.3), M.marbleDark);
      ped.position.set(2, 0.25, 12); ped.castShadow = true; ped.receiveShadow = true;
      this.breadSlab.add(ped);
      const loaf = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), M.loafBurnt);
      loaf.scale.set(1, 0.42, 0.72); loaf.position.set(2, 0.72, 12); loaf.castShadow = true;
      this.breadSlab.add(loaf); this.breadLoaf.push({ m: loaf, b: loaf.scale.clone() });
      const split = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 8), M.crumb);
      split.scale.set(1, 0.35, 0.7); split.position.set(2, 0.95, 12); split.castShadow = true;
      this.breadSlab.add(split); this.breadLoaf.push({ m: split, b: split.scale.clone() });
      for (const [cx, cz, ry] of [[1.85, 12.1, 0.4], [2.15, 11.9, -0.3]] as const) {
        const crack = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.03, 0.08), M.dark);
        crack.position.set(cx, 0.98, cz); crack.rotation.y = ry; this.breadSlab.add(crack);
        this.breadLoaf.push({ m: crack, b: crack.scale.clone() }); // P5v2: retak ikut menyusut
      }
      const crumbGeo = new THREE.SphereGeometry(0.09, 8, 6);
      for (const [cx, cz] of [[1.4, 12.4], [2.6, 11.7], [2.3, 12.5]] as const) {
        const c = new THREE.Mesh(crumbGeo, M.loafBurnt);
        c.position.set(cx, 0.55, cz); this.breadSlab.add(c); // remah TETAP di slab (tidak menyusut)
      }
    }
    R.add(this.breadSlab);
    // ---- P5v2 (A5): puing S4 — genteng jatuh + keranjang terbalik + tumpukan abu
    // di sepanjang jalur lari Titus (x≈0, z 12-18). Muncul saat abu mulai turun
    // (ashAt > 0.3, dari S3; update() mengatur visible) — BUKAN di S1 yang damai.
    {
      for (const [tx, tz, ry] of [[-0.5, 13, 0.4], [0.8, 15.5, -0.3], [-1.2, 17, 0.9], [1.5, 13.5, 0.2]] as const) {
        const tile = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.5), M.roof);
        tile.position.set(tx, 0.05, tz); tile.rotation.y = ry; tile.castShadow = true;
        this.debris.add(tile);
      }
      const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.28, 0.5, 10), M.wood);
      basket.rotation.z = Math.PI / 2; basket.position.set(1.2, 0.3, 16.5); basket.castShadow = true;
      this.debris.add(basket);
      for (const [hx, hz, s] of [[-1.5, 14, 1.2], [0.5, 17.5, 1.5], [2, 15, 0.9]] as const) {
        const heap = new THREE.Mesh(new THREE.ConeGeometry(0.7 * s, 0.5 * s, 10), M.ash);
        heap.position.set(hx, 0.2 * s, hz); heap.castShadow = true;
        this.debris.add(heap);
      }
      R.add(this.debris);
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
    // R3: LIFETIME LABEL — tiap pelat hidup HANYA selama beat-nya (bug "3 METER" bocor+menetap, P21 sistemik).
    this.plate3m.visible = id === 6;
    this.plate79.visible = id === 1 || id === 2 || (id === 20 && f < 2000); // R3b: S1 kembali (R3 menyembunyikan — f75 tanpa 79 MASEHI)
    this.plate1000.visible = id === 13;
    this.plate1748.visible = id === 15 || id === 16;
    this.plate1863.visible = id === 16 || id === 17 || id === 18;
    this.platePliny.visible = id >= 9 && id <= 12;
    this.plateGate.visible = id === 1;
    this.plateFiorelli.visible = id === 17 || id === 18;
    this.timeline.visible = id === 15 || id === 16;
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light];
    // ---- camera ----
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    // ---- light rig: camera-relative sun frozen per shot; ash darkens everything ----
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    const dark = ashDarkAt(t);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI * (1 - 0.6 * dark);
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI * (1 - 0.75 * dark);
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // P5v3 §6.8: timelapse S15 — cahaya BERUBAH (waktu berlalu): matahari
    // sedikit meredup + menghangat di tengah timelapse, lalu kembali.
    if (id === 15 && f < 1427) {
      const tk = smooth((f - 1350) / 77);
      const sway = Math.sin(tk * Math.PI); // 0 -> 1 -> 0 selama S8a
      this.sun.intensity *= 1 - 0.15 * sway;
      this.sun.color.lerp(this.tmpC.set("#ffb36b"), 0.25 * sway);
      this.hemi.intensity *= 1 - 0.1 * sway;
    }
    // R5: lift kontras/brightness lokal per shot (multiplier — JANGAN sentuh
    // bridge/lights.ts, bridge/grade.ts, atau preset LIGHTS).
    // S3/S4/S5/S6/S8 storm ×1.25; S7 ×1.20; S11 indoor ×1.2; S12 ×1.35/×1.3;
    // S13/S14 dusk ×1.3.
    const liftS = id === 12 ? 1.35 : (id === 13 || id === 14) ? 1.3 : (id === 11 || id === 7) ? 1.2 : (id === 3 || id === 4 || id === 5 || id === 6 || id === 8) ? 1.25 : 1;
    const liftH = id === 12 ? 1.3 : (id === 13 || id === 14) ? 1.3 : (id === 11 || id === 7) ? 1.2 : (id === 3 || id === 4 || id === 5 || id === 6 || id === 8) ? 1.25 : 1;
    this.sun.intensity *= liftS;
    this.hemi.intensity *= liftH;
    if (id === 11) { TONE.uShadeCol.value.set(0.36, 0.31, 0.26); TONE.uShadeLift.value.set(0.10, 0.08, 0.06); }
    if (id === 12) { TONE.uShadeCol.value.set(0.36, 0.35, 0.36); TONE.uShadeLift.value.set(0.10, 0.10, 0.11); }
    // ---- sky, fog, sun disc + halo, clouds (shot 8: clouds race — centuries passing) ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => {
      untone(h, su["c" + i].value);
      if (dark > 0) su["c" + i].value.lerp(this.tmpC.set("#3a3632"), dark * 0.8);
    });
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color);
    if (dark > 0) this.fog.color.lerp(this.tmpC.set("#4a4440"), dark * 0.7);
    this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    // R5: fog lebih jauh + saturasi naik di scene gelap/datar (S12/S13/S14).
    if (id === 12) { this.fog.far *= 1.5; TONE.uSat.value *= 1.1; }
    if (id === 13 || id === 14) { this.fog.far *= 1.4; TONE.uSat.value *= 1.1; }
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    const cloudT = t * 1.5 + (id === 15 ? (t - 45.0) * 14 : 0);
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      m.position.set(Math.cos(a) * d + cloudT * 8 - 160, 120 + (i % 4) * 38 + 3 * Math.sin(t * 0.5 + i), Math.sin(a) * d); // R4: awan berdenyut ±3 m
    }
    // ---- volcano: smoke column + crater glow follow the eruption ----
    const er = eruptionAt(t);
    this.volcano.visible = true;
    (this.craterGlow.material as THREE.MeshBasicMaterial).opacity = er <= 0.02 ? 0 : Math.max(0.75, 0.85 * er * (0.85 + 0.30 * Math.sin(t * 3))); // R3c: oranye PADAT saat erupsi (R3: pink/lavender saat er 0.55-0.75) // R4: flicker 0.15->0.30 (denyut kawah)
    this.smoke.forEach((m, i) => {
      const g = er * (0.55 + 0.45 * Math.sin(t * 0.7 + i * 1.3));
      // R4: denyut asap ±8% (scale) di atas napas — siluet berubah ≤8%, gate aman.
      m.scale.setScalar(Math.max(0.001, (18 + i * 7) * (0.4 + 0.6 * er) * (1 + 0.08 * Math.sin(t * 2 + i))));
      (m.material as THREE.MeshBasicMaterial).opacity = 0.15 + 0.55 * Math.max(0, g);
      m.visible = er > 0.02;
    });
    // R4: kolom asap S7 berdenyut (sebelumnya statis total) — scale ±5% + opacity ±0.05 (basis 0.55).
    this.smokeCols.forEach((m, i) => {
      m.visible = id === 7;
      if (m.visible) {
        m.scale.setScalar(1 + 0.05 * Math.sin(t * 2 + i));
        (m.material as THREE.MeshBasicMaterial).opacity = 0.55 + 0.05 * Math.sin(t * 2 + i);
      }
    }); // R3c: kolom asap HANYA di S7 (R3b: 2 silinder abu melayang f930/f75)
    // ---- surge: grey wall racing from the volcano toward the town (shot 4) ----
    const sg = surgeAt(t);
    this.surge.visible = sg > 0.01;
    if (this.surge.visible) {
      this.surgePuffs.forEach((m, i) => {
        m.position.set(-30 + i * 14 + sg * 30, 8 + i * 4, -160 + sg * 175 + i * 6);
        (m.material as THREE.MeshBasicMaterial).opacity = 0.9 * sg;
        // R4: denyut surge ±10% — KALIKAN skala dasar (26+i*8, 12+i*3, 20), JANGAN setScalar (akan mengecilkan 26×).
        const sp = 1 + 0.10 * Math.sin(t * 4 + i);
        m.scale.set((26 + i * 8) * sp, (12 + i * 3) * sp, 20 * sp);
      });
    }
    // ---- falling pumice + ash (shots 2-4) ----
    const af = ashFallAt(t);
    const afMat = this.ashFall.material as THREE.PointsMaterial;
    afMat.opacity = 0.9 * af;
    this.ashFall.visible = af > 0.02;
    if (this.ashFall.visible) {
      const pos = this.ashFall.geometry.attributes.position as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      for (let i = 0; i < pos.count; i++) {
        const bx = this.ashFallBase[i * 3], by = this.ashFallBase[i * 3 + 1], bz = this.ashFallBase[i * 3 + 2];
        arr[i * 3] = bx + 0.5 * Math.sin(t * 2 + i); // R4: hujan bergoyang ±0,5 m (denyut horizontal)
        arr[i * 3 + 1] = 60 - ((t * 9 + by) % 60);
        arr[i * 3 + 2] = bz;
      }
      pos.needsUpdate = true;
    }
    // R4: debu galian — naik pelan (siklus 12 dtk) + bergoyang ±0,3 m.
    this.digDust.visible = id === 13 || id === 14 || id === 16;
    if (this.digDust.visible) {
      const dp = this.digDust.geometry.attributes.position as THREE.BufferAttribute;
      const darr = dp.array as Float32Array;
      for (let i = 0; i < dp.count; i++) {
        const bx = this.digDustBase[i * 3], by = this.digDustBase[i * 3 + 1], bz = this.digDustBase[i * 3 + 2];
        darr[i * 3] = bx + 0.3 * Math.sin(t * 0.8 + i * 1.7);
        darr[i * 3 + 1] = 0.2 + ((t * 0.25 + by) % 3);
        darr[i * 3 + 2] = bz;
      }
      dp.needsUpdate = true;
    }
    // ---- ash cover: streets grey over, then the town is buried, then dug out ----
    const ash = ashAt(t), buried = buriedAt(t), dig = digAt(t);
    (this.ashOverlay.material as THREE.MeshBasicMaterial).opacity = 0.85 * ash * (1 - dig);
    this.ashOverlay.visible = ash > 0.02 && dig < 0.5;
    this.ashPatches.forEach((p) => {
      (p.material as THREE.MeshBasicMaterial).opacity = 0.7 * ash;
      p.visible = ash > 0.02;
    });
    // mounds grow with `buried` (base sizes stored inline, same order as construction)
    const moundBase = [9, 8, 7, 9, 12, 10];
    this.mounds.forEach((m, i) => {
      const base = moundBase[i];
      m.visible = buried > 0.02;
      m.scale.set(base, Math.max(0.001, base * 0.28 * buried), base * 0.8);
    });
    // buried town hides under the mounds; the dig pit opens in shot 9
    this.town.visible = buried < 0.5;
    this.pit.visible = dig > 0.02;
    this.terrace.visible = id >= 9 && id <= 12; // Misenum: S9 point/wave + S10 wave + S11/S12 write
    this.ship.visible = id >= 9 && id <= 12;
    if (this.ship.visible) {
      // R4: bob ±0,12->±0,25 m + roll 0,02 rad + z ±0,3 m (laju dasar 0,55 m/dtk TIDAK diubah — gate f1100).
      this.ship.position.y = -0.2 + 0.25 * Math.sin(t * 1.1);
      // Fase 1: kapal paman berlayar ke UTARA (-z, menuju Pompeii/bahaya), bukan ke
      // timur (+x, v2). Arah ini yang benar (menyelamatkan orang) + kapal jadi
      // target lambaian Pliny di S6c (di utara teras, searah pandang kamera S6c).
      // P5v3 §6.3: z awal 86 (bukan 80 — di atas laut yang terlihat).
      this.ship.position.z = 74 - (t - 26.865) * 0.55 + 0.3 * Math.sin(t * 0.9); // R3: basis z 74 (S10 z~72.3)
      this.ship.rotation.z = 0.02 * Math.sin(t * 1.1);
    }
    // R4: laut berdenyut ±0,05 m (basis y -0,6) — terlihat dari teras (S9-S12).
    this.sea.position.y = -0.6 + 0.05 * Math.sin(t * 1.1);
    // shot-gated props: oven (S1 + S2 hook + S7/S8 dilemma bg — oven = "pilihan" kiri),
    // strata cutaway (S13/S14), bread slab (S17/S18 pit)
    this.oven.visible = id === 1 || id === 2 || id === 7 || id === 8;
    // Fase 1: peel ditarik keluar selama S1 (t 0-2.54, f 0-76 v4) — bilah z 12.0 -> 13.5;
    // di luar S1 peel istirahat di mulut oven (z=12.0). Gagang ikut (group).
    if (id === 1 && t < 2.54) {
      const k = Math.max(0, Math.min(1, t / 2.54));
      this.peel.position.set(-7, 1.0, 12.0 + 1.5 * k);
    } else {
      this.peel.position.set(-7, 1.0, 12.0);
    }
    this.strata.visible = id === 13 || id === 14;
    this.breadSlab.visible = id === 17 || id === 18;
    // ---- P5v2 (A1 "ATAU" — prop berubah keadaan, update per-frame) ----
    // (a) garis tinta TUMBUH saat Pliny menulis (S11, f1000-1100), kiri->kanan.
    const ik = id === 11 || id === 12 ? smooth((f - 1000) / 100) : 0;
    this.inkLine.scale.x = Math.max(0.001, ik);
    this.inkLine.position.x = -0.35 + 0.25 * ik;
    this.inkLine.visible = (id === 11 || id === 12) && ik > 0.001;
    // (a2) quill 3D mengikuti ujung garis tinta + sapuan selama menulis (S11,
    // f1000-1100). Ujung tinta (dunia): x -1.54 -> -1.05 saat ik 0->1; sapuan
    // menggeser ±0.06 m. Terlihat hanya saat menulis (S11a akhir + S11b insert).
    this.quill3d.visible = (id === 11 || id === 12) && f >= 1000 && f < 1100;
    this.quill3d.position.x = -1.54 + 0.69 * ik + 0.06 * Math.sin((f - 1000) * 0.35);
    this.quill3d.position.y = 2.06 + 0.02 * Math.sin((f - 1000) * 0.35); // R4: quill berdenyut ±0,02 m (basis y 2,06)
    this.quill3d.position.z = 97.0 + 0.07 * ik;
    // (b) debu cetakan MEMUDAR saat disikat (S16 K3, f1480-1556): opacity 0.75 -> 0.
    const dk = id === 16 ? smooth((f - 1480) / 76) : 0;
    (this.castDust.material as THREE.MeshBasicMaterial).opacity = 0.75 * (1 - dk) * (1 + 0.10 * Math.sin(t * 5)); // R4: debu berkelip ±10% selama memudar
    this.castDust.visible = id === 16 && dk < 1;
    // (c) garis telusur TUMBUH mengikuti tangan (S13/S14, f1167-1350).
    const tk = id === 13 || id === 14 ? smooth((f - 1167) / 183) : 0;
    this.traceLine.scale.x = Math.max(0.001, tk);
    this.traceLine.position.x = 0.5 - 0.8 * tk; // R3c: anchor 0.8->0.5 (tepi timur x=0.5, bersih dari kepala)
    this.traceLine.visible = id === 13 && tk > 0.001; // R5fix1: hanya S13 — dulu S13+S14, balok putih menembus di belakang kepala arkeolog f1270/f1318/f1330
    // (d) puing S4 muncul saat abu turun (ashAt > 0.3, dari S3), bukan di S1 damai.
    this.debris.visible = ash > 0.3;
    // (e) P5v3: roti 3D di lempengan TIDAK LAGI menyusut di S9b — bread callback
    // v2 DIGANTI tuang plester + reveal (narasi Baris 9). Slab tetap ada di S9
    // (out of frame dari kamera S9, harmless) tapi rotinya utuh.
    // ---- P5v3 (animasi aset baru) ----
    // (f) atap runtuh (S3b): 3 balok jatuh berurutan sinkron roof_thud f495/555/600.
    const fallF = [495, 555, 600];
    this.roofBeams.forEach((b, k) => {
      const bk = smooth((f - fallF[k]) / 20);
      b.position.y = 3.2 - 2.7 * bk;
      b.position.x = 0.1 + k * 0.9 + (k - 1) * 0.4 * bk; // P5v3 rev: kanopi (1,10), bukan stan (4,12)
      b.rotation.z = 0.35 * bk + (k - 1) * 0.12 * bk;
      b.rotation.x = 0.2 * bk;
    });
    // panel atap: miring + jatuh bersama balok ke-3 (f600).
    const pk2 = smooth((f - 600) / 25);
    this.roofPanel.position.y = 3.5 - 3.35 * pk2; // R3c: jatuh DATAR (R3b: miring 28.6° = dinding bata, anak 90% tertutup)
    this.roofPanel.rotation.x = 0.12 * pk2;
    this.roofPanel.rotation.z = 0.2 * pk2;
    // debu di tiap jatuhan: muncul saat balok jatuh, membesar + memudar ~50 frame.
    this.roofDust.forEach((d, k) => {
      const dk = f - fallF[k];
      const dm = d.material as THREE.MeshBasicMaterial;
      if (dk <= 0) { dm.opacity = 0; d.scale.setScalar(0.001); }
      else {
        d.scale.setScalar(1 + 0.8 * Math.min(1, dk / 20)); // R3: debu maks 1.8x (R2 2.5x menelan Titus = hantu)
        dm.opacity = 0.4 * Math.max(0, 1 - dk / 50); // R3: debu lebih tipis agar Titus terbaca
      }
    });
    // (g) tumpukan abu 3 m (S3, P15): TUMBUH mengikuti ashAt; tampil saat abu turun.
    this.ashPileGroup.visible = ash > 0.02 && buried < 0.5;
    if (this.ashPileGroup.visible) {
      const ak = Math.max(0.001, ash);
      this.ashPile.scale.set(1, ak, 1);
      this.ashPile.position.y = 1.5 * ak; // alas tetap di tanah saat tumbuh
    }
    // (h) stream plester + kolam (S17, f1556-1674, H2): stream TUMBUH ke bawah
    // dari bejana (ujung atas TETAP y 1.60); kolam MEMBESAR (rongga terisi plester).
    // Kolam tetap terlihat di S18 (reveal) — pourK = 1 di sana.
    // R5 P-D1: DUA segmen + denyut ±3% (dulu ±8% "bernapas") + riak di kolam.
    const pourK = id === 17 ? smooth((f - 1556) / 118) : id === 18 ? 1 : 0;
    const pourVisible = id === 17 && f >= 1556 && f < 1693; // R3: perpanjang s.d. f1693 (R2 mati f1680)
    this.pourTop.visible = pourVisible; this.pourBot.visible = pourVisible; this.pourCap.visible = pourVisible;
    if (pourVisible) {
      const sk = Math.max(0.001, pourK);
      const spu = 1 + 0.03 * Math.sin(t * 6);
      const cosT = Math.cos(0.17), sinT = Math.sin(0.17);
      // R5fix2: puncak di (8.3, 1.50, 10.4) — di bawah mulut jug Fiorelli baru; segmen atas (tengah 1.0 m di bawah puncak), segmen bawah (tengah 3.025 m di bawah puncak); dasar -2.39 (menembus permukaan kolam -2.325).
      // R5fix3: puncak (8.04, 1.50, 11.11) — di bibir kendi (ray-cast S17b); tilt 0.22 -> kaki stream (dasar) di (8.04,-2.45,10.23), kolam di (8.04,10.26) DI DALAM galian. pourCap (bola r 0,11) menutup puncak: ujung membulat, bukan cakram datar.
      // R5fix3b: tilt 0.22->0.17, kaki stream -> (8.04,-2.45,10.42), kolam/riak/splash -> 10.42, tetes z 0.69*u.
      this.pourTop.scale.set(spu, sk, spu);
      this.pourTop.position.x = 8.04;
      this.pourTop.position.y = 1.50 - 1.0 * sk * cosT;
      this.pourTop.position.z = 11.11 - 1.0 * sk * sinT;
      this.pourBot.scale.set(spu, sk, spu);
      this.pourBot.position.x = 8.04;
      this.pourBot.position.y = 1.50 - 3.025 * sk * cosT;
      this.pourBot.position.z = 11.11 - 3.025 * sk * sinT;
      this.pourCap.scale.set(spu, sk, spu);
      this.pourCap.position.set(8.04, 1.50, 11.11);
      // R5fix2: 4 tetes jatuh sepanjang stream (dari puncak ke kolam, loop 0,6 dtk/tetes, fase beda 0,25).
      // R5fix3: tetesan TERPISAH dari kolom — dulu tepat di sumbu stream (x=8.3, z ikut kemiringan) sehingga menyatu jadi tonjolan di badan kolom (terbaca sambungan pipa, f1660). Kini tiap tetes digeser lateral ~0,2-0,3 m sepanjang sumbu kanan-layar kamera S17b (-0,75,0,+0,66): bola jatuh DI LUAR garis kolom, bukan tonjolan di badan kolom. z jatuh 0,85*u (tilt 0.22).
      const DROP_OFF: [number, number][] = [[-0.17, 0.15], [0.20, -0.17], [-0.24, 0.21], [0.14, -0.12]];
      this.pourDrops.forEach((d, i) => {
        const u = (t * 0.6 + i * 0.25) % 1;
        d.position.set(8.04 + DROP_OFF[i][0], 1.50 - 3.89 * u, 11.11 - 0.69 * u + DROP_OFF[i][1]);
        d.visible = true;
      });
      this.splashDisc.visible = true;
      const sp2 = Math.max(0.001, pourK) * (1 + 0.03 * Math.sin(t * 6));
      this.splashDisc.scale.set(sp2, 1, sp2);
      // Riak deterministik (fase beda 1.5 rad).
      this.ripple1.visible = true; this.ripple2.visible = true;
      const r1 = Math.max(0.001, pourK) * (1 + 0.05 * Math.sin(t * 6));
      const r2 = Math.max(0.001, pourK) * (1 + 0.05 * Math.sin(t * 6 + 1.5));
      this.ripple1.scale.set(r1, 1, r1); this.ripple2.scale.set(r2, 1, r2);
    } else {
      this.splashDisc.visible = false;
      this.ripple1.visible = false; this.ripple2.visible = false;
      this.pourDrops.forEach((d) => { d.visible = false; });
    }
    this.plasterPool.visible = (id === 17 || id === 18) && pourK > 0.001;
    // R4: kolam berdenyut — ±8% selama tuang (S17), ±3% setelah penuh (S18).
    if (this.plasterPool.visible) { const pp = Math.max(0.001, pourK) * (id === 17 ? 1 + 0.08 * Math.sin(t * 6) : 1 + 0.03 * Math.sin(t * 2)); this.plasterPool.scale.set(pp, 1, pp); }
    // R5fix2 (butir 9): gerobak bergerak (3.0,-10.0)->(1.5,-10.0), f1230-1270 (jendela S13b); hanya S13.
    if (this.cart13) {
      this.cart13.visible = id === 13;
      if (id === 13) {
        const ck = Math.min(1, Math.max(0, (f - 1230) / 40));
        this.cart13.position.x = 3.0 - 1.5 * ck;
        this.cart13.position.z = -10.0;
      }
    }
    // R5 crosser S14: 2 kepul debu foreground melayang (+x 0.1 m/dtk), f1280-1330.
    const dustOn = id === 14 && f >= 1280 && f < 1330;
    this.dustPuff1.visible = dustOn; this.dustPuff2.visible = dustOn;
    if (dustOn) {
      const dx = 0.1 * ((f - 1280) / 30);
      this.dustPuff1.position.x = 2.5 + dx;
      this.dustPuff2.position.x = 3.5 + dx;
    }
    // (i) cetakan NAIK keluar dari rongga (S18, f1693-1792): castFigure naik 2.5 m.
    const liftK = id === 18 ? smooth((f - 1693) / 50) : (id > 18 ? 1 : 0); // R3: naik penuh di f1760 (R2: f1792 baru y=0) | R5fix1: /67 -> /50 (cetakan penuh lebih cepat, f1743 — tidak menutupi kaki Fiorelli f1770)
    // R4: setelah penuh (f1760+), cetakan berdenyut ±0,05 m (fade-in 15f agar tidak pop di f1760).
    const liftBob = id === 18 ? 0.05 * smooth((f - 1760) / 15) * Math.sin(t * 2) : 0;
    this.castFigure.position.y = 3.5 * liftK + liftBob; // R3: naik 3.5m (y=+1.0 di atas tanah saat penuh — R2 2.5m = tepat kedalaman pit, tak pernah muncul)
    // (j) tumbuhan timelapse (S15, f1350-1427): semak di bukit TUMBUH 0 -> 1.4.
    const plantK = id === 15 ? smooth((f - 1350) / 77) : (id > 15 ? 1 : 0);
    this.timelapsePlants.forEach((p, i) => {
      p.visible = buried > 0.02 && plantK > 0.001;
      // R4: setelah tumbuh (S16), tumbuhan bergoyang ±5% (di S15 tumbuh bersih tanpa goyang).
      const psway = id > 15 ? 1 + 0.05 * Math.sin(t * 1.5 + i) : 1;
      if (p.visible) p.scale.setScalar(2.0 * Math.max(0.001, plantK) * psway); // R3: tumbuhan tumbuh 2.0x (R2 1.4x = timelapse tak terbaca)
    });
    // (k) P18: penanda garis waktu (S15/S16) — BERGERAK 79 -> 1748 selama
    // timelapse S15 (f1350-1427, waktu berlalu; bergerak sepanjang sumbu z,
    // utara -> selatan), menetap di 1748 saat penggalian S16. Hanya tampil di
    // S15/S16 (di S17+ garis waktu tetap ada sebagai set dressing galian, tapi
    // penandanya disembunyikan — fokus S17 adalah 1863/Fiorelli).
    if (this.timelineMarker) {
      const mk = id === 15 ? smooth((f - 1350) / 77) : 1;
      this.timelineMarker.position.z = -1.5 + 1.5 * mk;
      // R4: setelah menetap (S16), penanda berdenyut ±0,05 m (basis y 0,45).
      this.timelineMarker.position.y = 0.45 + (id === 16 ? 0.05 * Math.sin(t * 3) : 0);
      this.timelineMarker.visible = id === 15 || id === 16;
    }
    // ---- cast ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = pompeiiStage(id, t, { pos: cam.position, right });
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
      // P5v4 R4 — squash & stretch: sx/sy dari Place (default 1 = tidak berubah).
      a.mesh.scale.set((p.mirror ? -sc2 : sc2) * (p.sx ?? 1), sc2 * (p.sy ?? 1), sc2);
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
