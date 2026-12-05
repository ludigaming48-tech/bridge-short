// Pompeii cast — FASE 1 rework (standar D9, 2026-12-04), RETIME ke VO Tigor 13:24.
// Satu protagonis utama = TITUS (baker, ochre tunic, pale cap) — aktor di S1-S4.
// Plinius Muda (17, saksi) = S5-S6. Archaeologist/Fiorelli (white cap) = S7-S10.
// 15 verb tubuh BERBEDA (D8 lesson: satu gesture wave saja BUKAN action):
//   S1 pull (profile push, peel) + serve (loaf) | S2 shield | S3 cover |
//   S4 torn (dilemma) + run (profile tracking) + rescue (reach+tilt) |
//   S5 point + wave (kapal) | S6 write 3 setup (wajah -> INSERT top-down/45° ->
//   wajah kembali, stern->sad + shield) + Plinius Tua di kapal |
//   S7 trace (profile push) | S8 dig (pick) + brush (reach+brush) |
//   S9 pour (jug, tuang plester) + reveal (cetakan diangkat) | S10 point + hold (shard).
// P5v3: S9 bread callback DIGANTI tuang plester + reveal (narasi Baris 9, P1 literal);
// P6 V2: dilarang senyum lebar/tertawa di topik tragis — "grin"/"laugh"/"relief"
// di S1/S2/S8 diganti "smile_closed"/"stern"/"pained" (R5 — sebelumnya "relief"
// masih ada di S8; kini 0 kemunculan "relief"/"grin"/"laugh" di staging tragis).
// H1: S4b run = mode "run" SESUNGGUHNYA (bodySide, flight phase + lean 12° +
// lengan memompa) — bukan lagi march dipercepat. H3: "sad" BARU di toon.ts
// (mata lid + alis [-2,1] + mulut frown) — dipakai S6c + S7.
// (flee v2 dilebur ke run — satu pelarian, bukan dua; point 2x oleh 2 aktor berbeda.)
// Aturan gesture D9 (toon.ts): tangan >=60u di luar siluet + digambar SETELAH kepala
// bila dekat kepala + KONTAK FISIK eksplisit. tilt/headTilt dalam DERAJAT
// (d9b: 0.1-0.6 ~= 0 — JANGAN pakai nilai kecil). touch mendarat di garis tanah.
// Profile (bodySide) didukung via viewOf + person(fo, so) — pola Krakatau cast.ts
// (Pompeii v2 hanya front view; S1a pull + S4b run + S7 trace butuh profile).
// Shot 5/7/9 TIDAK lagi kosong (v2 sengaja kosong — itu yang membuat Titus figuran
// di D7a: karakter harus AKTOR di 10/10 shot).
import * as THREE from "three";
import { Pen, bodyFront, bodySide, townsfolk, KID, fxContact, kCurve, fx, Outfit, Expr, FrontOpts, SideOpts } from "../bridge/toon";
import { Pool, Actor, Fx, type Place, type FxPlace, type Stage, type CamInfo } from "../bridge/cast";
import { FPS, SHOTS } from "./story";
import { mouthKAt } from "./words";
import { drive } from "./r5driver"; // R5: kit baru character_kit.js (ganti r4driver)

export { Pool, Actor, Fx };
export type { Place, FxPlace, Stage, CamInfo };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const CONTACT: [number, number, number] = [0.2, 0.21, 0.33];

// Roman townsfolk: tunics in earth / madder / ochre tones, hair (no modern caps).
// townsfolk(v) already varies the tunic; the hair override keeps them Roman.
const ROMAN = [0, 1, 2, 3, 4, 5].map((v) => ({ ...townsfolk(v), hat: "hair" as const, hair: "#3a2a1a", dress: undefined })); // R5 P32: dress dimatikan (rig seragam — tunik + kaki artikulasi, bukan kapsul jubah)
const PLINY = { ...townsfolk(1), hat: "hair" as const, hair: "#2a2018", dress: undefined, jacket: "#c25a7a", sash: "#5a2a3a" }; // 17, dark hair, pale tunic — R5 P32: dress mati, jacket pink dipertahankan; R5fix1: sash (toon: pita gelap membelah torso jadi 2 segmen)
const PLINY_ELDER = { ...townsfolk(0), hat: "hair" as const, hair: "#c8c8c8", moustache: "#c8c8c8", jacket: "#1e3a5f" }; // P5v3: Plinius Tua (S6, di kapal) — rambut putih + janggut + jubah biru gelap; beda dari Pliny (merah/muda) + Titus (kuning/putih), Character Bible v3 | R5 P32: dress dihapus (rig seragam)
const TITUS = { ...townsfolk(3), hat: "cap" as const, cap: "#efe8d8", jacket: "#d4a017", dress: undefined, sash: "#7a5a10" }; // R3: tunik KUNING/EMAS per Character Bible v3 (R2 oranye-cokelat) | R5 P32: dress dihapus (rig seragam) | R5fix1: dress: undefined BENAR-BENAR dihapus (dulu townsfolk(3) ganjil -> dress "#d9a441" MENANG — akar kapsul jubah S2-S7) + sash pembelah torso
const ARCHAEOLOGIST = { ...townsfolk(0), hat: "cap" as const, cap: "#f5f0e6" }; // 1863 dig, white cap
const FIORELLI = { ...townsfolk(0), hat: "wide" as const, cap: "#6b4a2a", jacket: "#b8a06a" }; // R3: Fiorelli = model ARCHAEOLOGIST + topi lebar cokelat + khaki | R5 P32: dress dihapus (rig seragam)
const VISITOR = { ...townsfolk(0), hat: null, jacket: "#c0392b" }; // R3: pengunjung MODERN (merah, tanpa topi) — beda dari penggali biru (lane 7) | R5 P32: dress dihapus (rig seragam)
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));
/** P5v2 (STANDAR-AKSI-V2, A1): smoothstep 0..1 + progress dalam sub-shot.
 *  Semua K gestur (shieldK/coverK/tornK/pointK/reachK/liftK/waveK) adalah
 *  prog(f, awal, akhir) — lengan NAIK/MERENTANG/MENURUN sepanjang sub-shot,
 *  bukan pose statis. Ekspresi berubah ≥1× per shot aksi (A2). */
const sm = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
const prog = (f: number, a: number, b: number) => sm((f - a) / (b - a));

/** front / side view and mirroring for someone at (x, z) walking along (dx, dz) — pola Krakatau cast.ts.
 *  side = arah jalan tegak lurus sumbu kamera-figur (c < 0.57); mirror = jalan ke kiri layar. */
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

type Who = { i: number; o: Outfit; okey: string };
/** one character drawing — front (bodyFront) or profile (bodySide), dipilih viewOf. */
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place => {
  const tmp = new THREE.Vector3();
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, seed }, s2: SideOpts = { ...so, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror,
    yaw: Math.atan2(cam.pos.x - x, cam.pos.z - z),
    draw: (p: Pen) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};
const blob = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  const cc = hexOf(CONTACT, 1);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p: Pen) => fxContact(p, cc), x, y: y + 0.022, z, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot: 0 });
};

/** everyone with a face in shot `id` at time t (t = seconds within the video).
 *  Cut frame v4 (20 shot, SHOT_STARTS_S Tigor tetap):
 *  S1 f0-76 pull | S2 f76-167 serve | S3 f167-273 shield | S4 f273-415 shield+lari |
 *  S5 f415-514 cover | S6 f514-621 cover+dodge | S7 f621-710 torn+run |
 *  S8 f710-806 run+rescue (jalur x=-1,5, bebas kanopi) | S9 f806-894 point |
 *  S10 f894-959 wave | S11 f959-1069 write face+insert | S12 f1069-1167 kapal+face |
 *  S13 f1167-1270 trace | S14 f1270-1350 kneel+brush | S15 f1350-1427 TIMELAPSE
 *  (TANPA karakter) | S16 f1427-1556 dig+brush | S17 f1556-1693 pour |
 *  S18 f1693-1792 reveal | S19 f1792-1892 point+lift shard | S20 f1892-2025 walk+wave.
 *  Batas cut pakai FRAME (bukan detik) agar sinkron dengan kamera (pelajaran f590). */
