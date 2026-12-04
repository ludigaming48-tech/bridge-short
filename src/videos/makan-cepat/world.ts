// The dining room as one three.js scene: plank floor, brick back wall, stone
// side walls, beamed ceiling, the dining table (eater's plate + plate pile +
// stomach gauge), wall clock (animated hands), kitchen counter + shelf, hanging
// lantern, corner plant, side bench. update(id, f, camera) poses everything
// for shot `id` at frame f (pure function of id + f).
// Diagrams are OBJECTS in the world (R5), never boards: the stomach gauge is
// a glass tube on the table whose red fill rises with the story; the padlock +
// key sit on the table; the green check stands on the table in S6.
// No transparent materials (predictable render): the gauge reads via its fill
// column + pale back panel + top marker ring, not a glass tube.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Batch, boxGeo, V, lam, phong, Kit, kitClone } from "../bridge/build";
import { ctex, rep, planksHD, beamHD, stoneHD, brickHD, cloudHD } from "../bridge/paint";
import { LIGHTS, LOOK, LightPreset } from "../bridge/lights";
import { TONE, CHAR, untone } from "../bridge/shade";
import { NOINK, noInkFallback } from "../bridge/ink";
import { Pool, Actor, Fx, makanCepatStage } from "./cast";
import { FPS, SHOTS, camAt, smooth, ShotDef, FOREGROUND } from "./story";

const KENNEY = ["lantern", "plant_bushDetailed", "plant_bush", "stall-bench"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    kitP = Promise.all(KENNEY.map((n) => loader.loadAsync(staticFile(`bridge/kenney/${n}.glb`)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const)))
      .then((list) => Object.fromEntries(list.filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit);
  }
  return kitP;
};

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

type Mats = Record<string, THREE.Material>;

/** stomach-gauge fill level (0..1) by shot/time: low while the plate empties
 *  (S1-S2), rises to FULL across S3 ("perutmu sebenarnya sudah penuh"),
 *  stays full in S4, eases down in S5-S6. */
const gaugeAt = (id: number, t: number) => {
  if (id <= 1) return 0.15;
  if (id === 2) return 0.25;
  if (id === 3) return 0.25 + 0.75 * smooth((t - 9.87) / 4.25);
  if (id === 4) return 1.0;
  if (id === 5) return 1.0 - 0.2 * smooth((t - 18.61) / 4.34);
  return 0.8 - 0.2 * smooth((t - 22.95) / 8.05);
};
/** plates left in the pile by shot: the eater works through the mountain */
const pileCount = (id: number) => (id === 1 ? 6 : id === 2 ? 5 : id === 3 ? 4 : 3);
/** food left on the eater's plate (0..1): half-eaten in S2, refilled in S3,
 *  nearly gone from S4 on (he ate three plates' worth) */
const plateFood = (id: number) => (id === 1 ? 1.0 : id === 2 ? 0.45 : id === 3 ? 1.0 : id === 4 ? 0.15 : 0.1);

