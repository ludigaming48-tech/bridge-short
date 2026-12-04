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
// di S4c/S5b/S6/S7/S8/S9/S10 diganti "stern"/"pained"/"sad"/"smile_closed"/"smile".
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
import { Pen, bodyFront, bodySide, townsfolk, KID, fxContact, fxPuff, Outfit, Expr, FrontOpts, SideOpts } from "../bridge/toon";
import { Pool, Actor, Fx, type Place, type FxPlace, type Stage, type CamInfo } from "../bridge/cast";
import { FPS, SHOTS } from "./story";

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
const ROMAN = [0, 1, 2, 3, 4, 5].map((v) => ({ ...townsfolk(v), hat: "hair" as const, hair: "#3a2a1a" }));
const PLINY = { ...townsfolk(1), hat: "hair" as const, hair: "#2a2018" }; // 17, dark hair, pale tunic
const PLINY_ELDER = { ...townsfolk(0), hat: "hair" as const, hair: "#c8c8c8", moustache: "#c8c8c8", jacket: "#1e3a5f", dress: "#1e3a5f" }; // P5v3: Plinius Tua (S6, di kapal) — rambut putih + janggut + jubah biru gelap; beda dari Pliny (merah/muda) + Titus (kuning/putih), Character Bible v3
const TITUS = { ...townsfolk(3), hat: "cap" as const, cap: "#efe8d8" }; // baker: pale cap, ochre tunic
const ARCHAEOLOGIST = { ...townsfolk(0), hat: "cap" as const, cap: "#f5f0e6" }; // 1863 dig, white cap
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
    const view = viewOf(cam, x, z, dx, dz);
    out.places.push(person(cam, who, x, y, z, view, fo, so, scale));
    blob(out, x, y, z, scale);
  };
  switch (id) {
    case 1: {
      // P5v4 S1 (f0-76): TITUS PULL — profile, menarik peel berisi roti keluar
      // dari oven. Berdiri di selatan mulut oven (-7,14.5), hadap utara (-z) ke
      // oven; kamera dari timur (story S1a) -> profile hadap kanan-layar, tangan
      // push ke arah oven/peel. pose 1->0 = tangan mulai TERENTANG (di dalam
      // oven) lalu MENARIK (peel keluar).
      const k = f / 76;
      put({ i: 11, o: TITUS, okey: "titus" }, -7, 0, 14.5, { mode: "stand", expr: k > 0.5 ? "grin" : "neutral", headTilt: -8 * sm(k) }, 1.5,
        { dx: 0, dz: -1, so: { mode: "push", pose: 1 - k, phase: 0 } });
      break;
    }
    case 2: {
      // P5v4 S2 (f76-167): TITUS SERVE — front, menyodorkan roti segar ke
      // pelanggan. Tangan kanan (prop loaf) di 1.6*T.a setinggi dada; pelanggan
      // reach menerima. Two-shot rapat (Titus -2, pelanggan 0) — kamera S2a di
      // tengah keduanya. Pelanggan MERAIH (reachK 0->1, f90-140 — geser dari
      // f80-130 v3) + roti terangkat sedikit ke arahnya (liftK 0.36->0.56) +
      // keduanya neutral->grin saat tangan bertemu.
      const rk = prog(f, 90, 140);
      const lk = 0.36 + 0.2 * prog(f, 90, 167);
      put({ i: 11, o: TITUS, okey: "titus" }, -2, 0, 14.5, { mode: "stand", expr: "grin", prop: "loaf", liftK: lk, headTilt: -5 * prog(f, 90, 167) }, 1.5);
      put({ i: 12, o: ROMAN[0], okey: "r0" }, 0, 0, 14, { mode: "stand", expr: rk > 0.6 ? "grin" : "neutral", reach: true, reachK: rk, headTilt: 8 * rk });
      // P5v3 (S1 hook: kota ramai vs gunung tenang): satu warga berjalan di latar
      // (march, ke barat) — jalanan terasa sibuk, bukan hanya two-shot.
      put({ i: 14, o: ROMAN[3], okey: "r3" }, 4 - 2 * prog(f, 76, 167), 0, 17, { mode: "stand" }, 1,
        { dx: -1, dz: 0, so: { mode: "march", phase: t * 1.8, stride: 1.0 } });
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
      const sk = prog(f, 167, 230);
      put({ i: 11, o: TITUS, okey: "titus" }, -2, 0, 10, { mode: "stand", expr: sk > 0.5 ? "shock" : "neutral", shield: true, shieldK: sk, headTilt: -20 * sk }, 1.5);
      put({ i: 12, o: ROMAN[1], okey: "r1" }, 3, 0, 12, { mode: "stand", expr: sk > 0.6 ? "shock" : "nervous", shield: true, shieldK: prog(f, 180, 240), headTilt: -18 * prog(f, 180, 240) }, 1,
        { dx: -0.6, dz: 0.8 });
      put({ i: 13, o: ROMAN[4], okey: "r4" }, -5, 0, 14, { mode: "stand", expr: "nervous", shield: true, shieldK: prog(f, 190, 250), headTilt: -15 * prog(f, 190, 250) }, 1,
        { dx: 0.6, dz: 0.8 });
      // P5v4 S4 (id 4): 1 warga BERLARI melintasi frame kiri->kanan (march cepat)
      // — shot wide gunung tidak boleh hanya gunung (pelajaran #7 v2).
      if (id === 4)
        put({ i: 15, o: ROMAN[2], okey: "r2run" }, -6 + 12 * prog(f, 300, 400), 0, 13, { mode: "stand", expr: "nervous" }, 1,
          { dx: 1, dz: 0, so: { mode: "march", phase: t * 2.6, stride: 1.4 } });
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
      const ck = prog(f, 415, 480);
      const crouch = 12 + 6 * prog(f, 480, 621);
      put({ i: 11, o: TITUS, okey: "titus" }, 2, 0, 8, { mode: "stand", expr: ck > 0.5 ? "shock" : "nervous", cover: true, coverK: ck, tilt: crouch, headTilt: 10 * ck }, 1.5);
      // P5v3 (S3b, atap runtuh): ROMAN[2] MENGHINDAR saat balok ke-2 jatuh (f555) —
      // langkah cepat ke barat-daya (x 5->3.5, z 10->13) selama f540-570 + tetap cover.
      const dodge = prog(f, 540, 570);
      put({ i: 12, o: ROMAN[2], okey: "r2" }, 5 - 1.5 * dodge, 0, 10 + 3 * dodge, { mode: "stand", expr: "nervous", cover: true, coverK: prog(f, 430, 495), tilt: 10 + 4 * prog(f, 495, 621), headTilt: 8 * prog(f, 430, 495) });
      put({ i: 13, o: ROMAN[5], okey: "r5" }, -1, 0, 11, { mode: "stand", expr: ck > 0.6 ? "shock" : "nervous", cover: true, coverK: prog(f, 425, 490), tilt: 14 + 4 * prog(f, 490, 621), headTilt: 8 * prog(f, 425, 490) }, 1,
        { dx: 0.8, dz: 0.6 }); // P5v2: hadap kamera (tenggara) — tanpa ini ia flip ke SIDE di S3b (kamera timur, c=0.45) dan coverK tidak ter-render.
      for (let i = 0; i < 3; i++)
        out.fx.push({ key: `pumice|3|${i}`, cw: 64, ch: 64, draw: (p: Pen) => fxPuff(p, t + i, "216,203,176"), x: -2 + i * 3.4, y: 2.6 + hh(i, 3) * 1.4, z: 8 + hh(i, 7) * 4, w: 0.28 + hh(i, 5) * 0.16, h: 0.28 + hh(i, 5) * 0.16, flat: false });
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
        const tk = prog(f, 621, 660);
        put({ i: 11, o: TITUS, okey: "titus" }, -7, 0, 14, { mode: "stand", expr: tk > 0.6 ? "shock" : "nervous", torn: true, tornK: tk, headTilt: 10 - 20 * prog(f, 655, 683) }, 1.5);
      } else if (f < 745) {
        // S4b (f683-745): TITUS RUN — profile TRACKING low, lari ke selatan (+z)
        // menjauhi Vesuvius. Kamera ikut bergerak (story S4b tracking).
        // P5v3 H1: klip lari SESUNGGUHNYA — mode "run" (bodySide, toon.ts):
        // flight phase (kedua kaki lepas tanah) + lean 12° sustained + lengan
        // memompa (pumpArm ±45°, siku tekuk). BUKAN lagi march dipercepat (v2).
        // z mulai 8 di f683 (t=22.767) — lari 1.8 m/s; phase t*2.4, stride 1.5.
        // P5v2: lari SUDAH gerak (march + z + tracking) — tambah nervous->shock
        // di tengah lari (f714, saat surge menyusul).
        const z = 8 + (t - 22.767) * 1.8;
        put({ i: 11, o: TITUS, okey: "titus" }, -1.5, 0, z, { mode: "stand", expr: f > 714 ? "shock" : "nervous", tilt: 12 }, 1.5,
          { dx: 0, dz: 1, so: { mode: "run", phase: t * 2.4, stride: 1.5, stomp: 1.2 } });
        for (let i = 0; i < 2; i++)
          out.fx.push({ key: `ashfly|4|${i}`, cw: 64, ch: 64, draw: (p: Pen) => fxPuff(p, t + i, "200,188,158"), x: -2.5 + i * 2, y: 1.2 + hh(i, 11) * 1.0, z: z + 1 + hh(i, 13) * 2, w: 0.22, h: 0.22, flat: false });
      } else {
        // S4c (f745-806): TITUS RESCUE — membungkuk (tilt 18 derajat) + reach ke
        // wanita yang jatuh; tangan kanan menyentuh tangan wanita (KONTAK).
        // Wanita mode fall, lengan terangkat ke atas menyambut tangannya.
        // P5v2: tangan MENURUN ke tangan wanita (reachK 0->1, f745-782) + badan
        // makin membungkuk (tilt 18->28) -> setelah KONTAK (f782) ia MENARIK wanita
        // ke arah aman (wanita bergeser 0.4/0.7 m ke Titus, tilt Titus 28->22 =
        // mengangkat) + keduanya nervous/shock->relief.
        const rk = prog(f, 745, 782);
        const haul = prog(f, 782, 806);
        const bend = 18 + 10 * rk - 6 * haul;
        put({ i: 11, o: TITUS, okey: "titus" }, -1.5, 0, 10, { mode: "stand", expr: rk > 0.7 ? "smile_closed" : "nervous", reach: true, reachK: rk, tilt: bend, headTilt: 10 * rk }, 1.5);
        put({ i: 12, o: ROMAN[2], okey: "r2" }, -0.7 - 0.4 * haul, 0, 11.5 - 0.7 * haul, { mode: "fall", expr: rk > 0.7 ? "smile_closed" : "shock", headTilt: 15 * rk });
      }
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
      // f883-920) + shock->pained — BUKAN pose statis. Pliny pindah ke (-4,98)
      // (BARAT meja — cast.ts; v2 (-2,98) = tepat di sumbu meja, meja mendominasi
      // tengah frame + menutupi kapal). Kamera S5b MENDEKAT (story.ts):
      // Pliny ≥30% (v1 23-25% = terlalu kecil, "cuman di zoom" kota).
      // P6 V2: lambaian BUKAN lambaian ceria — ini sinyal putus asa ke kapal
      // penyelamat (pamannya berlayar ke bahaya); ekspresi "pained", BUKAN "grin".
      if (f < 883) {
        const pk = prog(f, 806, 850);
        put({ i: 21, o: PLINY, okey: "pliny" }, -4, 0, 98, { mode: "stand", expr: pk > 0.5 ? "shock" : "neutral", point: true, pointK: pk, headTilt: -15 * pk }, 1.2);
      } else {
        const wk = prog(f, 883, 920);
        put({ i: 21, o: PLINY, okey: "pliny" }, -4, 0, 98, { mode: "stand", expr: wk > 0.6 ? "pained" : "shock", wave: 0.5 + 0.5 * Math.sin(t * 6), waveK: wk, headTilt: -8 * wk }, 1.2);
      }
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
      const shipZ = 62 - (t - 26.865) * 0.55; // P5v3 ronde-3: kapal pindah ke z=62 (was 86) — lambung kini lewat DI ATAS rail teras dari kamera S5a/S5b (yang dinaikkan ke y=3.0), bukan terhalang.
      const shipY = -0.2 + 0.12 * Math.sin(t * 1.1) + 0.95; // geladak kapal (lambung atas)
      put({ i: 22, o: PLINY_ELDER, okey: "elder" }, 1, shipY, shipZ, { mode: "stand", expr: "stern" }, 1.2,
        { dx: 0, dz: -1 });
      if (f < 1030) {
        const down = prog(f, 959, 1000);
        const sweep = f >= 1000 ? 0.22 * Math.sin((f - 1000) * 0.35) : 0;
        put({ i: 21, o: PLINY, okey: "pliny" }, -2, 0, 98, { mode: "stand", expr: "stern", reach: true, reachK: down, sweepK: sweep, prop: "quill", tilt: 15, headTilt: 12 * down }, 1.2);
      } else if (f < 1100) {
        const sweep = 0.22 * Math.sin((f - 1000) * 0.35);
        put({ i: 21, o: PLINY, okey: "pliny" }, -2, 0, 98, { mode: "stand", expr: "stern", reach: true, reachK: 1, sweepK: sweep, prop: "quill", tilt: 15, headTilt: 12 }, 1.2,
          { dx: 0, dz: -1 });
      } else {
        // P5v3 ronde-3: reach DIHAPUS dari S6c — toon.ts bodyFront memeriksa
        // reach DULU (if/else-if), jadi selama reach:true, cabang shield TIDAK
        // pernah jalan: lengan tetap merentang ke meja, isyarat baru (menengadah
        // + melindungi mata) tak pernah muncul (GAGAL f1130). Kini hanya shield:
        // tangan kanan NAIK ke dahi (shieldK 0->1) + kepala mendongak (headTilt
        // 12 -> -15) + ekspresi "sad" = isyarat baru + ekspresi baru (pola
        // referensi: kembali ke wajah HARUS bawa yang baru).
        const up = prog(f, 1100, 1140);
        const sk = prog(f, 1100, 1140);
        put({ i: 21, o: PLINY, okey: "pliny" }, -2, 0, 98, { mode: "stand", expr: "sad", shield: true, shieldK: sk, prop: "quill", tilt: 15 - 10 * up, headTilt: 12 - 27 * up }, 1.2); // P5v3 H3: "pained" -> "sad" (muram — pamannya baru tewas)
      }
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
      put({ i: 31, o: ARCHAEOLOGIST, okey: "arch" }, 0.8, 0, -11, { mode: "stand", expr: prog(f, 1220, 1270) > 0.5 ? "sad" : "neutral" }, 1.2,
        { dx: -0.3, dz: -1, so: { mode: "push", pose: pk, phase: 0 } }); // P5v3 H3: "grin" -> "sad" (menelusuri kota yang terkubur = solemn/muram, P6)
      break;
    }
    case 14: {
      // P5v4 S14 (f1270-1350): arkeolog BERLUTUT + menyikat abu dari cetakan
      // terbaring (sosok putih, sopan) — cetakan terungkap sedikit demi sedikit
      // = prop berubah keadaan. Ekspresi sad solemn -> netral muram. P6: tanpa senyum.
      const rk = prog(f, 1270, 1310);
      const sweep = f >= 1310 ? 0.3 * Math.sin((f - 1310) * 0.3) : 0;
      put({ i: 31, o: ARCHAEOLOGIST, okey: "arch" }, 0.8, 0, -11, { mode: "sit", expr: prog(f, 1310, 1350) > 0.5 ? "sad" : "neutral", reach: true, reachK: rk, sweepK: sweep, prop: "brush" }, 1.2,
        { dx: -0.3, dz: -1 });
      break;
    }
    case 15: {
      // P5v4 S15 (f1350-1427): TIMELAPSE — SATU-SATUNYA shot tanpa karakter
      // (2,56 dtk <= 4 dtk). Pengganti aksi: tumbuhan tumbuh + cahaya berubah +
      // marker garis waktu bergerak (world.ts). Sengaja kosong.
      break;
    }
    case 16: {
      if (f < 1480) {
        // P5v4 S16 K1/K2 (f1427-1480): ARCHAEOLOGIST DIG — ayun pickaxe (k 0..1
        // naik-turun) menggali timbunan abu. k bersiklus per-frame (periode ~25f).
        // Arkeolog di (4.0,6.5) = sisi BARAT galian — tidak menutupi papan situs
        // (5.5,5.0); kamera S16a menengahkan ia (v3 S8a 20,6-21,7% GAGAL A4).
        const k = 0.5 + 0.5 * Math.sin((f - 1427) * 0.25);
        put({ i: 31, o: ARCHAEOLOGIST, okey: "arch" }, 4.0, 0, 6.5, { mode: "stand", expr: f > 1470 ? "stern" : "neutral", prop: ["pick", k], tilt: 15 }, 1.2);
        for (const sf of [1435, 1460]) {
          const pt = (f - sf) / 18;
          if (pt >= 0 && pt <= 1)
            out.fx.push({ key: `digpuff|${sf}`, cw: 64, ch: 64, draw: (p: Pen) => fxPuff(p, pt, "200,188,158"), x: 6.5, y: -0.2, z: 7, w: 0.5, h: 0.5, flat: false });
        }
      } else {
        // P5v4 S16 K3 (f1480-1556): ARCHAEOLOGIST BRUSH — berlutut (sit) di tepi
        // galian + reach + sikat kecil, membersihkan dinding yang muncul.
        // Tangan MENURUN (reachK 0->1, f1480-1510) lalu MENYIKAT bolak-balik
        // (sweepK ±0.3, f1510+) + debu cetakan MEMUDAR saat disikat (world.ts).
        const rk = prog(f, 1480, 1510);
        const sweep = f >= 1510 ? 0.3 * Math.sin((f - 1510) * 0.3) : 0;
        put({ i: 31, o: ARCHAEOLOGIST, okey: "arch" }, 5.5, 0, 8, { mode: "sit", expr: prog(f, 1520, 1556) > 0.5 ? "smile_closed" : "neutral", reach: true, reachK: rk, sweepK: sweep, prop: "brush" }, 1.2,
          { dx: 0.97, dz: 0.24 }); // P5v3: "smile" -> "smile_closed" (cetakan = jenazah, takjub yang khidmat, P6) // P5v2: hadap TIMUR (ke cetakan + kamera) — tanpa ini ia SIDE (kamera timur, hadap selatan c=0.24) dan reachK/sweepK/brush TIDAK ter-render (bodySide, SideOpts kosong = statis).
      }
      break;
    }
    case 17:
    case 18: {
      // Shot 9 (Fiorelli 1863, f1556-1792): P5v3 — TUANG plester + CETAKAN TERANGKAT.
      // Bread callback v2 (roti gosong) DIGANTI — narasi Baris 9 "menuang plester"
      // (P1 literal). S9a (f1556-1674): Fiorelli di tepi selatan galian (8,11),
      // menghadap utara (ke galian + kamera — front, jug ter-render), menuang
      // plester dari bejana (prop jug) ke rongga — bejana MIRING (liftK 0.3->0.8 +
      // tilt 10->22) + stream putih TUMBUH + kolam plester mengisi rongga (world.ts).
      // S9b (f1674-1792): cetakan NAIK keluar dari rongga (world.ts) + Fiorelli
      // menjangkau + mengangkat (liftK) — wajah muncul kembali; ekspresi
      // "smile_closed" (takjub yang khidmat, bukan grin — P6).
      if (f < 1674) {
        const tiltK = prog(f, 1556, 1620);
        put({ i: 31, o: ARCHAEOLOGIST, okey: "arch" }, 8, 0, 11, { mode: "stand", expr: "stern", prop: "jug", liftK: 0.3 + 0.5 * tiltK, tilt: 10 + 12 * tiltK, headTilt: 8 * tiltK }, 1.2,
          { dx: 0, dz: -1 });
      } else {
        const lk = prog(f, 1674, 1720);
        put({ i: 31, o: ARCHAEOLOGIST, okey: "arch" }, 8, 0, 11, { mode: "stand", expr: lk > 0.5 ? "smile_closed" : "stern", reach: true, reachK: prog(f, 1674, 1700), liftK: lk, headTilt: -8 * lk }, 1.2,
          { dx: 0, dz: -1 });
      }
      break;
    }
    case 19: {
      // P5v4 S19 (f1792-1892): VISITOR POINT ke Vesuvius (pengunjung menunjuk,
      // anak menunjuk mosaik) -> K2 CU: pengunjung MENGANGKAT shard/fresko
      // (liftK) + menoleh ke kamera. Twist tenang: smile_closed, bukan grin lebar.
      if (f < 1850) {
        const pk = prog(f, 1792, 1830);
        put({ i: 41, o: ROMAN[0], okey: "r0" }, 0, 0, 10, { mode: "stand", expr: pk > 0.5 ? "smile_closed" : "neutral", point: true, pointK: pk, headTilt: -12 * pk }); // P5v3: "grin" -> "smile_closed" (takjub, bukan senyum lebar — P6)
        const wk = prog(f, 1800, 1840);
        put({ i: 42, o: KID, okey: "kid" }, 1.5, 0, 10, { mode: "stand", expr: "smile", wave: 0.5 + 0.5 * Math.sin(t * 6), waveK: wk }, 0.72); // P5v3: "laugh" -> "smile" (P6)
      } else {
        const lk = prog(f, 1850, 1892);
        put({ i: 41, o: ROMAN[0], okey: "r0" }, 0, 0, 10, { mode: "stand", expr: "smile_closed", prop: "shard", liftK: lk, headTilt: -8 * lk });
        put({ i: 42, o: KID, okey: "kid" }, 1.5, 0, 10, { mode: "stand", expr: "smile", point: true, pointK: prog(f, 1850, 1892) }, 0.72);
      }
      break;
    }
    case 20: {
      // P5v4 S20 (f1892-2025): outro senyap — PENGUNJUNG + ANAK BERJALAN di
      // jalan reruntuhan (march, beriringan) -> AKHIR: berhenti + menoleh ke
      // Vesuvius + melambaikan tangan pelan (waveK kecil, perpisahan tenang).
      const wk = prog(f, 2000, 2025);
      const walk = prog(f, 1892, 2000);
      const z = 10 + 3 * walk;
      put({ i: 41, o: ROMAN[0], okey: "r0" }, 0, 0, z, { mode: "stand", expr: "smile_closed", wave: wk > 0 ? 0.5 + 0.5 * Math.sin(t * 4) : 0, waveK: wk, headTilt: -6 * wk }, 1,
        { dx: 0, dz: 1, so: { mode: "march", phase: t * 1.8, stride: 1.0 } });
      put({ i: 42, o: KID, okey: "kid" }, 1.5, 0, z, { mode: "stand", expr: "smile", wave: wk > 0 ? 0.5 + 0.5 * Math.sin(t * 4) : 0, waveK: wk }, 0.72,
        { dx: 0, dz: 1, so: { mode: "march", phase: t * 1.8 + 0.5, stride: 0.8 } });
      break;
    }
  }
  return out;
};