export const pompeiiStage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const f = Math.round(t * FPS);
  /** put: fo = front opts; so = side opts (dipakai bila viewOf memutuskan profile);
   *  dx/dz = arah hadap/jalan (menentukan side vs front + mirror). */
  const put = (who: Who, x: number, y: number, z: number, fo: FrontOpts, scale = 1, opts: { dx?: number; dz?: number; so?: SideOpts } = {}) => {
    const { dx = 0, dz = 1, so = {} } = opts;
    // R4 (Aturan 30): SEMUA gerak karakter lewat pustaka aksi — drive() meng-override
    // sendi (kepala/badan/lengan/mulut/alis/topi, squash, langkah+fase). Staging
    // (posisi dasar, arah hadap, mode dasar, prop) tetap dari pemanggil.
    const drv = drive(who.i, id, f, so.stride ?? 1);
    const fo2: FrontOpts = { ...fo, ...drv.fo };
    const so2: SideOpts = { ...so, ...drv.so };
    // R5fix1: side view mewarisi mode front bila so.mode tidak diset staging
    // MAUPUN driver (dulu: brush memaksa "stand" di driver -> arkeolog
    // BERDIRI di S14 f1290; kini driver tidak memaksa, put() yang mewarisi
    // fo.mode — "sit" S14/S16-K3 sampai ke bodySide). "fall" tidak diwarisi
    // (bukan mode SideOpts — tetap else branch bodySide seperti dulu).
    if (so2.mode === undefined && (fo2.mode === "stand" || fo2.mode === "sit" || fo2.mode === "march")) so2.mode = fo2.mode;
    // R5fix1: prop front diteruskan ke side (bodySide menggambar prop di
    // tangan near bila driver belum menyetelnya — quill/brush/pick/jug/loaf).
    if (so2.prop === undefined && fo2.prop !== undefined) so2.prop = fo2.prop;
    // R5fix3 (S14): touch front diteruskan ke side — pola yang sama seperti
    // prop di atas. Driver (brushDust/digReveal) hanya menyetel fo.touch;
    // tanpa ini bodySide tidak pernah tahu tangan harus ke lantai dan sikat
    // melayang di ketinggian lutut (f1290 GAGAL; akar fix2 butir 15 tidak
    // pernah sampai ke profile). Hanya brushDust/digReveal yang menyetel
    // touch, jadi hanya S14/S16 berlutut yang berubah.
    if (so2.touch === undefined && fo2.touch !== undefined) so2.touch = fo2.touch;
    // worldX sepanjang arah hadap (dx,dz); yOff = lompatan (naik saja).
    const wx = x + drv.worldX * dx;
    const wz = z + drv.worldX * dz;
    const wy = y + drv.yOff;
    // Ayunan pick dari pustaka (dig) — override k manual bila prop pick.
    if (drv.pickK !== undefined && Array.isArray(fo2.prop) && fo2.prop[0] === "pick") fo2.prop = ["pick", drv.pickK];
    const view = viewOf(cam, wx, wz, dx, dz);
    const pl = person(cam, who, wx, wy, wz, view, fo2, so2, scale);
    // Squash & stretch pustaka (torso.sx/sy) -> Place sx/sy -> skala mesh (world.ts).
    pl.sx = drv.sx;
    pl.sy = drv.sy;
    out.places.push(pl);
    blob(out, wx, wy, wz, scale);
  };
  switch (id) {
    case 1: {
      // P5v4 S1 (f0-76): TITUS PULL — profile, menarik peel berisi roti keluar
      // dari oven. Berdiri di selatan mulut oven (-7,14.5), hadap utara (-z) ke
      // oven; kamera dari timur (story S1a) -> profile hadap kanan-layar, tangan
      // push ke arah oven/peel. pose 1->0 = tangan mulai TERENTANG (di dalam
      // oven) lalu MENARIK (peel keluar).
      const k = f / 76;
      put({ i: 11, o: TITUS, okey: "titus" }, -7, 0, 14.5, { mode: "stand", expr: k > 0.5 ? "stern" : "smile_closed", headTilt: -8 * sm(k) }, 1.5, // R5: "grin" -> "smile_closed" (Tier A, nada tenang)
        { dx: 0, dz: -1, so: { mode: "push", pose: 1 - k, phase: 0 } });
      // P5v4 R2 (shot list S1: 2 warga berjalan + 1 menoleh): warga A berjalan
      // ke barat di (0,20), warga B ke timur di (-4,24) — jalanan ramai di
      // wide K1 (NDC: A 74%W/79%H, B 34%W/82%H). Setelah CUT f38 mereka di
      // belakang kamera close-up (z 20-24 > 15,5) → hilang natural.
      put({ i: 16, o: ROMAN[1], okey: "rA" }, 0, 0, 20, { mode: "stand", expr: "neutral" }, 1,
        { dx: -1, dz: 0, so: { mode: "march", phase: t * 1.8, stride: 1.0 } });
      put({ i: 17, o: ROMAN[4], okey: "rB" }, -4, 0, 24, { mode: "stand", expr: "neutral" }, 1,
        { dx: 1, dz: 0, so: { mode: "march", phase: t * 1.8 + 0.7, stride: 1.0 } });
      // R5 crosser: anak lari melintas (K2, f40-62) lalu bergabung ke kerumunan.
      if (f >= 38) put({ i: 42, o: KID, okey: "xk1" }, -4, 0, 17, { mode: "stand", expr: "neutral" }, 0.72,
        { dx: 0, dz: -1, so: { mode: "run", phase: t * 2.6, stride: 1.4 } });
      break;
    }
    case 2: {
      // P5v4 S2 (f76-167): TITUS SERVE — front, menyodorkan roti segar ke
      // pelanggan. Tangan kanan (prop loaf) di 1.6*T.a setinggi dada; pelanggan
      // reach menerima. Two-shot rapat (Titus -2, pelanggan 0) — kamera S2a di
      // tengah keduanya. Pelanggan MERAIH (reachK 0->1, f90-140 — geser dari
      // f80-130 v3) + roti terangkat sedikit ke arahnya (liftK 0.36->0.56) +
      // keduanya neutral->grin saat tangan bertemu.
      const rk = kCurve(f - 90);
      const lk = 0.36 + 0.2 * prog(f, 90, 167);
      put({ i: 11, o: TITUS, okey: "titus" }, -2, 0, 14.5, { mode: "stand", expr: "smile_closed", prop: f < 124 ? "loaf" : undefined, propSide: 1, liftK: lk, headTilt: -5 * prog(f, 90, 167) }, 1.5); // R3b: roti diserahkan f124 (release handOver t=1.6) | R5: "grin" -> "smile_closed" | R5fix3: f140->f124 (dulu roti pindah SETELAH tangan berpisah) | R5fix3b: propSide +1 (tangan timur, ke pelanggan) — reach menggambar roti di SATU tangan saja
      put({ i: 12, o: ROMAN[0], okey: "r0" }, -1.6, 0, 14.2, { mode: "stand", expr: rk > 0.6 ? "smile_closed" : "neutral", reach: true, reachK: rk, prop: f >= 124 ? "loaf" : undefined, propSide: -1, headTilt: 8 * rk }); // R3b: pelanggan pegang roti f124+ | R5fix3: (0,14)->(-1.6,14.2) — jarak ke Titus 2,0 m -> 0,85 m; tangan Titus (+0,20 m) + tangan pelanggan (-0,14 m) BERTEMU di roti (-1,80); dulu tangan 0,46 m berjauhan (f120 GAGAL) | R5fix3b: propSide -1 (tangan barat, ke Titus / titik temu) | R5fix3c: z 14.2->14.5 + propSide +1 (diagnostik) DICABUT — z 14.5 menyembunyikan roti Titus f110 (pelanggan menutupi tangan timur Titus); propSide +1/-1 SAMA SEKALI tidak menggerakkan roti pelanggan (tetap tangan timur f140) — MISTERI TERBUKA, lihat laporan probe
      // P5v3 (S1 hook: kota ramai vs gunung tenang): satu warga berjalan di latar
      // (march, ke barat) — jalanan terasa sibuk, bukan hanya two-shot.
      put({ i: 14, o: ROMAN[3], okey: "r3" }, 4, 0, 17, { mode: "stand" }, 1,
        { dx: -1, dz: 0, so: { mode: "march", phase: t * 1.8, stride: 1.0 } });
      // R5 crosser: warga melintas (f85-130).
      if (f >= 85 && f < 130) put({ i: 15, o: ROMAN[2], okey: "xw15" }, 3, 0, 16.5, { mode: "stand", expr: "neutral" }, 1.5,
        { dx: -1, dz: 0, so: { mode: "march", phase: t * 1.8, stride: 1.0 } });
      // R5motion1: crosser LARI S2b (tuas lama) — warga lari ke timur di belakang pasangan (z=12 vs ~14,4), masuk tepi barat f130 (x=-3,8, tepat di dalam frame di z=12) lari 4,0 m @3,6 m/s (jendela f130-163 = dist/speed); di f135/f140 di x≈-3,2/-2,6 (tepi barat, TIDAK menutupi handover f120-f124); jalur bebas oven (-7,11); mode "run" + stride 1,4 = gait lari (bukan march dipercepat).
      if (f >= 130 && f < 163) put({ i: 13, o: ROMAN[4], okey: "xr13" }, -3.8, 0, 12, { mode: "stand", expr: "nervous" }, 1.5,
        { dx: 1, dz: 0, so: { mode: "run", phase: t * 2.6, stride: 1.4 } });
      break;
    }
    case 3:
    case 4: {
      // S2: TITUS SHIELD — tangan kanan datar di dahi, kepala mendongak (headTilt -15
      // derajat = kepala ke belakang/atas), menatap kolom letusan. Ekspresi shock.
      // S2a low street (f146-250) + S2b column wide (f250-319): Titus tetap di frame.
      // P5v2 (t=8s, screenshot L): lengan NAIK menunjuk/menutupi dahi (shieldK 0->1,
      // f167-230) + kepala mendongak progresif + neutral->shock — BUKAN sudah menunjuk
      // sejak frame pertama. Warga ikut bereaksi selangkah kemudian (stagger).
      const sk = kCurve(f - 167);
      if (id === 3 && f >= 250) {
        // R3b ledger A1: S3 K3 Titus MENUNJUK gunung (R2 hanya shield, pointing hilang)
        // R5fix1: x -2 -> -3 (f257 setengah keluar frame kanan)
        put({ i: 11, o: TITUS, okey: "titus" }, -3, 0, 10, { mode: "stand", expr: "shock", point: true, pointK: kCurve(f - 250), headTilt: -10 }, 1.5, { dx: 0, dz: -1 });
      } else {
        put({ i: 11, o: TITUS, okey: "titus" }, -3, 0, 10, { mode: "stand", expr: sk > 0.5 ? "shock" : "neutral", shield: true, shieldK: sk, headTilt: -20 * sk }, 1.5); // R5fix2 (butir 7): x -2->-3 — S3a dolly (0,002/f) mendorong kamera 7,6 m ke utara (f220: kamera z~14,4, Titus 24° off-axis > half-FOV 16° = 0 karakter); kini di jalur kamera (S3b juga x=-3, TANPA lompat di cut f250)
      }
      put({ i: 12, o: ROMAN[1], okey: "r1" }, 3, 0, 12, { mode: "stand", expr: sk > 0.6 ? "shock" : "nervous", shield: true, shieldK: kCurve(f - 180), headTilt: -18 * prog(f, 180, 240) }, 1,
        { dx: -0.6, dz: 0.8 });
      put({ i: 13, o: ROMAN[4], okey: "r4" }, -5, 0, 14, { mode: "stand", expr: "nervous", shield: true, shieldK: kCurve(f - 190), headTilt: -15 * prog(f, 190, 250) }, 1,
        { dx: 0.6, dz: 0.8 });
      // P5v4 S4 (id 4): 1 warga BERLARI melintasi frame kiri->kanan (march cepat)
      // — shot wide gunung tidak boleh hanya gunung (pelajaran #7 v2).
      if (id === 4) {
        put({ i: 15, o: ROMAN[2], okey: "r2run" }, -6, 0, 13, { mode: "stand", expr: "nervous" }, 1,
          { dx: 1, dz: 0, so: { mode: "march", phase: t * 2.6, stride: 1.4 } });
        // P5v4 R2: desis kawah — garis uap naik dari kawah Vesuvius (S4 wide
        // gunung, kawah di 45%W/30%H). fxLines "hiss" di (-30,137,-278).
        const hph = (f % 30) / 30;
        out.fx.push({ key: `hiss|${q(hph, 12)}`, cw: 300, ch: 400, draw: (p: Pen) => fx(p, "lines", hph, 1, { lines: "hiss" }), x: -30, y: 137, z: -278, w: 10, h: 14, flat: false });
      }
      // R5 crosser S3: pelari melintas (f180-201) — hanya S3 (gate di dalam S3).
      if (f >= 180 && f < 201) put({ i: 14, o: ROMAN[1], okey: "xr14" }, -6, 0, 13, { mode: "stand", expr: "nervous" }, 1.5,
        { dx: 1, dz: 0, so: { mode: "run", phase: t * 2.6, stride: 1.4 } });
      break;
    }
    case 5:
    case 6: {
      // S3: TITUS COVER — kedua tangan di ATAS kepala, melindungi dari hujan pumice,
      // badan membungkuk (tilt 12 derajat). Warga ikut berlindung. S3a rooftops
      // (f319-410) + S3b street (f410-499).
      // P5v2: kedua tangan NAIK dari sisi ke atas kepala (coverK 0->1, f415-480) +
      // badan makin membungkuk saat hujan makin deras (tilt 12->18) + kepala menunduk
      // (headTilt 0->10) + nervous->shock.
      const ck = kCurve(f - 415);
      const crouch = 12 + 6 * prog(f, 480, 621);
      if (f >= 580) { // R3 YT4: S6 K3 Titus LARI dari atap runtuh (R2: berdiri lengan ke atas)
        // R5fix1: (2,8) -> (0.5,7) — Titus tersembunyi di balik tiang di f540
        put({ i: 11, o: TITUS, okey: "titus" }, 0.5, 0, 7, { mode: "stand", expr: "shock", tilt: 12, headTilt: -5 }, 1.5, { dx: 0, dz: 1, so: { mode: "march", phase: t * 2.4, stride: 1.5 } });
      } else {
        // R5fix1: (2,8) -> (0.5,7) — sama
        put({ i: 11, o: TITUS, okey: "titus" }, 0.5, 0, 7, { mode: "stand", expr: ck > 0.5 ? "shock" : "nervous", cover: true, coverK: ck, tilt: crouch, headTilt: 10 * ck }, 1.5);
      }
      // P5v3 (S5/S6, atap runtuh): ROMAN[2] di (5,10) tetap cover (R4: langkah menghindar
      // manual dipotong — menghindar diwakili flinch pustaka, bukan animasi posisi).
      // R5fix1: r2 (5,10) -> (4,9) — jangan bertumpuk dengan Titus
      put({ i: 12, o: ROMAN[2], okey: "r2" }, 4, 0, 9, { mode: "stand", expr: "nervous", cover: true, coverK: kCurve(f - 430), tilt: 10 + 4 * prog(f, 495, 621), headTilt: 8 * prog(f, 430, 495) });
      // R5fix1: r5 (-1,11) -> (0,10) — anak hijau hilang di tepi frame f475/f490
      put({ i: 13, o: ROMAN[5], okey: "r5" }, 0, 0, 10, { mode: "stand", expr: ck > 0.6 ? "shock" : "nervous", cover: true, coverK: kCurve(f - 425), tilt: 14 + 4 * prog(f, 490, 621), headTilt: 8 * prog(f, 425, 490) }, 1,
        { dx: 0.8, dz: 0.6 }); // P5v2: hadap kamera (tenggara) — tanpa ini ia flip ke SIDE di S3b (kamera timur, c=0.45) dan coverK tidak ter-render.
      // P5v4 R2: hujan pumice = fxDebris (poligon tak beraturan, BUKAN lingkaran).
      // PERBAIKAN BUG LAMA: fxPuff lama memakai cw:64 dengan kanvas 300 + t dalam
      // detik (alpha 1-t < 0) — kartu kosong, efek TAK PERNAH terlihat. Kini
      // cw:500 (kanvas native debris) + fase bersiklus 36f + kunci berfase.
      // R5fix1: 3 -> 5 kartu, lebih besar (w/h 1.2) + lebih rendah (y 1.5-3.5)
      // — f475 "menghujani kota" KOSONG di R5 (3 kartu 0.6 terlalu kecil/tinggi).
      for (let i = 0; i < 5; i++) {
        const ph = ((f - 415 + i * 7) % 36) / 36;
        out.fx.push({ key: `pumice|${q(ph, 12)}|${i}`, cw: 500, ch: 500, draw: (p: Pen) => fx(p, "debris", ph, 2), x: -4 + i * 2.2, y: 1.5 + hh(i, 3) * 2.0, z: 8 + hh(i, 7) * 4, w: 1.2, h: 1.2, flat: false });
      }
      // R5 crosser S6: pelari melintas (f600-621) — hanya S6 (gate di dalam S6).
      if (f >= 600 && f < 621) put({ i: 15, o: ROMAN[2], okey: "xr15" }, -2, 0, 12, { mode: "stand", expr: "nervous" }, 1.5,
        { dx: 1, dz: 0, so: { mode: "run", phase: t * 2.6, stride: 1.4 } });
      break;
    }
    case 7:
    case 8: {
      // P5v4 S7 (f621-710) + S8 (f710-806): TORN -> RUN -> RESCUE. Batas frame:
      // kamera cut S7a->whip f680, S8 tracking f710, S8b rescue f770 — cast
      // ganti di frame yang sama (pelajaran f590 v2).
      // P5v4 (shot list S6/S8): jalur lari x=-1,5 — BEBAS kanopi (1,10); v3 x=0
      // menabrak kanopi di jalur lari (S4b LEMAH v3). Kamera tracking ikut
      // digeser (story S8a x=-4,5, look x=-1,5).
      if (f < 683) {
        // S4a (f621-683): TITUS TORN — dilemma CU dari sisi lain (front, kamera selatan).
        // Oven di bg kiri, jalan keluar di kanan; tangan kiri ke bawah-kiri (oven),
        // tangan kanan ke atas-kanan (pintu/jalan). Ekspresi nervous.
        // P5v2: lengan MERENTANG dari gantung ke diagonal torn (tornK 0->1, f621-660) +
        // kepala menoleh oven->pintu (headTilt +10 -> -10 = 20 derajat, f655-683) +
        // nervous->shock.
        const tk = kCurve(f - 621);
        put({ i: 11, o: TITUS, okey: "titus" }, -7, 0, 14, { mode: "stand", expr: tk > 0.6 ? "shock" : "nervous", torn: true, tornK: tk, headTilt: 10 - 20 * prog(f, 655, 683) }, 1.5);
      } else if (f < 745) {
        // S4b (f683-745): TITUS RUN — profile TRACKING low, lari ke selatan (+z)
        // menjauhi Vesuvius. Kamera ikut bergerak (story S4b tracking).
        // P5v3 H1: klip lari SESUNGGUHNYA — mode "run" (bodySide, toon.ts):
        // flight phase (kedua kaki lepas tanah) + lean 12° sustained + lengan
        // memompa (pumpArm ±45°, siku tekuk). BUKAN lagi march dipercepat (v2).
        // z dasar per shot (R4: jarak lari dari pustaka worldX, bukan rumus linear —
        // S7 mulai z=8 (f683); S8 lanjut z=9.62 (posisi f710, rumus lama 8+(t-22.767)*1.8)).
        const z = id === 7 ? 8 : 9.62;
        put({ i: 11, o: TITUS, okey: "titus" }, -1.5, 0, z, { mode: "stand", expr: f > 714 ? "shock" : "nervous", tilt: 12 }, 1.5,
          { dx: 0, dz: 1, so: { mode: "run", phase: t * 2.4, stride: 1.5, stomp: 1.2 } });
        // P5v4 R2: debu lari = debris kecil (bug kanvas lama sama seperti pumice)
        // + fxSmear 4f di belakang pelari (hanya gerak SANGAT cepat — S8 run).
        // Smear ditaruh z-0,6 (di belakang pelari; +z = kanan-layar di kamera
        // tracking yang menghadap timur) agar jejaknya berakhir di pelari.
        for (let i = 0; i < 2; i++) {
          const ph = ((f - 683 + i * 12) % 24) / 24;
          out.fx.push({ key: `ashfly|${q(ph, 12)}|${i}`, cw: 500, ch: 500, draw: (p: Pen) => fx(p, "debris", ph, 1), x: -2.5 + i * 2, y: 1.2 + hh(i, 11) * 1.0, z: z + 1 + hh(i, 13) * 2, w: 0.4, h: 0.4, flat: false });
        }
        const sph = ((f - 683) % 4) / 4;
        out.fx.push({ key: `smear|${q(sph, 5)}`, cw: 500, ch: 200, draw: (p: Pen) => fx(p, "smear", sph, 2, { smearDir: [1, 0], smearLen: 120 }), x: -1.5, y: 0.9, z: z - 0.6, w: 1.5, h: 0.6, flat: false });
      } else {
        // S4c (f745-806): TITUS RESCUE — membungkuk (tilt 18 derajat) + reach ke
        // wanita yang jatuh; tangan kanan menyentuh tangan wanita (KONTAK).
        // Wanita mode fall, lengan terangkat ke atas menyambut tangannya.
        // P5v2: tangan MENURUN ke tangan wanita (reachK 0->1, f745-782) + badan
        // makin membungkuk (tilt 18->28) -> setelah KONTAK (f782) ia MENARIK wanita
        // ke arah aman (wanita bergeser 0.4/0.7 m ke Titus, tilt Titus 28->22 =
        // mengangkat) + keduanya nervous/shock->relief.
        const rk = kCurve(f - 745);
        const haul = prog(f, 782, 806);
        const bend = 18 + 10 * rk - 6 * haul;
        put({ i: 11, o: TITUS, okey: "titus" }, -1.5, 0, 10, { mode: "stand", expr: rk > 0.7 ? "stern" : "nervous", reach: true, reachK: rk, tilt: bend, headTilt: 10 * rk }, 1.5); // R5: "relief" -> "stern" (P33c: tragis + senyum = GAGAL; lega tanpa senyum)
        put({ i: 12, o: ROMAN[2], okey: "r2" }, -0.7, 0, 11.5, { mode: "fall", expr: rk > 0.7 ? "pained" : "shock", headTilt: 15 * rk }); // R5: "relief" -> "pained" (P33c) // R4: tarikan manual (haul) dipotong — bangkit diwakili getUp pustaka
      }
      // R5 S7: 2 warga berlindung di dekat Titus saat surge tiba (f621-710).
      if (id === 7) {
        put({ i: 12, o: ROMAN[1], okey: "r1s7" }, -4, 0, 12, { mode: "stand", expr: "nervous" }, 1, { dx: 0, dz: 1 });
        put({ i: 13, o: ROMAN[4], okey: "r4s7" }, -9, 0, 12, { mode: "stand", expr: "nervous" }, 1, { dx: 0, dz: 1 });
      }
      // R5 crosser S7: pelari melintas (f625-646).
      if (f >= 625 && f < 646) put({ i: 14, o: ROMAN[1], okey: "xr14" }, -8, 0, 13, { mode: "stand", expr: "nervous" }, 1.5,
        { dx: 1, dz: 0, so: { mode: "run", phase: t * 2.6, stride: 1.4 } });
      // R5 S8: 2 warga berlindung di dekat lokasi penyelamatan (f710-806).
      if (id === 8) {
        put({ i: 13, o: ROMAN[1], okey: "r1s8" }, 2.5, 0, 13, { mode: "stand", expr: "nervous" }, 1, { dx: 0, dz: 1 }); // R5fix2 (butir 8): (1,12)->(2,5,13) — keluar dari wajah kamera S8a (Titus di (0,5,7) + kamera di x=-4,8: r1 di (1,12) jatuh di tengah frame menutupi Titus)
        put({ i: 14, o: ROMAN[4], okey: "r4s8" }, 0, 0, 13, { mode: "stand", expr: "nervous" }, 1, { dx: 0, dz: 1 }); // R5fix2 (butir 8): (-3,13)->(0,13) — r4 2,1 m dari kamera S8a = foreground raksasa menutupi setengah frame f743; kini di samping Titus (jarak aman, tetap cower)
      }
      // R5 crosser S8: pelari melintas (f715-736).
      if (f >= 715 && f < 736) put({ i: 15, o: ROMAN[2], okey: "xr15" }, 2, 0, 6, { mode: "stand", expr: "nervous" }, 1.5,
        { dx: 1, dz: 0, so: { mode: "run", phase: t * 2.6, stride: 1.4 } });
      break;
    }
    case 9:
    case 10: {
      // P5v4 S9 (f806-894) + S10 (f894-959): PLINY POINT -> WAVE ke kapal paman.
      // S5a (f806-883): Pliny POINT ke kolom letusan di seberang teluk.
      // S5b (f883-959): Pliny WAVE ke kapal pamannya yang berlayar menyelamatkan
      // (kapal ke utara, ke Pompeii — world.ts, berlayar dari t=26.865).
      // P5v3 (t=30s, screenshot L): S5a lengan NAIK menunjuk (pointK 0->1,
      // f806-850) + kepala mendongak; S5b lengan NAIK melambai (waveK 0->1,
      // f883-920) + shock->sad — BUKAN pose statis. Pliny pindah ke (-4,98)
      // (BARAT meja — cast.ts; v2 (-2,98) = tepat di sumbu meja, meja mendominasi
      // tengah frame + menutupi kapal). Kamera S5b MENDEKAT (story.ts):
      // Pliny ≥30% (v1 23-25% = terlalu kecil, "cuman di zoom" kota).
      // P6 V2: lambaian BUKAN lambaian ceria — ini sinyal putus asa ke kapal
      // penyelamat (pamannya berlayar ke bahaya); ekspresi "sad", BUKAN "grin". // R3c: "pained"->"sad" (gigi mengertak f920/f950)
      // R5fix1: py di-HOIST ke luar if (f<883) — dulu py=1.0 HANYA di cabang
      // f>=883, jadi di S9 (f806-883) Pliny berdiri DI DALAM box platform
      // (y 0-1.0) -> terpotong di pinggang oleh dinding teras (f806/f810/f830).
      const py = f >= 806 && f < 959 ? 1.0 : 0;
      if (f < 883) {
        const pk = kCurve(f - 806);
        put({ i: 21, o: PLINY, okey: "pliny" }, -4, py, 98, { mode: "stand", expr: pk > 0.5 ? "shock" : "neutral", point: true, pointK: pk, headTilt: -15 * pk, mouthK: mouthKAt(f) }, 1.2);
      } else {
        const wk = kCurve(f - 883);
        // R5: Pliny NAIK ke platform (py=1.0) selama S9+S10a (f806-959) — akar
        // masalah yang sama dengan S10a: ia berdiri DI DALAM box platform
        // (y 0-1.0) sehingga pinggang teriris + kepala tersembunyi di balik meja.
        // Dulu hanya f894-926 → di S9 (f810) ia hanya kepala+dada di atas dinding
        // teras + lantai kosong di bawah (L f810). Kini py=1.0 f806-959 (pop di
        // f927 hilang — S10b juga py=1.0).
        put({ i: 21, o: PLINY, okey: "pliny" }, -4, py, 98, { mode: "stand", expr: wk > 0.6 ? "sad" : "shock", wave: 0.5 + 0.5 * Math.sin(t * 6), waveK: wk, headTilt: -8 * wk, mouthK: mouthKAt(f) }, 1.2);
      }
      // R5 crosser: pelayan melintas di teras.
      if (id === 9 && f >= 810 && f < 840) put({ i: 16, o: ROMAN[3], okey: "xs16" }, 0, 0, 99.5, { mode: "stand", expr: "neutral" }, 1.2,
        { dx: -1, dz: 0, so: { mode: "march", phase: t * 1.8, stride: 1.0 } });
      if (id === 10 && f >= 930 && f < 955) put({ i: 16, o: ROMAN[3], okey: "xs16" }, 0, 0, 99, { mode: "stand", expr: "neutral" }, 1.2,
        { dx: -1, dz: 0, so: { mode: "march", phase: t * 1.8, stride: 1.0 } });
      break;
    }
    case 11:
    case 12: {
      // P5v4 S11 (f959-1069) + S12 (f1069-1167): PLINY WRITE — 3 setup (P5v3,
      // wajah -> INSERT tangan+alat -> wajah). S6a wajah (f959-1030) + S6b INSERT
      // (f1030-1100) + S6c wajah kembali (f1100-1167). Batas frame = cut kamera
      // (story.ts CAMS 6: f1030 + f1100).
      // P5v3 (firsthand t=37): v2 GAGAL karena Pliny menghadap SELATAN (dz=1 default)
      // padahal meja di UTARA — reach-nya ke arah kamera (foreshorten, terbaca
      // "lengan menggantung"), bukan ke kertas; + ekspresi "neutral" terbaca
      // stern/marah + "grin" di akhir MELANGGAR P6 (pamannya baru tewas).
      // S6a (wajah): hadap selatan (ke kamera), "stern" = konsentrasi, reach TURUN
      // ke kertas (reachK 0->1, f959-1000) + mulai menulis (sweepK, f1000-1030).
      // S6b (INSERT): hadap UTARA (ke meja/kertas, dz=-1) — tangan + quill DI kertas,
      // reachK tetap 1 + sweepK menulis; garis tinta TUMBUH (world.ts f1000-1100).
      // S6c (wajah kembali): hadap selatan, "sad" = muram + shield MENENGADAH
      // ke kapal pamannya (ekspresi + isyarat BARU — kembalinya ke wajah HARUS bawa
      // ekspresi baru + isyarat baru, studi jagung).
      // Plinius Tua BERDIRI di geladak kapal yang berlayar (posisi kapal = world.ts:
      // x=1, z=86-(t-26.865)*0.55, geladak y≈0.75) — rambut putih + janggut +
      // jubah biru gelap; menghadap utara (ke Pompeii/bahaya).
      const shipZ = 74 - (t - 26.865) * 0.55; // R3 STICKMAN: kapal z 62->74 (ikut world.ts; R2 Elder di z=62 = mengambang di belakang kapal)
      const shipY = -0.2 + 0.12 * Math.sin(t * 1.1) + 0.95; // geladak kapal (lambung atas)
      // R5: Pliny NAIK ke atas platform teras (y 1.0) selama S11+S12 (f959-1167)
      // — akar masalah yang sama dengan S10a: ia berdiri DI DALAM box platform
      // (y 0-1.0) sehingga pinggang teriris + kepala tersembunyi di balik meja.
      // Dulu hanya f959-1069 → di S12 ia terpotong pinggang (FLAG (b)/(d) S12).
      const py11 = f >= 959 && f < 1167 ? 1.0 : 0;
      put({ i: 22, o: PLINY_ELDER, okey: "elder" }, 1, shipY, shipZ, { mode: "stand", expr: "stern" }, 1.2,
        { dx: 0, dz: -1 });
      if (f < 1030) {
        const down = kCurve(f - 959);
        const sweep = f >= 1000 ? 0.22 * Math.sin((f - 1000) * 0.35) : 0;
        put({ i: 21, o: PLINY, okey: "pliny" }, -2, py11, 98, { mode: "stand", expr: "stern", reach: true, reachK: down, sweepK: sweep, prop: "quill", tilt: 15, headTilt: 12 * down, mouthK: mouthKAt(f) }, 1.2);
      } else if (f < 1100) {
        const sweep = 0.22 * Math.sin((f - 1000) * 0.35);
        put({ i: 21, o: PLINY, okey: "pliny" }, -2, py11, 98, { mode: "stand", expr: "stern", reach: true, reachK: 1, sweepK: sweep, prop: "quill", tilt: 15, headTilt: 12, mouthK: mouthKAt(f) }, 1.2,
          { dx: 0, dz: -1, so: { mode: "stand" } }); // R5 P-C2(a): mode "stand" lewat opts.so (fo.mode tidak sampai ke side) — kaki menapak diam saat menulis (f1040)
      } else {
        // P5v3 ronde-3: reach DIHAPUS dari S6c — toon.ts bodyFront memeriksa
        // reach DULU (if/else-if), jadi selama reach:true, cabang shield TIDAK
        // pernah jalan: lengan tetap merentang ke meja, isyarat baru (menengadah
        // + melindungi mata) tak pernah muncul (GAGAL f1130). Kini hanya shield:
        // tangan kanan NAIK ke dahi (shieldK 0->1) + kepala mendongak (headTilt
        // 12 -> -15) + ekspresi "sad" = isyarat baru + ekspresi baru (pola
        // referensi: kembali ke wajah HARUS bawa yang baru).
        const up = kCurve(f - 1100);
        const sk = kCurve(f - 1100);
        put({ i: 21, o: PLINY, okey: "pliny" }, -2, py11, 98, { mode: "stand", expr: "sad", shield: true, shieldK: sk, prop: "quill", tilt: 15 - 10 * up, headTilt: 12 - 27 * up, mouthK: mouthKAt(f) }, 1.2); // P5v3 H3: "pained" -> "sad" (muram — pamannya baru tewas)
      }
      // R5 crosser: pelayan/pelaut melintas di teras/dek.
      if (id === 11 && f >= 970 && f < 1000) put({ i: 16, o: ROMAN[3], okey: "xs16" }, 1, 0, 100, { mode: "stand", expr: "neutral" }, 1.2,
        { dx: -1, dz: 0, so: { mode: "march", phase: t * 1.8, stride: 1.0 } });
      if (id === 12 && f >= 1075 && f < 1105) put({ i: 16, o: ROMAN[3], okey: "xs16" }, 2, 0, 99.5, { mode: "stand", expr: "neutral" }, 1.2,
        { dx: -1, dz: 0, so: { mode: "march", phase: t * 1.8, stride: 1.0 } });
      break;
    }
    case 13: {
      // P5v4 S13 (f1167-1270): ARCHAEOLOGIST TRACE — profile, membungkuk ke strata
      // tangan menelusuri lapisan abu (push, pose 0.6, lean ~8 derajat). S7a face-on
      // (f1110-1220) + S7b oblique (f1220-1330, kamera dari sisi lain).
      // FIX restill-1: arkeolog di (1.5,-11) menghadap barat-laut ke strata (0,-14) —
      // posisi v1 (0,-10) + kamera timur membuat strata 4 m di luar FOV horizontal
      // 9:16 (strata TIDAK terlihat, ia menelusuri tembok kosong = GAGAL).
      // FIX restill-1b: (1.5,-11) -> (0.8,-11) — dari kamera barat-daya S7a ia di
      // ndc 1.50 (keluar kanan); x=0.8 menengahkan ia untuk S7a DAN S7b.
      // P5v2: tangan MELUNCUR di sepanjang strata (push pose 0.15->0.85, f1167-1330;
      // torso ikut condong 2->12 derajat) + garis telusur TUMBUH di dinding strata
      // (world.ts) + neutral->grin saat menemukan lapisan. Kamera mengikuti tangan.
      const pk = 0.15 + 0.7 * prog(f, 1167, 1270);
      put({ i: 31, o: ARCHAEOLOGIST, okey: "arch" }, 0.8, 0, -11, { mode: "stand", expr: prog(f, 1220, 1270) > 0.5 ? "sad" : "neutral", mouthK: mouthKAt(f) }, 1.2,
        { dx: -0.3, dz: -1, so: { mode: "push", pose: pk, phase: 0 } }); // P5v3 H3: "grin" -> "sad" (menelusuri kota yang terkubur = solemn/muram, P6)
      // R5 crosser: pendorong gerobak (gerobak di world.ts, f1230-1270, S13b).
      // R5fix2 (butir 9): dulu (-6,8,-8,6) f1180-1230 = di luar frame S13a/a2
      // (close-up, lebar frame di strata ~1,8 m) — gerobak tak pernah terlihat.
      // Kini (4,9,-10,0) f1230-1270 = jendela S13b (lebar ~4,8 m): mendorong
      // gerobak masuk frame dari kanan (gagang timur, 1,9 m di depan pendorong).
      if (f >= 1230 && f < 1270) put({ i: 32, o: ROMAN[0], okey: "xc32" }, 4.9, 0, -10.0, { mode: "stand", expr: "neutral" }, 1.2,
        { dx: -1, dz: 0 });
      break;
    }
    case 14: {
      // P5v4 S14 (f1270-1350): arkeolog BERLUTUT + menyikat abu dari cetakan
      // terbaring (sosok putih, sopan) — cetakan terungkap sedikit demi sedikit
      // = prop berubah keadaan. Ekspresi sad solemn -> netral muram. P6: tanpa senyum.
      const rk = kCurve(f - 1270);
      const sweep = f >= 1310 ? 0.3 * Math.sin((f - 1310) * 0.3) : 0;
      put({ i: 31, o: ARCHAEOLOGIST, okey: "arch" }, 0.8, 0, -11, { mode: "sit", expr: prog(f, 1310, 1350) > 0.5 ? "sad" : "neutral", reach: true, reachK: rk, sweepK: sweep, prop: "brush", mouthK: mouthKAt(f) }, 1.2,
        { dx: -0.3, dz: -1 });
      break;
    }
    case 15: {
      // P5v4 S15 (f1350-1427): TIMELAPSE — R3: penggali MENGGALI (parent: S15 3/3 key tanpa orang).
      // Tumbuhan tumbuh + cahaya berubah + marker bergerak (world.ts) tetap jalan di latar.
      const k15 = 0.5 + 0.5 * Math.sin((f - 1350) * 0.25);
      // R5fix1: digger (5.8,7.0) -> (6.8,8.5) — lebih besar/dekat ke kamera S15b
      put({ i: 31, o: ARCHAEOLOGIST, okey: "arch" }, 6.8, 0, 8.5, { mode: "stand", expr: "neutral", prop: ["pick", k15], tilt: 15, mouthK: mouthKAt(f) }, 1.2,
        { dx: 1, dz: 0 }); // R5: so march DIHAPUS — beat kit dig DI TEMPAT (gait kit menimpa loop saat berjalan); kaki diam menggali, kamera dolly yang bergerak // R3c: fase +1.2 (f1420 mid-stride, bukan berhenti) // R3b ledger A1: timelapse BERJALAN // R4: x dari pustaka worldX (bukan prog)
      // R5 crosser: penggali kedua melintas (f1355-1400).
      if (f >= 1355 && f < 1400) put({ i: 32, o: ROMAN[0], okey: "xd32" }, 6, 0, 11, { mode: "stand", expr: "neutral" }, 1.2,
        { dx: 1, dz: 0, so: { mode: "march", phase: t * 1.8, stride: 1.0 } });
      break;
    }
    case 16: {
      if (f < 1480) {
        // P5v4 S16 K1/K2 (f1427-1480): ARCHAEOLOGIST DIG — ayun pickaxe (k 0..1
        // naik-turun) menggali timbunan abu. k bersiklus per-frame (periode ~25f).
        // Arkeolog di (4.0,6.5) = sisi BARAT galian — tidak menutupi papan situs
        // (5.5,5.0); kamera S16a menengahkan ia (v3 S8a 20,6-21,7% GAGAL A4).
        const k = 0.5 + 0.5 * Math.sin((f - 1427) * 0.25);
        // R5fix1: K1 digger (4.0,6.5) -> (3.6,6.5) — kepalanya menutupi "1" di
        // papan "1.700 TAHUN" di f1427
        put({ i: 31, o: ARCHAEOLOGIST, okey: "arch" }, 3.6, 0, 6.5, { mode: "stand", expr: f > 1470 ? "stern" : "neutral", prop: ["pick", k], tilt: 15, mouthK: mouthKAt(f) }, 1.2);
        for (const sf of [1435, 1460]) {
          const pt = (f - sf) / 18;
          if (pt >= 0 && pt <= 1)
            out.fx.push({ key: `digpuff|${sf}|${q(pt, 12)}`, cw: 500, ch: 500, draw: (p: Pen) => fx(p, "debris", pt, 2), x: 6.5, y: -0.2, z: 7, w: 0.6, h: 0.6, flat: false });
        }
      } else {
        // P5v4 S16 K3 (f1480-1556): ARCHAEOLOGIST BRUSH — berlutut (sit) di tepi
        // galian + reach + sikat kecil, membersihkan dinding yang muncul.
        // Tangan MENURUN (reachK 0->1, f1480-1510) lalu MENYIKAT bolak-balik
        // (sweepK ±0.3, f1510+) + debu cetakan MEMUDAR saat disikat (world.ts).
        const rk = kCurve(f - 1480);
        const sweep = f >= 1510 ? 0.3 * Math.sin((f - 1510) * 0.3) : 0;
        put({ i: 31, o: ARCHAEOLOGIST, okey: "arch" }, 6.2, 0, 7.3, { mode: "sit", expr: "neutral", reach: true, reachK: rk, sweepK: sweep, prop: "brush", mouthK: mouthKAt(f) }, 1.2, // R3c: neutral (R3b stern = mata setengah tertutup, terbaca mengantuk) // R3 BOT TELE: brush (5.5,8)->(6.2,7.3) WAJIB; R3: mata TERBUKA takjub
          { dx: -0.7, dz: -0.7 }); // P5v4 R2: K3 kamera PINDAH ke BARAT (1,3,8) — hadap TIMUR (dx 0.97, R1) = punggung ke kamera (c=-0,97 → SIDE, reach/sweep TIDAK ter-render). Kini hadap BARAT-LAUT (ke dinding barat galian + kamera, c≈0,7 = FRONT) — reach/sweep/mouthK ter-render; sikat menjangkau dinding barat, bukan ke arah kamera penuh (pelajaran S11).
      }
      // R5: 3 penggali lain di galian (beat kit dig/brush — dulu beat ada tapi
      // tidak pernah di-put, tidak terrender di R4).
      put({ i: 32, o: ROMAN[0], okey: "d32" }, 2.5, 0, 8.5, { mode: "stand", expr: "neutral", prop: ["pick", 0.5 + 0.5 * Math.sin((f - 1427) * 0.25)] }, 1.2, { dx: 0, dz: 1 });
      put({ i: 33, o: ROMAN[2], okey: "d33" }, 8.5, 0, 8.5, { mode: "stand", expr: "neutral", prop: ["pick", 0.5 + 0.5 * Math.sin((f - 1427) * 0.25 + 1.1)] }, 1.2, { dx: 0, dz: 1 });
      put({ i: 34, o: ROMAN[4], okey: "d34" }, 2.0, 0, 5.0, { mode: "stand", expr: "neutral", prop: ["pick", 0.5 + 0.5 * Math.sin((f - 1427) * 0.25 + 2.2)] }, 1.2, { dx: 0, dz: 1 });
      // R5 crosser: penggali melintas (f1440-1485).
      if (f >= 1440 && f < 1485) put({ i: 35, o: ROMAN[0], okey: "xd35" }, 1.5, 0, 7.5, { mode: "stand", expr: "neutral" }, 1.2,
        { dx: 1, dz: 0, so: { mode: "march", phase: t * 1.8, stride: 1.0 } });
      break;
    }
    case 17:
    case 18: {
      // Shot 9 (Fiorelli 1863, f1556-1792): P5v3 — TUANG plester + CETAKAN TERANGKAT.
      // Bread callback v2 (roti gosong) DIGANTI — narasi Baris 9 "menuang plester"
      // (P1 literal). S9a (f1556-1674): Fiorelli di tepi selatan galian (8.9,11),
      // menghadap utara (ke galian + kamera — front, jug ter-render), menuang
      // plester dari bejana (prop jug) ke rongga — bejana MIRING (liftK 0.3->0.6 +
      // tilt 10->22) + stream putih TUMBUH + kolam plester mengisi rongga (world.ts).
      // P5v4 R2: Fiorelli (8,11)->(8.9,11) SELURUH S17+S18 — NDC: jug tangan kiri
      // (~0,9 m barat badan) jatuh tepat di atas stream top (8,1.5,10.3); di
      // (8,11) jug di 97-100%W (tepi/out) vs stream 56%W = celah 35%W.
      // R5fix2 (butir 1): R2 SALAH — pourDown pakai shR (tangan KANAN), jadi kendi
      // jatuh TIMUR badan (bukan barat): di (8,9,11) kendi di ~9,34 vs stream 8 =
      // celah 1,2 m (f1660). Kini (8,0,10,9) menghadap barat-laut: kendi ~8,44 vs
      // stream 8,3 = celah 0,14 m (kendi di atas kepala stream); S18 ikut pindah
      // (lompat 0,9 m di cut f1674, kamera juga cut).
      // R5fix3: fix2 SALAH LAGI — celah 0,14 m itu ANGKA DUNIA, bukan layar.
      // Frame f1660 membuktikan: kendi di ~91%W, puncak stream di ~52%W =
      // celah ~30%W (kamera S17b tinggi/menukik memperkuat selisih z 0,8 m).
      // Perbaikan DUNIA tidak pernah memperbaiki LAYAR (Tahap 0.5). Kini
      // DIHITUNG DARI LAYAR (ray-cast tiga.js /tmp/proj17b.mjs): Fiorelli
      // (8.6,10.65) + stream (8.04,11.11) — puncak stream TEPAT di bibir
      // kendi dalam frame S17b; stream SAJA tidak cukup (kolam jatuh di luar
      // galian z=10.83), jadi Fiorelli ikut geser (dx+0,6, dz-0,25; kaki
      // tetap di rumput selatan rim). S18 ikut pindah (tanpa lompat).
      // liftK 0,3+0,5·tiltK -> 0,3+0,3·tiltK (jug di tinggi dada ~1,5 m = ujung
      // atas stream; liftK 0,8 lama menaruh jug di telinga).
      // S9b (f1674-1792): cetakan NAIK keluar dari rongga (world.ts) + Fiorelli
      // menjangkau + mengangkat (liftK) — wajah muncul kembali; ekspresi
      // "smile_closed" (takjub yang khidmat, bukan grin — P6).
      if (f < 1674) {
        const tiltK = prog(f, 1556, 1620);
        // R5 P-D2: liftK 0.45+0.45 -> 0.35+0.35 (kendi lebih rendah; driver cap
        // 0.80 — mulut jug turun bertemu puncak stream y 1.60).
        put({ i: 31, o: FIORELLI, okey: "fiorelli" }, 8.6, 0, 10.65, { mode: "stand", expr: "shock", prop: "jug", liftK: 0.35 + 0.35 * tiltK, tilt: 10 + 12 * tiltK, headTilt: 8 * tiltK, mouthK: mouthKAt(f) }, 1.2, // R3b ledger A2: shock/kagum mata terbuka (R3 stern = mengantuk)
          { dx: -0.5, dz: -0.86 }); // R5fix3: (8.0,10.9)->(8.6,10.65) — kendi ke atas stream DALAM FRAME S17b (dx+0.6 timur = bibir kendi geser kiri layar ~18%W, dz-0.25 = kaki tetap di rumput selatan rim z=10.6); S18 ikut pindah (tanpa lompat di cut f1674)
      } else {
        const lk = kCurve(f - 1674);
        put({ i: 31, o: FIORELLI, okey: "fiorelli" }, 8.6, 0, 10.65, { mode: "stand", expr: lk > 0.5 ? "shock" : "stern", reach: true, reachK: kCurve(f - 1674), liftK: lk, headTilt: -8 * lk, mouthK: mouthKAt(f) }, 1.2, // R3: takjub khidmat (R2 senyum puas = nada salah untuk reveal korban) | R5fix3: (8.0,10.9)->(8.6,10.65) — ikut S17 (tanpa lompat di cut f1674)
          { dx: -0.5, dz: -0.86 });
      }
      // R5 crosser: penggali melintas di galian.
      if (id === 17 && f >= 1570 && f < 1610) put({ i: 32, o: ROMAN[0], okey: "xd32" }, 3, 0, 5, { mode: "stand", expr: "neutral" }, 1.2,
        { dx: 1, dz: 0, so: { mode: "march", phase: t * 1.8, stride: 1.0 } });
      if (id === 18 && f >= 1700 && f < 1735) put({ i: 32, o: ROMAN[0], okey: "xd32" }, 4, 0, 6, { mode: "stand", expr: "neutral" }, 1.2,
        { dx: 1, dz: 0, so: { mode: "march", phase: t * 1.8, stride: 1.0 } });
      break;
    }
    case 19: {
      // P5v4 S19 (f1792-1892): VISITOR POINT ke Vesuvius (pengunjung menunjuk,
      // anak menunjuk mosaik) -> K2 CU: pengunjung MENGANGKAT shard/fresko
      // (liftK) + menoleh ke kamera. Twist tenang: smile_closed, bukan grin lebar.
      if (f < 1850) {
        const pk = kCurve(f - 1792);
        put({ i: 41, o: VISITOR, okey: "visitor" }, 0, 0, 10, { mode: "stand", expr: pk > 0.5 ? "stern" : "neutral", point: true, pointK: pk, headTilt: -12 * pk, mouthK: mouthKAt(f) }, 1); // R3: serius (R2 senyum = nada pemandu wisata, bukan horor); P5v3: "grin" -> "smile_closed" (takjub, bukan senyum lebar — P6)
        const wk = kCurve(f - 1800);
        // R5fix1: kid expr "smile" -> "neutral" — beat w42 kini serious/sad
        // (driver meng-override per beat); "smile" di cast adalah sumber kedua
        // senyum di f1824/f1840 (beat "membunuh"). S20 TIDAK diubah (menunggu
        // keputusan koordinator soal senyum penutup).
        put({ i: 42, o: KID, okey: "kid" }, 1.5, 0, 12, { mode: "stand", expr: "neutral", wave: 0.5 + 0.5 * Math.sin(t * 6), waveK: wk }, 0.72); // P5v3: "laugh" -> "smile" (P6) — R5fix1: "smile" -> "neutral"
      } else {
        const lk = kCurve(f - 1850);
        put({ i: 41, o: VISITOR, okey: "visitor" }, 0, 0, 10, { mode: "stand", expr: "stern", prop: "shard", liftK: lk, headTilt: -8 * lk, mouthK: mouthKAt(f) }, 1); // R3: serius saat angkat fresko
        put({ i: 42, o: KID, okey: "kid" }, 1.5, 0, 12, { mode: "stand", expr: "neutral", point: true, pointK: kCurve(f - 1850) }, 0.72); // R5fix1: "smile" -> "neutral" (sama — beat "membunuh") — R5fix2f DIBATALKAN: z=10 di S19b justru sembunyikan kaki di balik platform (hanya kepala+badan di atas tepi); z=12 kaki terpotong tepi bawah frame (CU, LOLOS-LEMAH) LEBIH BAIK daripada tersembunyi di balik dinding.
      }
      // R5 crosser: turis (anak) melintas (f1800-1845).
      if (f >= 1800 && f < 1845) put({ i: 43, o: KID, okey: "xt43" }, -3, 0, 12, { mode: "stand", expr: "neutral" }, 0.72,
        { dx: 1, dz: 0, so: { mode: "march", phase: t * 1.8, stride: 0.8 } });
      break;
    }
    case 20: {
      // P5v4 S20 (f1892-2025): outro senyap — PENGUNJUNG + ANAK BERJALAN di
      // jalan reruntuhan (march, beriringan) -> AKHIR: berhenti + menoleh ke
      // Vesuvius + melambaikan tangan pelan (waveK kecil, perpisahan tenang).
      const wk = kCurve(f - 2000);
      const z = 10; // R4: z dari pustaka worldX (bukan prog) — jalan 0.83 m/dtk f1892-2000
      put({ i: 41, o: VISITOR, okey: "visitor" }, 0, 0, z, { mode: "stand", expr: "neutral", wave: wk > 0 ? 0.5 + 0.5 * Math.sin(t * 4) : 0, waveK: wk, headTilt: -6 * wk }, 1, // R3: perpisahan tenang tanpa senyum (outro khidmat)
        { dx: 0, dz: 1, so: { mode: "march", phase: t * 1.8, stride: 1.0 } });
      put({ i: 42, o: KID, okey: "kid" }, 1.5, 0, z, { mode: "stand", expr: "smile", wave: wk > 0 ? 0.5 + 0.5 * Math.sin(t * 4) : 0, waveK: wk }, 0.72,
        { dx: 0, dz: 1, so: { mode: "march", phase: t * 1.8 + 0.5, stride: 0.8 } });
      // R5 crosser: turis (anak) melintas (f1900-1945).
      if (f >= 1900 && f < 1945) put({ i: 43, o: KID, okey: "xt43" }, -3, 0, 12, { mode: "stand", expr: "neutral" }, 0.72,
        { dx: 1, dz: 0, so: { mode: "march", phase: t * 1.8, stride: 0.8 } });
      break;
    }
  }
  return out;
};