export class MakanCepatWorld {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private fgs: { o: THREE.Object3D; a: number; b: number }[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();
  // animated set pieces
  private pile: THREE.Mesh[] = [];
  private pileFood: THREE.Mesh;
  private plateMound: THREE.Mesh;
  private gaugeFill: THREE.Mesh;
  private clockMin: THREE.Group; private clockHour: THREE.Group;
  private padlock = new THREE.Group();
  private check = new THREE.Group();

  constructor(kit: Kit) {
    const R = this.root, M: Mats = {};
    // ---- sky + light (same rig as Pisa; the ceiling hides the sky indoors) ----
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
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- materials (rep() clones the texture so the repeat is ours alone) ----
    M.floor = lam("floorMC", () => ({ map: rep(planksHD(), 5, 4) }));
    M.wallBack = lam("wallBackMC", () => ({ map: rep(brickHD(), 5, 1.6) }));
    M.wallSide = lam("wallSideMC", () => ({ map: rep(stoneHD("wallHD"), 4, 1.6) }));
    M.ceiling = lam("ceilingMC", () => ({ map: rep(beamHD(), 3.33, 8) }));
    M.tableTop = lam("tableTopMC", () => ({ map: rep(planksHD(), 1.1, 0.55) }));
    M.wood = lam("woodMC", () => ({ map: beamHD() }));
    M.counter = lam("counterMC", () => ({ map: stoneHD("wallHD") }));
    M.plate = lam("plateMC", () => ({ color: "#f1efe6" }));
    M.food = lam("foodMC", () => ({ color: "#e8a33d" }));
    M.gaugeBack = lam("gaugeBackMC", () => ({ color: "#bcd8e8" }));
    M.gaugeFill = lam("gaugeFillMC", () => ({ color: "#d94f2b" }));
    M.gaugeRing = lam("gaugeRingMC", () => ({ color: "#a02828" }));
    M.clockFace = lam("clockFaceMC", () => ({ color: "#f7f1e1" }));
    M.clockHand = lam("clockHandMC", () => ({ color: "#221f2e" }));
    M.brass = phong("brassMC", () => ({ color: "#c9a24e", specular: "#ffe9b0", shininess: 120 }));
    M.steel = phong("steelMC", () => ({ color: "#8d949c", specular: "#d9dce3", shininess: 45 }));
    M.iron = phong("ironMC", () => ({ color: "#3d414c", specular: "#8a8a8a", shininess: 60 }));
    M.checkGreen = lam("checkGreenMC", () => ({ color: "#2f8a4f" }));
    M.windowGlow = new THREE.MeshBasicMaterial({ color: "#dcecff" });
    M.pot = phong("potMC", () => ({ color: "#7d8088", specular: "#b0b0b0", shininess: 45 }));
    M.jarA = lam("jarAMC", () => ({ color: "#c96a3b" }));
    M.jarB = lam("jarBMC", () => ({ color: "#5d7a3a" }));

    // ---- room shell (static batch): floor, 3 walls, ceiling ----
    const b = new Batch();
    const floorG = new THREE.PlaneGeometry(10, 8); floorG.rotateX(-Math.PI / 2);
    b.add(floorG, M.floor, new THREE.Matrix4().makeTranslation(0, 0, 0));
    b.add(boxGeo(V(-5, 0, -4.15), V(5, 3.2, -4.0), 2), M.wallBack);
    b.add(boxGeo(V(-5.15, 0, -4), V(-5.0, 3.2, 4), 2), M.wallSide);
    b.add(boxGeo(V(5.0, 0, -4), V(5.15, 3.2, 4), 2), M.wallSide);
    const ceilG = new THREE.PlaneGeometry(10, 8); ceilG.rotateX(Math.PI / 2);
    b.add(ceilG, M.ceiling, new THREE.Matrix4().makeTranslation(0, 3.2, 0));
    // ---- window (false window: bright plane + frame on the left wall) ----
    b.add(boxGeo(V(-5.02, 1.15, -0.85), V(-4.96, 1.25, 0.85), 0), M.wood);
    b.add(boxGeo(V(-5.02, 2.35, -0.85), V(-4.96, 2.45, 0.85), 0), M.wood);
    b.add(boxGeo(V(-5.02, 1.15, -0.9), V(-4.96, 2.45, -0.8), 0), M.wood);
    b.add(boxGeo(V(-5.02, 1.15, 0.8), V(-4.96, 2.45, 0.9), 0), M.wood);
    b.add(boxGeo(V(-5.02, 1.75, -0.06), V(-4.96, 1.85, 0.06), 0), M.wood);
    b.add(boxGeo(V(-5.02, 1.15, -0.05), V(-4.96, 2.45, 0.05), 0), M.wood);
    const winG = new THREE.PlaneGeometry(1.6, 1.2); winG.rotateY(Math.PI / 2);
    b.add(winG, M.windowGlow, new THREE.Matrix4().makeTranslation(-4.98, 1.8, 0));
    // ---- table + chairs ----
    b.add(boxGeo(V(-1.1, 0.72, -0.55), V(1.1, 0.78, 0.55), 2), M.tableTop);
    for (const [lx, lz] of [[-1.0, -0.45], [1.0, -0.45], [-1.0, 0.45], [1.0, 0.45]] as const)
      b.add(boxGeo(V(lx - 0.04, 0, lz - 0.04), V(lx + 0.04, 0.72, lz + 0.04), 0), M.wood);
    const chair = (x: number, z: number, yaw: number) => {
      const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
      b.add(boxGeo(V(-0.225, 0.45, -0.225), V(0.225, 0.5, 0.225), 0), M.wood, m);
      b.add(boxGeo(V(-0.225, 0.5, -0.25), V(0.225, 1.05, -0.2), 0), M.wood, m);
      for (const [lx, lz] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]] as const)
        b.add(boxGeo(V(lx - 0.025, 0, lz - 0.025), V(lx + 0.025, 0.45, lz + 0.025), 0), M.wood, m);
    };
    chair(0.3, -1.45, 0); // eater's chair (behind him, facing +z)
    chair(-1.5, 0.3, Math.PI / 2); // spare chair at the table's left end
    // ---- kitchen counter + shelf (back wall) ----
    b.add(boxGeo(V(-4.0, 0, -3.9), V(-1.0, 0.9, -3.3), 2), M.counter);
    b.add(boxGeo(V(-4.05, 0.9, -3.95), V(-0.95, 0.95, -3.25), 2), M.tableTop);
    b.add(boxGeo(V(1.8, 2.0, -3.95), V(3.4, 2.04, -3.65), 0), M.wood);
    b.add(boxGeo(V(1.8, 2.5, -3.95), V(3.4, 2.54, -3.65), 0), M.wood);
    b.build(R);
    // pots + jars on the counter / shelves (own meshes, static)
    const pot1 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.25, 16), M.pot);
    pot1.position.set(-3.4, 1.075, -3.6); pot1.castShadow = true; R.add(pot1);
    const pot2 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.2, 16), M.pot);
    pot2.position.set(-2.9, 1.05, -3.6); pot2.castShadow = true; R.add(pot2);
    for (let k = 0; k < 3; k++) {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.025, 20), M.plate);
      plate.position.set(-1.4, 0.965 + k * 0.028, -3.6); plate.castShadow = true; R.add(plate);
    }
    for (let k = 0; k < 3; k++) {
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.22, 12), k % 2 ? M.jarA : M.jarB);
      jar.position.set(2.0 + k * 0.55, 2.15, -3.8); jar.castShadow = true; R.add(jar);
    }
    // ---- hanging lantern over the table (cord + Kenney lantern) ----
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 6), M.wood);
    cord.position.set(0, 2.95, 0); R.add(cord);
    const hang = kitClone(kit, "lantern", 0.5);
    if (hang) { hang.position.set(0, 2.4, 0); R.add(hang); }
    // ---- corner plant + side bench (Kenney) ----
    const plant = kitClone(kit, "plant_bushDetailed", 1.1);
    if (plant) { plant.position.set(4.2, 0, -3.4); R.add(plant); }
    const bench = kitClone(kit, "stall-bench", 1.0);
    if (bench) { bench.position.set(-3.8, 0, 2.8); bench.rotation.y = 0.5; R.add(bench); }

    // ---- eater's plate + food mound (animated) ----
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.03, 24), M.plate);
    plate.position.set(0.3, 0.775, -0.35); plate.castShadow = true; plate.receiveShadow = true; R.add(plate);
    this.plateMound = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 12), M.food);
    this.plateMound.scale.set(1, 0.45, 1);
    this.plateMound.position.set(0.3, 0.8, -0.35); this.plateMound.castShadow = true; R.add(this.plateMound);
    // ---- plate pile (animated count) ----
    for (let k = 0; k < 6; k++) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.025, 20), M.plate);
      p.position.set(-0.6, 0.7925 + k * 0.028, -0.2); p.castShadow = true; R.add(p);
      this.pile.push(p);
    }
    this.pileFood = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 10), M.food);
    this.pileFood.scale.set(1, 0.4, 1);
    this.pileFood.position.set(-0.6, 0.95, -0.2); this.pileFood.castShadow = true; R.add(this.pileFood);
    // ---- stomach gauge (animated fill): back panel + fill column + top ring ----
    const gBack = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.52, 0.04), M.gaugeBack);
    gBack.position.set(-0.7, 1.02, 0.06); gBack.castShadow = true; R.add(gBack);
    this.gaugeFill = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 16), M.gaugeFill);
    this.gaugeFill.position.set(-0.7, 0.78, 0.1); R.add(this.gaugeFill);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.008, 8, 24), M.gaugeRing);
    ring.position.set(-0.7, 1.26, 0.1); R.add(ring);
    // ---- wall clock (animated hands) ----
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.04, 28), M.clockFace);
    face.rotation.x = Math.PI / 2; face.position.set(-1.5, 2.2, -3.95); face.castShadow = true; R.add(face);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.02, 8, 32), M.clockHand);
    rim.position.set(-1.5, 2.2, -3.93); R.add(rim);
    this.clockMin = new THREE.Group(); this.clockMin.position.set(-1.5, 2.2, -3.92);
    const minH = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.26, 0.012), M.clockHand);
    minH.position.y = 0.11; this.clockMin.add(minH); R.add(this.clockMin);
    this.clockHour = new THREE.Group(); this.clockHour.position.set(-1.5, 2.2, -3.915);
    const hrH = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.18, 0.012), M.clockHand);
    hrH.position.y = 0.07; this.clockHour.add(hrH); R.add(this.clockHour);
    // ---- padlock + key (S5-S6 only) ----
    const lockBody = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.06), M.brass);
    lockBody.position.set(0, 0.07, 0); lockBody.castShadow = true; this.padlock.add(lockBody);
    const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 8, 20, Math.PI), M.steel);
    shackle.position.set(0, 0.14, 0); shackle.castShadow = true; this.padlock.add(shackle);
    const keyShaft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.02), M.steel);
    keyShaft.position.set(0.28, 0.01, 0.15); keyShaft.rotation.y = 0.5; this.padlock.add(keyShaft);
    const keyTeeth = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.05), M.steel);
    keyTeeth.position.set(0.35, 0.01, 0.18); keyTeeth.rotation.y = 0.5; this.padlock.add(keyTeeth);
    this.padlock.position.set(0.9, 0.76, 0.2);
    R.add(this.padlock);
    // ---- green check pictogram (S6 only): two boxes forming a tick ----
    const checkBase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.03, 20), M.checkGreen);
    checkBase.position.set(0, 0.015, 0); this.check.add(checkBase);
    const armLong = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.06), M.checkGreen);
    armLong.position.set(-0.02, 0.3, 0); armLong.rotation.z = -0.9; armLong.castShadow = true; this.check.add(armLong);
    const armShort = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.06), M.checkGreen);
    armShort.position.set(0.14, 0.42, 0); armShort.rotation.z = 0.7; armShort.castShadow = true; this.check.add(armShort);
    this.check.position.set(0, 0.76, -0.1);
    R.add(this.check);
    // ---- foreground framing objects (kit, built once, toggled per frame) ----
    for (const fg of FOREGROUND) {
      const o = kitClone(kit, fg.kit, fg.s ?? 1);
      if (!o) continue;
      o.position.set(...fg.pos); o.rotation.y = fg.yaw ?? 0; o.visible = false;
      this.fgs.push({ o, a: fg.a, b: fg.b }); R.add(o);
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
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
    }
    // ---- foreground framing objects: inside their frames AND their own shot ----
    for (const g of this.fgs) g.o.visible = f >= g.a && f < g.b && g.a < s.b && g.b > s.a;
    // ---- animated set pieces ----
    const nPile = pileCount(id);
    this.pile.forEach((p, k) => { p.visible = k < nPile; });
    this.pileFood.visible = id <= 3;
    this.pileFood.position.y = 0.7925 + nPile * 0.028 + 0.05;
    const foodL = plateFood(id);
    this.plateMound.scale.setScalar(0.3 + 0.7 * foodL);
    const gFill = gaugeAt(id, t);
    this.gaugeFill.scale.y = Math.max(0.02, gFill * 0.48);
    this.gaugeFill.position.y = 0.78 + (Math.max(0.02, gFill * 0.48) / 2);
    // clock: minute hand sweeps 120 deg (20 story-minutes) across S1+S2
    const minA = -(2 * Math.PI / 3) * smooth(Math.min(t / 9.87, 1));
    this.clockMin.rotation.z = minA;
    this.clockHour.rotation.z = minA / 12;
    this.padlock.visible = id >= 5;
    this.check.visible = id === 6;
    if (id === 6) {
      const pop = 1 + 0.25 * (1 - smooth((t - 22.95) / 0.3));
      this.check.scale.setScalar(Math.max(1, pop));
    }
    // ---- cast ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = makanCepatStage(id, t, { pos: cam.position, right });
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
