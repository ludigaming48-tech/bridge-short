// Titanic cast v3 (NASKAH-07-TITANIC-V2.md + p7v3-shotlist-sutradara.md):
// flat 2D characters in the 3D Atlantic, reusing the bridge drawing kit
// (toon.ts) and sprite pool (bridge cast.ts Pool/Actor/Fx). 30 sub-shot:
// karakter sebagai PENGGERAK tiap beat (QA-P31 action >=50%, QA-P32 objek
// <=30%) — bukan pajangan di depan diagram. Gestur DISKRET (tunjuk, angkat,
// tarik, teriak, tuang) = kCurve (#4: wind-up 4f -> snap 5f -> overshoot 1,1
// -> settle 3f, berakhir HOLD). Aksi SIKLIS (dayung, timba, lambaian) =
// sinus (bukan kCurve — kCurve untuk gestur yang berakhir di HOLD, bukan
// gerakan berulang); ketukan telegraf = tapK (kCurve digeser 9f agar snap
// TEPAT di klik SFX). Mode run + carry (#10) dari toon.ts; putSide
// (bodySide row) untuk pendayung; deckPoint/shipLocal untuk kru di dek yang
// miring (listAt); MOUTH_KINDS: "grin" -> "frown" (H-V3-12 — tidak ada
// senyum di tragedi; v2: grin muncul S4 f682). Mouth cycle HANYA pengintai
// (narator di layar, S1/S3b/S4) — karakter lain pakai mulut ekspresi.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, townsfolk, KID, PARENT, fxContact, fxSplash, fxBurst, fx, fxSmear, kCurve, Outfit, Expr, FrontOpts, SideOpts, type MouthK } from "../bridge/toon";
import { Pool, Actor, Fx, lidAt, type Place, type FxPlace, type Stage, type CamInfo } from "../bridge/cast";
import { FPS, SHOTS, listAt, sinkAt, floodAt, spillAt, rocketAt, boatDriftAt, smooth, BREAK_T } from "./story";
import { WORDS_TITANIC_TIGOR } from "./words-titanic-v2"; // RETIME Tigor 5 Des 2026: timing kata VO final Tigor (words_est, 185 token)

export { Pool, Actor, Fx };
export type { Place, FxPlace, Stage, CamInfo };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
/** P0-2 (PANDUAN-MIRIP-REFERENSI §3.2): MOUTH CYCLE — mulut bersiklus 5–6
 * bentuk/detik saat VO aktif (putar mouth kinds tiap 6 frame mengikuti kata).
 * Kill-switch: MOUTH_CYCLE = false mematikan siklus (mulut = FACE[expr].mouth).
 * LINGKUP: HANYA pengintai (S1 + S3b + S4) — dia narator/pencerita di layar
 * (baris 1 + 4 narasi; VO #7 murni narasi, bukan dialog — tidak ada pembicara
 * di layar). Menerapkan siklus ke semua karakter akan menciptakan lip-sync
 * palsu. Kata AKTIF (t di dalam [s, e] sebuah kata): mulut bersiklus
 * ["o", "O", "dash", "frown", "wave"] tiap 6 frame; 2 frame terakhir tiap kata
 * + antar-kata = mulut ekspresi (bentuk akhir kata = mulut ekspresi).
 * Timing kata = WORDS_TITANIC_TIGOR (words_est_titanic_tigor.json — VO final
 * Tigor, 185 token; retime 5 Des 2026 — v2/Ardi sudah diganti, lihat
 * words-titanic-v2.ts).
 * Bila L menilai mulut bergerak tanpa dialog itu salah, matikan satu flag ini. */
export const MOUTH_CYCLE = true;
const MOUTH_KINDS: MouthK[] = ["o", "O", "dash", "frown", "wave"]; // H-V3-12: "grin" -> "frown" (v2: grin muncul S4 f682 saat tragedi)
const FACE_MOUTH: Partial<Record<Expr, MouthK>> = { neutral: "dash", shock: "O", nervous: "wave", sad: "frown", grin: "grin", laugh: "laugh" };
const mouthFor = (t: number, f: number, expr: Expr): MouthK | undefined => {
  if (!MOUTH_CYCLE) return undefined;
  const w = WORDS_TITANIC_TIGOR.find((x) => t >= x.s && t < x.e);
  if (!w) return undefined; // antar-kata: mulut ekspresi
  if (w.e - t < 2 / 30) return FACE_MOUTH[expr] ?? "dash"; // 2 frame terakhir kata: mulut ekspresi
  return MOUTH_KINDS[Math.floor(f / 6) % MOUTH_KINDS.length];
};
// Carpathia's deck in world coords: the ship (rotation.y 0.5) sails away in
// shot 10 (74.507-79.0 s, Tigor) — the same position formula as world.ts, so people
// stay ON the deck. (lx, lz) = spot on the deck in the ship's local frame.
const carpathiaAt = (t: number): [number, number] => {
  const u = smooth(Math.max(0, t - 74.507) / 4.493);
  return [-36 - 10 * u, -6 - 4 * u];
};
const onCarpathia = (t: number, lx: number, lz: number): [number, number] => {
  const [cx, cz] = carpathiaAt(t);
  const c = Math.cos(0.5), s = Math.sin(0.5);
  return [cx + lx * c + lz * s, cz - lx * s + lz * c];
};
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const CONTACT: [number, number, number] = [0.2, 0.21, 0.33];

const FOLK = [0, 1, 2, 3, 4, 5].map((v) => (v % 2 ? townsfolk(v) : { ...townsfolk(v), hat: "cap" as const, cap: "#d9a441" }));
const PASSENGER = [FOLK[0], FOLK[1], FOLK[2], FOLK[3]]; // Edwardian passengers, civilian clothes
const OFFICER = { ...townsfolk(1), hat: "cap" as const, cap: "#f5f0e6" }; // white cap
const LOOKOUT = { ...townsfolk(2), hat: "cap" as const, cap: "#3d414c" };
const OPERATOR = { ...townsfolk(3), hat: "cap" as const, cap: "#3d414c" }; // radio operator / submersible pilot
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts, scale = 1, mirror = false): Place => {
  const tmp = new THREE.Vector3();
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const f2: FrontOpts = { ...fo, seed: seedOf(who.i) };
  return {
    key: `F|${who.okey}|${fkey(f2)}`, x, y, z, scale, mirror,
    yaw: Math.atan2(cam.pos.x - x, cam.pos.z - z),
    draw: (p: Pen) => bodyFront(p, who.o, f2),
    size: [w, h, k],
  };
};
/** side-view person (bodySide) — pendayung (mode row). mirror membalik arah
 *  hadap profile di layar; dicek via stills (rower harus menghadap buritan). */
const personSide = (cam: CamInfo, who: Who, x: number, y: number, z: number, so: SideOpts, scale = 1, mirror = false): Place => {
  const tmp = new THREE.Vector3();
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const s2: SideOpts = { ...so, seed: seedOf(who.i) };
  return {
    key: `S|${who.okey}|${fkey(s2)}`, x, y, z, scale, mirror,
    yaw: Math.atan2(cam.pos.x - x, cam.pos.z - z),
    draw: (p: Pen) => bodySide(p, who.o, s2),
    size: [w, h, k],
  };
};
const blob = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  const cc = hexOf(CONTACT, 1);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p: Pen) => fxContact(p, cc), x, y: y + 0.022, z, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot: 0 });
};

/** tap telegraf (#4): wind-up 9f SEBELUM klik (tangan terangkat), snap TEPAT
 *  di klik SFX (kCurve(9) = 1,1 = tangan menekan kunci), lepas 0,25 dtk
 *  sesudahnya. kCurve mentah mulai di klik akan menaikkan tangan SESUDAH
 *  bunyi — salah urutan. */
const tapK = (t: number, tc: number): number => {
  const d = t - tc;
  if (d < -0.3 || d >= 0.3) return 0;
  const k = kCurve((d + 0.3) * FPS, 4, 5, 3);
  return d > 0 ? k * (1 - smooth(d / 0.25)) : k;
};

/** posisi lokal kapal (dek miring listAt + tenggelam sinkAt) -> dunia.
 *  Dipakai kru davit (dek miring 8° saat S6b) + penumpang naik sekoci. */
const shipLocal = (lx: number, ly: number, lz: number, t: number): [number, number, number] => {
  const a = (listAt(t) * Math.PI) / 180;
  const y = ly * Math.cos(a) - lz * Math.sin(a) - sinkAt(t);
  const z = ly * Math.sin(a) + lz * Math.cos(a);
  return [lx, y, z];
};
const deckPoint = (lx: number, lz: number, t: number): [number, number, number] => shipLocal(lx, 7.45, lz, t);

/** posisi sekoci 2 (drift boatDriftAt) + titik di sepanjang sumbunya
 *  (sumbu dunia (0.89, 0, 0.45) dari ry=1.1; along + = ke haluan). */
const boat2 = (t: number): [number, number] => {
  const d = boatDriftAt(t);
  return [4 - d * 0.7, 10 + d * 0.25];
};
const boatAxis = (bx: number, bz: number, along: number): [number, number] => [bx + 0.89 * along, bz + 0.45 * along];

/** everyone with a face in shot `id` at time t (t = seconds within the video) */
export const titanicStage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const f = Math.round(t * FPS);
  // P7 FIX1 (R1 verdict §8.4 — Z3): BLINK + IDLE. R1 membuktikan blink TIDAK
  // PERNAH sampai ke karakter Titanic (lidAt hanya dipakai column/sitters di
  // bridge/cast.ts; gate "BLINK ✓ ADA" salah untuk v3). Setiap put* kini
  // menyuntikkan blink per-karakter + osilasi headTilt mikro (±0,03 rad,
  // ~0,3 Hz — napas/oleng, bukan goyang) di ATAS headTilt yang caller passing.
  // Tanpa y-bob: kaki harus menapak (P28). Blink = lidAt(t, i) — 4-frame
  // (half/shut/shut/half), interval 0,5–2,3 dtk per karakter.
  const idleF = (who: Who, fo: FrontOpts): FrontOpts => ({
    ...fo,
    blink: fo.blink ?? lidAt(t, who.i),
    headTilt: (fo.headTilt ?? 0) + 0.03 * Math.sin(t * 1.8 + who.i * 1.7),
  });
  const idleS = (who: Who, so: SideOpts): SideOpts => ({ ...so, blink: so.blink ?? lidAt(t, who.i) });
  const put = (who: Who, x: number, y: number, z: number, fo: FrontOpts, scale = 1, mirror = false) => {
    out.places.push(person(cam, who, x, y, z, idleF(who, fo), scale, mirror));
    blob(out, x, y, z, scale);
  };
  // no contact blob: for people standing in a lifeboat or in the crow's nest,
  // a flat ground blob would float in mid-air
  const putAir = (who: Who, x: number, y: number, z: number, fo: FrontOpts, scale = 1, mirror = false) => {
    out.places.push(person(cam, who, x, y, z, idleF(who, fo), scale, mirror));
  };
  const putSide = (who: Who, x: number, y: number, z: number, so: SideOpts, scale = 1, mirror = false) => {
    out.places.push(personSide(cam, who, x, y, z, idleS(who, so), scale, mirror));
  };
  // the mast-top rides the ship's roll: rotate the nest position by listAt
  // P7 FIX1 (R1 verdict §8.1): the lookout NO LONGER stands on the mast axis.
  // R1 f26/f70-80/f160/f580/f720/f740-755: the mast split the face down the
  // middle from EVERY nest camera (face centre = mast axis). The lookout now
  // stands at the nest edge, offset (dx −0,5, dz −0,4) in the ship's frame,
  // rotated with the roll — feet stay on the 0,9-radius platform (r = 0,64)
  // and the bell rope (z −0,75) is within hand reach. Cameras S1a2/S1b/S3b/
  // S4a/S4a2 are re-aimed at the lookout–bell midpoint (story.ts).
  const nestPos = (t: number): [number, number, number] => {
    const a = (listAt(t) * Math.PI) / 180;
    const ca = Math.cos(a), sa = Math.sin(a);
    return [27 - 0.5, 21.5 * ca + 0.4 * sa, 21.5 * sa - 0.4 * ca];
  };
  switch (id) {
    case 1: { // HOOK: teleskop diangkat (S1a) -> memindai (S1a2) -> shield + shock (S1b)
      const [nx, ny, nz] = nestPos(t);
      const tele = kCurve(f - 8, 4, 5, 3); // angkat teleskop f8-20
      const teleK = f < 103 ? (f < 52 ? tele : 1) : Math.max(0, 1 - kCurve(f - 103, 4, 5, 3)); // S1b: teleskop diturunkan f103-115
      const scan = f < 52 ? 0 : Math.sin(((f - 52) / 51) * Math.PI) * 0.15; // S1a2: kepala menyapu kiri-kanan (look, normalized — TETAP kecil)
      const scanDeg = f < 52 ? 0 : Math.sin(((f - 52) / 51) * Math.PI) * 8; // P7 FIX9 (F7): headTilt DERAJAT — sapuan ±8° (dulu ±0,15° = tak terlihat)
      const sh = f < 103 ? 0 : kCurve(f - 113, 4, 5, 3); // S1b: shield naik f113-125
      const scanB = f < 125 ? 0 : 0.2 * Math.sin(((f - 125) / 89) * Math.PI * 2); // P7 FIX8 (B1): S1b HOLD f125-214 (shield+shock diam) — pengintai MEMINDAI laut (sapuan kepala ±0,2, 1 putaran penuh).
      const scanBDeg = f < 125 ? 0 : 8 * Math.sin(((f - 125) / 89) * Math.PI * 2); // P7 FIX9 (F7): headTilt DERAJAT — sapuan ±8° (dulu ±0,2° = tak terlihat)
      const sk = f < 103 ? 0 : smooth((f - 103) / 45); // S1b: neutral -> shock
      const expr1 = sk > 0.5 ? "shock" : sk > 0.15 ? "nervous" : "neutral";
      putAir({ i: 51, o: LOOKOUT, okey: "look" }, nx, ny, nz, {
        mode: "stand", prop: ["telescope", teleK], shield: sh > 0, shieldK: sh,
        headTilt: -0.2 + 0.2 * sk + scanDeg + scanBDeg, expr: expr1, look: 0.3 + scan + scanB,
        mouth: mouthFor(t, f, expr1),
      });
      break;
    }
    case 2: { // Southampton: naik gangplank (S2a) -> cek tiket (S2a2) -> melambai dari dermaga (S2b)
      if (f < 290) {
        // S2a: keluarga naik gangplank — masing-masing mulai 12f berselang, naik 50f
        // P7 FIX1 (R1 verdict §8.10): selang LAMA 0/20/40 — anak (off 40) di f250
        // masih di kaki gangplank (u<0), tak terlihat: hanya 2 orang di frame.
        // Selang 0/12/24: ketiganya di ramp bersama di f250 (u 0,72/0,48/0,24).
        const fam: [Who, number][] = [
          [{ i: 21, o: PASSENGER[0], okey: "p0" }, 0],
          [{ i: 22, o: PASSENGER[1], okey: "p1" }, 12],
          [{ i: 23, o: KID, okey: "kid" }, 24],
        ];
        for (const [who, off] of fam) {
          const u = clamp01((f - 214 - off) / 50);
          put(who, 2, 1.2 + 6.25 * u, 13 - 8.5 * u, { mode: "stroll", phase: (f / 30) * 0.9, headTilt: -0.1, expr: "smile" }, who.okey === "kid" ? 0.72 : 1);
        }
        // perwira di ujung gangplank menyambut (reach saat penumpang pertama tiba)
        put({ i: 31, o: OFFICER, okey: "off" }, 2, 7.45, 4.5, { mode: "stand", reach: true, reachK: kCurve(f - 250, 4, 5, 3), headTilt: -0.1, expr: "smile_closed" });
      } else if (f < 362) {
        // S2a2: CU tiket — perwira + penumpang, reach + letter + angguk
        const nod = 0.15 * smooth((f - 320) / 20);
        put({ i: 31, o: OFFICER, okey: "off" }, 2, 7.45, 4.5, { mode: "stand", reach: true, reachK: kCurve(f - 295, 4, 5, 3), headTilt: -0.1 + nod, expr: "smile_closed" });
        put({ i: 21, o: PASSENGER[0], okey: "p0" }, 2, 6.8, 5.5, { mode: "stand", prop: "letter", reach: true, reachK: kCurve(f - 300, 4, 5, 3), headTilt: 0.1, expr: "smile" });
      } else {
        // S2b: melambai dari dermaga (orbit mengelilingi [6,2.5,15.8] — kapal + asap di belakang); anak di atas peti dermaga (11,3.0,15) — peti di (11,15), puncak y=3,0 (world.ts; R1 anak di y=2,7 tanpa peti = melayang)
        const wavers: [Who, number, number, number, number, number][] = [
          [{ i: 21, o: PASSENGER[0], okey: "p0" }, 6, 1.2, 16, 0, 1],
          [{ i: 22, o: PASSENGER[1], okey: "p1" }, 10, 1.2, 16, 6, 1],
          [{ i: 23, o: KID, okey: "kid" }, 11, 3.0, 15, 12, 0.72],
          [{ i: 24, o: PASSENGER[3], okey: "p3" }, 12, 1.2, 16, 18, 1],
        ];
        for (const [who, x, y, z, dl, sc] of wavers) {
          const raise = kCurve(f - 362 - dl, 4, 5, 3); // lengan naik bergiliran
          put(who, x, y, z, {
            mode: "stand", wave: (0.5 + 0.5 * Math.sin(t * 8 + dl)) * raise,
            prop: who.okey === "kid" ? "letter" : undefined, // anak melambaikan sapu tangan putih (prop letter — fallback wave biasa bila tak terbaca di stills)
            headTilt: -0.15, expr: who.okey === "p3" ? "smile" : "laugh",
          }, sc);
        }
      }
      break;
    }
    case 3: { // radio room (S3a) -> pengintai CU memindai + menunjuk (S3b) -> ladang es (S3b2, tanpa orang)
      if (f < 546) {
        // S3a: operator mengetuk kunci sinkron 3 klik SFX (tapK: wind-up 9f sebelum klik, snap TEPAT di klik)
        let rk = 0;
        for (const tc of [15.921, 17.139, 17.969]) rk = Math.max(rk, tapK(t, tc));
        put({ i: 41, o: OPERATOR, okey: "op" }, -0.5, 0, -1.7, { mode: "stand", expr: t > 17.489 ? "nervous" : "stern", headTilt: -0.15, reach: true, reachK: rk });
        // utusan LARI masuk (run) membawa surat, menyerahkan ke operator f515-530
        if (f >= 470) {
          const u = smooth((f - 475) / 40);
          const mx = 3 + (-0.2 - 3) * u, mz = 3.5 + (-1.2 - 3.5) * u;
          const hand = kCurve(f - 515, 4, 5, 3) * (1 - smooth((f - 530) / 15)); // serahkan f515-527, tangan turun f530-545
          // P7 FIX1 (R1 verdict §8.6): surat LAMA lenyap tepat f530 (prop: f<530)
          // sementara tangan masih terulur — tangan kosong. Kini surat tetap di
          // tangan selama handover (hand>0,5, s.d. ~f537) lalu MENDARAT di meja
          // (radioDeskLetter di world.ts, muncul f>=538) — bukan lenyap.
          put({ i: 42, o: FOLK[5], okey: "msg" }, mx, 0, mz, {
            mode: "run", phase: (f / 30) * 0.75, prop: (f < 515 || hand > 0.5) ? "letter" : undefined,
            reach: hand > 0, reachK: hand, headTilt: -0.1, expr: "nervous",
          });
        }
        // keringat operator saat peringatan menumpuk (f500-546)
        if (f >= 500) {
          const st = (f - 500) / 46;
          out.fx.push({ key: `sweat3|${q(st, 30)}`, cw: 300, ch: 300, draw: (p: Pen) => fx(p, "sweat", st, 1), x: -0.5, y: 2.3, z: -1.7, w: 0.8, h: 0.8 });
        }
      } else if (f < 610) {
        // S3b: pengintai CU — teleskop di mata, memindai; f590 turunkan, f595 tunjuk ladang es
        // P7 FIX4 (S3b, staging-07 f580/f605): DULU prop teleskop + pointK
        // dipassing BERSAMAAN — rantai lengan toon.ts (`point || pointK !==
        // undefined` mendahului `Array.isArray(prop)`) membuat cabang POINT
        // menang SELALU (pointK=0 pun !== undefined), jadi lengan teleskop
        // tidak pernah naik ke mata; DAN prop-pass menggambar PALU untuk
        // "telescope" (cabang else generik). Hasil: pengintai memegang palu,
        // teropong tidak pernah ada, lengan menunjuk terbaca sebagai
        // "membunyikan lonceng". Kini DUA FASE YANG TIDAK TUMPANG TINDIH:
        // f546-594 = teleskop SAJA (tanpa pointK) → lengan + tabung teropong
        // render; f595-610 = menunjuk SAJA (tanpa prop) → lengan diagonal +
        // jari, tanpa palu. Gunung es-nya ada di S3b2 (whip f610) + di frame
        // point-lebar (kamera S3b-point, story.ts) — lihat F2-5 di bawah.
        const [nx, ny, nz] = nestPos(t);
        const scan = Math.sin(((f - 546) / 44) * Math.PI) * 0.25; // P7 FIX8 (B1): sapuan ±0,12->±0,25 (kepala ~30%H — sapuan lebih lebar = gerak lebih terbaca). (look, normalized — TETAP)
        const scanDeg = Math.sin(((f - 546) / 44) * Math.PI) * 8; // P7 FIX9 (F7): headTilt DERAJAT — sapuan ±8° (dulu ±0,25° = tak terlihat)
        if (f < 595) {
          const teleK = Math.max(0, 1 - kCurve(f - 590, 4, 5, 3));
          putAir({ i: 51, o: LOOKOUT, okey: "look" }, nx, ny, nz, {
            mode: "stand", prop: ["telescope", teleK],
            headTilt: -0.15 + scanDeg, expr: "neutral", look: 0.3 + scan,
            mouth: mouthFor(t, f, "neutral"),
          });
        } else {
          const pk = kCurve(f - 595, 4, 5, 3);
          const expr3 = pk > 0.5 ? "shock" : "neutral";
          putAir({ i: 51, o: LOOKOUT, okey: "look" }, nx, ny, nz, {
            mode: "stand", point: true, pointK: pk, pointDx: -0.5, // P7 FIX6 (f605): tangan menunjuk masuk ke tiang hitam (jari di balik tiang) — geser -0,5 T.a (~19u, ~95 px) ke kiri, ke atas lonceng kuning. Pull-back 0,75 m (fix5) terbukti tak bisa memisahkan tangan dari tiang (keduanya mengecil bersama); geser sudut lengan = jalan yang tersisa. Probe: f605.
            headTilt: -0.15 + scanDeg, expr: expr3, look: 0.3 + scan,
            mouth: mouthFor(t, f, expr3),
          });
        }
      }
      // S3b2 (f610-677): ladang es — tanpa orang (kamera whip ke es)
      break;
    }
    case 4: { // lonceng (S4a) -> teriak REACTION (S4a2) -> tabrakan (S4b)
      const [nx, ny, nz] = nestPos(t);
      if (f < 760) {
        // S4a: tarik tali lonceng (kCurve) + ekspresi neutral -> shock
        const pk = 0.5 + 0.5 * Math.sin((2 * Math.PI * (f - 687)) / 25); // P7 FIX9 (B1): tarik 3× (siklus 25f) — dulu 1 snap kCurve + HOLD 60f (diam).
        const sk = smooth((f - 677) / 60);
        const expr4 = sk > 0.5 ? "shock" : "neutral";
        putAir({ i: 51, o: LOOKOUT, okey: "look" }, nx, ny, nz, {
          mode: "stand", prop: ["rope", pk], headTilt: -0.2 - 0.15 * sk,
          expr: expr4, mouth: mouthFor(t, f, expr4),
        });
      } else if (f < 840) {
        // S4a2: REACTION SHOT — pengintai BERTERIAK (shock ekstrem, mulut "O",
        // mata melebar), lonceng besar di frame; tali masih di tangan
        const tremor = 3 * Math.sin(f * 1.9); // P7 FIX9 (F7): getar teriak ±3° (dulu ±0,04° = tak terlihat), ~3 Hz.
        const pk2 = 0.5 + 0.5 * Math.sin((2 * Math.PI * (f - 760)) / 40); // P7 FIX9 (B1): tarik terus 2× sambil teriak (siklus 40f) — dulu prop rope=1 (diam).
        putAir({ i: 51, o: LOOKOUT, okey: "look" }, nx, ny, nz, {
          mode: "stand", prop: ["rope", pk2], headTilt: -0.35 + tremor, expr: "shock", mouth: "O",
          look: 0.5 * Math.sin((2 * Math.PI * (f - 760)) / 40), // P7 FIX9 (B1): geleng kepala ±0,5 (normalized) sambil teriak. Probe f780/f800 — bila wajah keluar frame, turun ke ±0,3.
        });
      } else {
        // S4b: tabrakan — tangan ke wajah (shock) + smear (tubuh terlempar)
        putAir({ i: 51, o: LOOKOUT, okey: "look" }, nx, ny, nz, {
          mode: "stand", shield: true, shieldK: 1, headTilt: -0.3, expr: "shock", mouth: "O",
        });
        if (f < 845) {
          const sm = (f - 840) / 5;
          out.fx.push({ key: `smear4|${q(sm, 30)}`, cw: 500, ch: 200, draw: (p: Pen) => fxSmear(p, sm, [1, 0.3], 120), x: 27, y: 22.5, z: 0, w: 3, h: 1.2 });
        }
      }
      // splash di haluan saat impact (dipertahankan dari v2, f845-865)
      // P7 FIX1 (R1 verdict §8.9): splash 7x7->10x10 (dari kamera S4b 65 m,
      // 7 unit = ~12% H — terlalu kecil untuk "cipratan besar"). + burst
      // putih di pendaratan es (clink 28,814/29,514, x 28/30) — es jatuh
      // 1,0 kini terbaca mendarat, bukan lenyap.
      const u4 = clamp01((t - 28.014) / 1.4);
      if (u4 > 0 && u4 < 1) {
        out.fx.push({ key: `splash4|${q(u4, 30)}`, cw: 800, ch: 800, draw: (p: Pen) => fxSplash(p, q(u4, 30)), x: 29, y: 2.6, z: 6.5, w: 10, h: 10 });
      }
      for (const [tc, cx] of [[28.814, 28], [29.514, 30]] as const) {
        const ub = clamp01((t - tc) / 0.8);
        if (ub > 0 && ub < 1) {
          out.fx.push({ key: `iceburst4|${cx}|${q(ub, 30)}`, cw: 500, ch: 500, draw: (p: Pen) => fxBurst(p, q(ub, 30), "#eaf6ff", 8, 20, 90), x: cx, y: 8.3, z: 1.5, w: 4, h: 4 });
        }
      }
      break;
    }
    case 5: { // ruang mesin (S5a) -> model (S5b) -> air sel (S5b2water) -> wajah perwira-2 (S5b2face)
      if (f < 999) {
        // S5a: kru LARI ke tangga + kru menunjuk air naik; uap tungku + keringat
        // P7 FIX1 (R1 verdict §8.9): kru-1 LAMA lari ke (2,5, -2,5) — TEPAT di
        // tungku (3, -2,5), tertutup tungku di akhir lari; tangga di (2,5, -2,5)
        // juga terkubur di tungku. Tangga PINDAH ke x=0 (world.ts, di antara
        // tungku); kru-1 lari ke (0,5, -2,0) selama 80f (dulu 60f — di f940
        // sudah tiba & diam, terbaca berdiri). Kru-2 reach->POINT (pointK
        // terbaca ke arah tangga/air, bukan lengan menggantung ke bawah).
        const u = smooth((f - 890) / 80);
        put({ i: 61, o: FOLK[5], okey: "crew1" }, -2 + 2.5 * u, 0, 1.5 - 3.5 * u, {
          mode: "run", phase: (f / 30) * 0.75, headTilt: -0.1, expr: "shock",
        });
        const rk = kCurve(f - 910, 4, 5, 3);
        put({ i: 62, o: FOLK[2], okey: "crew2" }, -1, 0, 0.5, {
          mode: "stand", point: rk > 0, pointK: rk, headTilt: 0.25, expr: rk > 0.5 ? "shock" : "nervous",
        });
        // uap tungku (fxLines steam, intensitas 2) + keringat kru-2
        const st = (f - 890) / 109;
        out.fx.push({ key: `steam5|${q(st, 30)}`, cw: 300, ch: 400, draw: (p: Pen) => fx(p, "lines", st, 2, { lines: "steam" }), x: -3, y: 2.5, z: -2.5, w: 1.2, h: 1.6 });
        if (f >= 920) {
          const sw = (f - 920) / 40;
          out.fx.push({ key: `sweat5|${q(sw, 30)}`, cw: 300, ch: 300, draw: (p: Pen) => fx(p, "sweat", sw, 1), x: -1, y: 2.3, z: 0.5, w: 0.8, h: 0.8 });
        }
      } else if (f < 1066) {
        // S5b: perwira menunjuk sel banjir (mirror: menunjuk ke KIRI layar, ke arah sel)
        // P7 FIX2 (F2-9): PINDAH ke (−16,3, 0, 3,5) — posisi lama (−14, 0, 3,5)
        // menutupi teks plat "5 KOMPARTEMEN" (span x −16..−13) + kaki 27,2° di
        // luar frame bawah (probe). Kini di KIRI plat (teks utuh) + perwira ~27%H
        // (kamera F2-9). Mirror TETAP true (menunjuk sel banjir, kiri layar) —
        // arah tunjuk DIVERIFIKASI di staging f1030.
        const pk = 0.5 + 0.5 * Math.sin((2 * Math.PI * (f - 1010)) / 22); // P7 FIX9 (B1): jab BERULANG 3× (siklus 22f) — dulu 1 snap kCurve + HOLD 60f (diam).
        const pdx = 0.3 * Math.sin((2 * Math.PI * (f - 1010)) / 44); // P7 FIX9 (B1): tangan menyapu antar sel (siklus 44f).
        put({ i: 63, o: OFFICER, okey: "off5" }, -16.3, 0, 3.5, {
          mode: "stand", point: pk > 0, pointK: pk, pointDx: pdx, headTilt: -0.1,
          expr: pk > 0.5 ? "nervous" : "stern",
        }, 1, true);
        put({ i: 64, o: OFFICER, okey: "off5b" }, -18, 0, 3.5, {
          mode: "stand", point: true, pointK: kCurve(f - 1030, 4, 5, 3), headTilt: 0.1, expr: "stern", // P7 FIX9 (B1): perwira-2 IKUT menunjuk (telat 20f) — dulu statis. Mirror true (menunjuk KIRI, jauh dari plat). Probe M5 f1030.
        }, 1, true);
      } else if (f < 1100) {
        // S5b2water: CU air mengisi sel — tanpa orang
      } else {
        // S5b2face: wajah perwira-2 (stern -> nervous -> shock melihat air naik)
        const sk = smooth((f - 1100) / 33);
        const turn5 = 8 * Math.sin(((f - 1100) / 33) * Math.PI); // P7 FIX9 (F7): menoleh ±8° (1 siklus, ke air lalu kembali) — dulu ±0,2° = tak terlihat. (Desain §1 bilang "2 siklus" — 2 siklus dalam 33f = goyang 2 Hz, bukan "menoleh"; 1 siklus = menoleh, potongan bersih.)
        put({ i: 64, o: OFFICER, okey: "off5b" }, -18, 0, 3.5, {
          mode: "stand", headTilt: 0.1 + 0.1 * sk + turn5,
          expr: sk > 0.6 ? "shock" : sk > 0.25 ? "nervous" : "stern",
        });
      }
      break;
    }
    case 6: { // sekoci 2 (S6a) -> dek + davit (S6b)
      const [px, pz] = boat2(t);
      if (f < 1220) {
        // S6a: pendayung (profile row) + penimba (timba, siklus 45f) + anak di haluan
        // P7 FIX1 (R1 verdict §8.9): penyintas DULU di y=0,15 — bersembunyi di
        // balik bibir sekoci (gunwale) dari kamera S6a. Naik ke y=0,5 (duduk di
        // bangku/thwart, badan atas + dayung/ember terbaca di atas bibir).
        // P7 FIX4 (F2-10): klaim FIX1 TERBANTAH staging-07 f1175 — anak DUDUK
        // (mode "sit", skala 0,72) tetap tersembunyi: hanya kepala mengintip,
        // 0/3 aksi terbaca. Kini anak BERDIRI di haluan + tangan menaungi mata
        // (shield, menatap kapal yang tenggelam) — aksi primer yang terbaca
        // di atas gunwale dari kamera side-on baru (story.ts S6a).
        // P7 FIX5 (T1, D1 TERBUKTI probe f1175/f1185): anak di haluan +1,2/y=0,5
        // TIDAK PERNAH kelihatan — bukan bug render (anak TERBUKTI render di
        // f410 S2b) melainkan posisi: haluan naik + y rendah = tertutup
        // gunwale. Pindah ke TENGAH +0,5/y=0,9 (berdiri di bangku) — anak
        // TERBUKTI kelihatan f1175/f1185 (topi merah + jaket oranye + shield).
        // P7 FIX5 (T2, KOREKSI — perkiraan awal y=0,7 SALAH, terbukti sha256
        // f1156 byte-identik di 2 render): pendayung DUDUK (mode row =
        // seated) — di y=0,7 kepala hanya ~2,0 m, bahu ~1,6 m, gagang ~1,5 m,
        // SEMUANYA di bawah gunwale (~1,7 m) — dayung selalu tertutup
        // lambung. y 0,7 -> 1,1 (duduk di thwart; kepala ~2,4 m, bahu
        // ~1,9 m, gagang ~1,8 m — dayung di atas gunwale, terbukti f1156).
        const [rx, rz] = boatAxis(px, pz, 0);
        const [bx2, bz2] = boatAxis(px, pz, -1.2); // penimba di buritan
        const [kx, kz] = boatAxis(px, pz, 0.5); // P7 FIX5: haluan +1,2 -> tengah +0,5 (D1 terbukti)
        // P7 FIX5 (T2, revisi probe f1156 — dayung 0 px di 2 render):
        // pendayung DUDUK (mode row = seated, kepala ~2,0 m di y=0,7) —
        // bahu (~1,6 m) + gagang dayung (~1,5 m) di BAWAH gunwale (~1,7 m),
        // jadi dayung SELALU tertutup lambung. y 0,7 -> 1,1 (duduk di bangku
        // dayung/thwart, ~0,6 m di bawah gunwale — realistis untuk sekoci):
        // kepala ~2,4 m, bahu ~1,9 m, gagang ~1,8 m — dayung di atas gunwale.
        putSide({ i: 71, o: FOLK[5], okey: "f5" }, rx, 1.1, rz, {
          mode: "row", pose: ((f - 1133) / 28) % 1, expr: "nervous", // P7 FIX9 (B1): dayung 36f->28f (mendayung menyelamatkan diri — lebih cepat). Scoop timba TETAP 36f (out-of-phase).
        }, 1, false);
        const scoop = 0.5 + 0.5 * Math.sin((2 * Math.PI * (f - 1133)) / 36); // timba: turun-angkat 36f/siklus (P7 FIX8: 45f->36f).
        // P7 FIX5 (T2): penimba DULU reach (tangan ke BAWAH-depan, ke ember di
        // lantai sekoci) — di bawah gunwale = tersembunyi, lengan terbaca
        // menggantung (D1 f1185, scoop 0,92). Kini angkat wadah KE ATAS
        // gunwale: prop "jug" + liftK = tangan naik dari pinggang ke atas
        // kepala + wadah miring 70° (menuang) — mekanisme SAMA dengan tuang
        // perwira S8a (terbukti f1750 LOLOS). Ember 3D di lantai dibiarkan
        // (tak kelihatan, tak mengganggu); wadah yang terbaca = jug di tangan.
        putAir({ i: 72, o: FOLK[2], okey: "f2" }, bx2, 0.5, bz2, {
          mode: "stand", prop: "jug", jugK: 3, liftK: scoop, headTilt: 0.2, expr: "nervous",
        });
        const kidTurn = 8 * Math.sin((2 * Math.PI * (f - 1133)) / 45); // P7 FIX9 (F7): anak menoleh ±8° (siklus 45f) — dulu headTilt 0,15 statis.
        putAir({ i: 73, o: KID, okey: "kid" }, kx, 0.9, kz, { // P7 FIX5: y 0,5 -> 0,9 (berdiri di bangku, di atas gunwale)
          mode: "stand", shield: true, shieldK: 1, expr: "sad", headTilt: 0.15 + kidTurn,
        }, 0.72);
      } else {
        // S6b: kru tarik tali davit (haul siklus 50f) + penumpang naik sekoci
        const [cx1, cy1, cz1] = deckPoint(-8, 3.5, t);
        const [cx2, cy2, cz2] = deckPoint(-6.5, 3.5, t);
        const haul = 0.5 + 0.5 * Math.sin((2 * Math.PI * (f - 1230)) / 36); // P7 FIX8 (B1): haul 50f->36f.
        put({ i: 74, o: FOLK[5], okey: "crew6" }, cx1, cy1, cz1, { mode: "stand", reach: true, reachK: haul, headTilt: 0.15, expr: "stern" });
        put({ i: 75, o: FOLK[2], okey: "crew6b" }, cx2, cy2, cz2, { mode: "stand", reach: true, reachK: 0.5 + 0.5 * Math.sin((2 * Math.PI * (f - 1230)) / 36 + 1), headTilt: 0.15, expr: "stern" }); // P7 FIX8 (B1): haul 50f->36f.
        // penumpang melangkah ke sekoci davit yang turun (deck -> perahu)
        const u = smooth((f - 1260) / 30);
        const [dx0, dy0, dz0] = deckPoint(-8, 3.5, t);
        const boatY = 7.45 - 6.95 * smooth((f - 1220) / 88);
        const [dx1, dy1, dz1] = shipLocal(-8, boatY, 5.5, t);
        putAir({ i: 76, o: FOLK[0], okey: "pax6" }, dx0 + (dx1 - dx0) * u, dy0 + (dy1 - dy0) * u, dz0 + (dz1 - dz0) * u, {
          mode: u < 0.5 ? "stroll" : "stand", phase: (f / 30) * 0.9, headTilt: -0.1, expr: "nervous",
        });
      }
      break;
    }
    case 7: { // mendayung menjauh (S7a) -> menunjuk kapal (S7a2) -> PATAH (S7b) -> aftermath (S7c) -> wajah muram (S7c2)
      const [px, pz] = boat2(t);
      if (f < 1363) {
        // S7a: pendayung + penyintas menoleh ke kapal (kapal menjulang di latar)
        // P7 FIX1: y 0,15->0,5 (sama seperti S6a — di atas bibir sekoci).
        // P7 FIX4 (F2-10): penyintas DULU hanya berdiri + menoleh (tanpa aksi)
        // dan kamera lama menembus sekoci sehingga sekoci 2 di luar frame
        // (f1335: sekoci KOSONG). Kini penyintas menaungi mata (shield, menatap
        // kapal) — aksi primer yang terbaca dari kamera center-behind baru.
        const [rx, rz] = boatAxis(px, pz, 0);
        const [sx, sz] = boatAxis(px, pz, -1.2);
        // P7 FIX5 (T1): S7a DULU tanpa anak sama sekali — padahal anak ADA di
        // sekoci yang sama di S6a (f1175/f1185 terbukti). Anak ditambahkan di
        // tengah +0,5/y=0,9 (posisi D1 yang terbukti) + shield menatap kapal.
        // P7 FIX5 (T2): pendayung y 0,5->1,1 (sama seperti S6a — duduk di
        // thwart, dayung di atas gunwale, terbukti f1156).
        const [kx, kz] = boatAxis(px, pz, 0.5);
        const turn7 = 8 * Math.sin((2 * Math.PI * (f - 1308)) / 45); // P7 FIX9 (F7): penyintas menoleh ±8° (siklus 45f).
        const turn7k = 8 * Math.sin((2 * Math.PI * (f - 1308)) / 45 + 1); // P7 FIX9 (F7): anak menoleh ±8° (fase +1 rad, tak sinkron dengan dewasa).
        const shieldBeat = 1 - 0.4 * (0.5 + 0.5 * Math.sin((2 * Math.PI * (f - 1308)) / 55)); // P7 FIX9 (B1): shield 1->0,6->1 (satu beat per shot — tangan turun sejenak lalu menaungi lagi).
        putSide({ i: 71, o: FOLK[5], okey: "f5" }, rx, 1.1, rz, { mode: "row", pose: ((f - 1308) / 24) % 1, expr: "nervous" }, 1, false); // P7 FIX9 (B1): dayung 32f->24f.
        putAir({ i: 72, o: FOLK[2], okey: "f2" }, sx, 0.5, sz, { mode: "stand", shield: true, shieldK: shieldBeat, expr: "nervous", look: -0.5, headTilt: -0.1 + turn7 });
        putAir({ i: 73, o: KID, okey: "kid" }, kx, 0.9, kz, { mode: "stand", shield: true, shieldK: 1, expr: "sad", look: -0.5, headTilt: -0.1 + turn7k }, 0.72);
      } else if (f < 1418) {
        // S7a2: penyintas menunjuk KAPAL (mirror: menunjuk ke kiri layar)
        const [sx, sz] = boatAxis(px, pz, -1.2);
        const pk = kCurve(f - 1370, 4, 5, 3);
        putAir({ i: 72, o: FOLK[2], okey: "f2" }, sx, 0.5, sz, {
          mode: "stand", point: pk > 0, pointK: pk, headTilt: -0.1,
          expr: pk > 0.5 ? "sad" : "shock",
        }, 1, true);
        const [rx, rz] = boatAxis(px, pz, 0);
        putSide({ i: 71, o: FOLK[5], okey: "f5" }, rx, 1.1, rz, { mode: "row", pose: ((f - 1363) / 24) % 1, expr: "nervous" }, 1, false); // P7 FIX9 (B1): dayung 32f->24f (konsisten dengan S7a).
      } else if (f < 1530) {
        // S7b: PATAH — penunjuk foreground + pendayung + tangan ke wajah; debris + flash + shock + smear + splash
        const [rx, rz] = boatAxis(px, pz, 0);
        const [sx, sz] = boatAxis(px, pz, -1.2);
        const [hx, hz] = boatAxis(px, pz, -0.6); // P7 FIX5 (T1, revisi probe f1493): tengah +0,5 KELUAR frame kanan (kamera S7b membidik kapal, -x/-z — haluan +x di tepi kanan). Anak pindah ke -0,6 (antara pendayung 0 dan penunjuk -1,2, di tengah frame).
        putSide({ i: 71, o: FOLK[5], okey: "f5" }, rx, 1.1, rz, { mode: "row", pose: ((f - 1418) / 26) % 1, expr: "shock" }, 1, false); // P7 FIX8 (B1): dayung 30f->26f (patah — mendayung panik).
        putAir({ i: 72, o: FOLK[2], okey: "f2" }, sx, 0.5, sz, { mode: "stand", point: true, pointK: 1, headTilt: -0.1, expr: "shock" }, 1, true);
        const sk = smooth((f - 1450) / 40);
        putAir({ i: 73, o: KID, okey: "kid" }, hx, 0.9, hz, { mode: "stand", shield: true, shieldK: 1, headTilt: -0.2, expr: sk > 0.5 ? "sad" : "shock" }, 0.72);
        // efek #5: debris 3 (patahan kapal) + flash 3 (cahaya di titik patah) + smear (patahan)
        // P7 FIX1 (R1 verdict §8.9): shock7 (cincin kuning mengembang) DIHAPUS
        // — terbaca sebagai bulan/cincin ambigu, bukan gelombang kejut. Yang
        // tinggal: debris + flash starburst DI TITIK PATAH (0,10,0)/(0,12,0)
        // + splash DI TITIK PATAH (0,3,0, baru) + burst roket MERAH di posisi
        // roket (6, rk7.y, 4). Patah harus terbaca: garis patah + splash +
        // roket meledak — bukan cincin kuning.
        const ud = (f - 1418) / 60;
        if (ud >= 0 && ud < 1) {
          out.fx.push({ key: `debris7|${q(ud, 30)}`, cw: 500, ch: 500, draw: (p: Pen) => fx(p, "debris", ud, 3), x: 0, y: 10, z: 0, w: 6, h: 6 });
          out.fx.push({ key: `flash7|${q(ud, 30)}`, cw: 500, ch: 500, draw: (p: Pen) => fx(p, "flash", ud, 3), x: 0, y: 12, z: 0, w: 6, h: 6 });
        }
        if (f < 1423) {
          const sm = (f - 1418) / 5;
          out.fx.push({ key: `smear7|${q(sm, 30)}`, cw: 500, ch: 200, draw: (p: Pen) => fxSmear(p, sm, [1, 0.5], 150), x: 2, y: 10, z: 0, w: 3, h: 1.2 });
        }
        // splash haluan menukik + burst roket (dipertahankan dari v2)
        const u7 = clamp01((t - 47.253) / 1.5);
        if (u7 > 0 && u7 < 1) {
          for (const [x, z] of [[8, 2], [24, -2], [0, 0]] as const)
            out.fx.push({ key: `splash7|${x}|${q(u7, 30)}`, cw: 800, ch: 800, draw: (p: Pen) => fxSplash(p, q(u7, 30)), x, y: 3, z, w: 8, h: 8 });
        }
        const rk7 = rocketAt(t);
        if (rk7.burst > 0.05) {
          const ub = clamp01((t - 49.253) / 1.3);
          out.fx.push({ key: `burst7|${q(ub, 30)}`, cw: 500, ch: 500, draw: (p: Pen) => fxBurst(p, q(ub, 30), "#ff6a3a"), x: 6, y: rk7.y, z: 4, w: 6, h: 6 });
          // P7 FIX9 (B2, f1493 colorful 66,0): kilat MERAH di titik patah —
          // mengikuti burst roket (f1490-1510) + sink kapal.
          // KOREKSI C1r4 (diagnosis firsthand f1450: fx TERBUKTI render di
          // stills — debris terlihat; burstBreak di (0,2,0) TAK terlihat karena
          // z=0 = DI DALAM lambung (lambung z ±4,5) → tertutup muka lambung
          // dekat kamera. Kini z=5 (0,5 m di DEPAN muka lambung, terlihat).
          // y=-sinkAt+16 (= +2 di f1493, 18° = di DALAM frame).
          // breakLight (PointLight) terbukti no-op 2×; fx 2D = tuas andal.
          const breakY = -sinkAt(t) + 16;
          out.fx.push({ key: `burstBreak|${q(ub, 30)}`, cw: 600, ch: 600, draw: (p: Pen) => fxBurst(p, q(ub, 30), "#ff3a2a"), x: -4, y: breakY, z: 5, w: 4, h: 4 }); // P7 FIX9 (C1r12): x 0->-4 — x=0 = 23° ke kanan, di luar half-FOV horizontal 14,5°; -4 = di buritan dekat patah, di dalam frame. // P7 FIX9 (C1r13): w/h 7->4 — C1r12 terlalu dominan (lum -5,8); lebih kecil = colorful tetap ≥70, lum pulih.
        }
      } else if (f < 1586) {
        // S7c: aftermath — penimba + penyintas muram duduk + pendayung beristirahat
        // P7 FIX1: y 0,15->0,5 (di atas bibir sekoci, sama seperti S6a/S7a).
        const [rx, rz] = boatAxis(px, pz, 0);
        const [sx, sz] = boatAxis(px, pz, -1.2);
        const [hx, hz] = boatAxis(px, pz, 0.5); // P7 FIX5 (T1): haluan +1,2 -> tengah +0,5 (posisi D1 yang terbukti)
        const scoop = 0.5 + 0.5 * Math.sin((2 * Math.PI * (f - 1530)) / 36); // P7 FIX8 (B1): timba 45f->36f.
        // P7 FIX5 (T2): penimba reach->jug+liftK (sama seperti S6a — tangan
        // naik ke atas gunwale + wadah miring menuang, bukan reach ke bawah
        // yang tersembunyi). Anak DULU "sit" di haluan (tersembunyi) — kini
        // BERDIRI + shield di tengah +0,5/y=0,9 (posisi D1 yang terbukti).
        putAir({ i: 72, o: FOLK[2], okey: "f2" }, sx, 0.5, sz, { mode: "stand", prop: "jug", jugK: 3, liftK: scoop, headTilt: 0.2, expr: "sad" });
        putAir({ i: 71, o: FOLK[5], okey: "f5" }, rx, 0.5, rz, { mode: "sit", expr: "sad", headTilt: 0.25 });
        putAir({ i: 73, o: KID, okey: "kid" }, hx, 0.9, hz, { mode: "stand", shield: true, shieldK: 1, expr: "sad", headTilt: 0.2 }, 0.72);
      } else {
        // S7c2: REACTION SHOT — wajah muram CU (sad, ~40% H)
        const [sx, sz] = boatAxis(px, pz, -1.2);
        const look7c2 = 0.25 * Math.sin(((f - 1586) / 56) * Math.PI); // P7 FIX8 (B1): S7c2 wajah muram STATIS 56f — penyintas MENOLEH mencari (sapuan ±0,25, 1/2 putaran). (look, normalized — TETAP)
        const look7c2Deg = 6 * Math.sin(((f - 1586) / 56) * Math.PI); // P7 FIX9 (F7): headTilt DERAJAT — sapuan ±6° (dulu ±0,25° = tak terlihat)
        putAir({ i: 72, o: FOLK[2], okey: "f2" }, sx, 0.5, sz, { mode: "stand", reach: true, reachK: 0.3, headTilt: 0.15 + look7c2Deg, look: look7c2, expr: "sad" });
      }
      break;
    }
    case 8: { // tuang (S8a) -> CU ceret (S8a2) -> spillover + tangan (S8b) -> wajah (S8b2face) -> gelas (S8b2glass)
      if (f < 1715) {
        // S8a: perwira mengangkat ceret (liftK kCurve) lalu menuang
        const lk = kCurve(f - 1650, 4, 5, 3);
        const sk = smooth((f - 1680) / 35);
        const chk = smooth((f - 1685) / 10) * (1 - smooth((f - 1695) / 10)); // P7 FIX6 (S8a motion 3,2/4%/52%): beat "lirik gelas" — angguk ke bawah (kepala menunduk ke gelas, f1685-1695) lalu kembali (f1695-1705). Satu-satunya gerak baru di tableau yang diam setelah snap liftK; jugK TIDAK disentuh (stream world terpisah — ubah jugK = stream lepas dari mulut ceret, cacat Pompeii S17). Probe: f1680/f1690/f1700 + pair-diff.
        put({ i: 63, o: OFFICER, okey: "off5" }, -11, 0, 3.5, {
          mode: "stand", prop: "jug", jugK: 3, liftK: lk, headTilt: 0.1 + 8 * chk, // P7 FIX9 (F7): angguk ±8° (dulu ±0,25° = tak terlihat) — beat "lirik gelas" kini terbaca.
          expr: sk > 0.5 ? "shock" : "nervous", // P7 FIX2 (F2-3, revisi probe f1680): "neutral" terbaca BOSAN (mata setengah tertutup + mulut datar) saat menuang. "nervous" = fokus/khawatir, cocok untuk beat tuang; "shock" masuk setelah sk>0,5.
        });
      } else if (f < 1788) {
        // S8a2: CU ceret + aliran (ceret terangkat, menuang)
        // P7 FIX6 (S8a motion, angguk ke-2): "cek gelas terisi" — angguk f1725-1735 lalu kembali f1735-1745; mekanisme sama dengan chk S8a (terbukti pair-diff 12,46/7,97). Tableau tuang kini punya 2 angguk (f1685 + f1725) + orbit 20° + ramp shock.
        const chk2 = smooth((f - 1725) / 10) * (1 - smooth((f - 1735) / 10));
        put({ i: 63, o: OFFICER, okey: "off5" }, -11, 0, 3.5, {
          mode: "stand", prop: "jug", jugK: 3, liftK: 1, headTilt: 0.1 + 8 * chk2, expr: "shock", // P7 FIX9 (F7): angguk ±8° (dulu ±0,2°).
        });
      } else if (f < 1866) {
        // S8b: tangan menunjuk masuk frame ke arah spillover (spillover di
        // kanan-atas tangan dari kamera ini -> point default, tanpa mirror)
        const pk = kCurve(f - 1800, 4, 5, 3);
        put({ i: 63, o: OFFICER, okey: "off5" }, -11, 0, 3.5, {
          mode: "stand", point: pk > 0, pointK: pk, headTilt: -0.05, expr: "shock",
        });
      } else if (f < 1905) {
        // S8b2face: wajah perwira CU (shock -> sad, memahami)
        const sk = smooth((f - 1866) / 39);
        const turn8 = 8 * Math.sin(((f - 1866) / 39) * Math.PI); // P7 FIX9 (F7): menoleh ±8° (1 siklus) — dulu ±0,2° = tak terlihat.
        put({ i: 63, o: OFFICER, okey: "off5" }, -11, 0, 3.5, {
          mode: "stand", headTilt: 0.1 + turn8, expr: sk > 0.5 ? "sad" : "shock",
        });
      } else {
        // S8b2glass: menunjuk gelas es batu (gelas di kanan perwira -> tanpa mirror) + sparkle (kilau es)
        const pk = kCurve(f - 1910, 4, 5, 3);
        put({ i: 63, o: OFFICER, okey: "off5" }, -11, 0, 3.5, {
          mode: "stand", point: pk > 0, pointK: pk, headTilt: 0.15, expr: "sad",
        });
        const sp = (f - 1905) / 39;
        out.fx.push({ key: `spark8|${q(sp, 30)}`, cw: 300, ch: 300, draw: (p: Pen) => fx(p, "sparkle", sp, 1), x: -9.5, y: 0.5, z: 3.5, w: 0.8, h: 0.8 });
      }
      break;
    }
    case 9: { // kokpit (S9a) -> bangkai + koran (S9b/S9b2, tanpa orang)
      if (f < 2076) {
        // S9a: pilot menarik tuas (lever kCurve) + sapuan cahaya; sad -> neutral
        const lk = f < 1960 ? 0 : 0.5 + 0.5 * Math.sin((2 * Math.PI * (f - 1960)) / 30); // P7 FIX8 (B1): S9a SATU gestur tuas 132f — pilot MEMOMPA tuas terus (siklus 30f, 1 Hz) + sapuan kepala.
        const scan9 = 8 * Math.sin(((f - 1944) / 132) * Math.PI * 2); // P7 FIX9 (F7): sapuan kepala ±8° (dulu ±0,2° = tak terlihat).
        const rock = (f < 1960 ? 0 : Math.min(1, (f - 1960) / 15)) * 6 * Math.sin((2 * Math.PI * (f - 1960)) / 30); // P7 FIX9 (B1/F1): torso ROCK ±6° (ramp-in 15f) — torso+kepala+lengan+tuas bergoyang tiap pompa; tuas seated STATIC (F1) kini bergerak via tilt. Probe f2000 (harus terlihat bergoyang).
        const sk = smooth((f - 2000) / 40);
        putAir({ i: 91, o: OPERATOR, okey: "pilot" }, 5, -11.5, 12.5, {
          mode: "sit", prop: ["lever", lk], headTilt: 0.15 + scan9, tilt: rock,
          expr: sk > 0.5 ? "neutral" : "sad",
        });
      }
      // S9b/S9b2: bangkai + koran — tanpa orang
      break;
    }
    case 10: { // sunrise close: ibu menggendong (carry) + anak melambai + perwira (dek haluan, lokal 18-20 — v2 F1)
      // P6: relief, not celebration — anak melambai dengan `relief` (bukan
      // `laugh`), dewasa `smile_closed`/`relief` (v2 `smile`/`grin` terbaca
      // merayakan 1.500 kematian). Silent outro, no CTA.
      const [x1, z1] = onCarpathia(t, 20, 1);
      const [x2, z2] = onCarpathia(t, 21, -2); // P7 FIX2 (F2-12): 18→21 — posisi lama (18,−2) TEPAT DI BELAKANG ibu (19, 2,5) sepanjang arah pandang kamera (ndc x sama −0,70; probe): perwira tersembunyi 2 ronde. Kini di geladak depan terbuka (x 16..22), 15° dari ibu, ~25%H, lengan menunjuk ke kanan-atas ke arah matahari.
      const [x3, z3] = onCarpathia(t, 19, 2.5);
      put({ i: 101, o: KID, okey: "kid" }, x1, 7.45, z1, { mode: "stand", expr: "relief", wave: 0.5 + 0.5 * Math.sin(t * 8) }, 0.72);
      // P7 FIX1 (R1 verdict §8.10): perwira MENUNJUK matahari terbit — di R1
      // kode case 10 tidak punya point sama sekali (hanya expr "relief").
      // Point kCurve mulai f2245 (10f setelah cut, biar pose settle dulu);
      // arah default (tanpa mirror) = lengan diagonal ke kanan-atas layar,
      // ke arah cakram matahari (golden sunDisc ada di arah look kamera).
      const pk10 = kCurve(f - 2245, 4, 5, 3);
      put({ i: 102, o: OFFICER, okey: "off" }, x2, 7.45, z2, {
        mode: "stand", point: pk10 > 0, pointK: pk10, expr: "relief",
      });
      put({ i: 103, o: PARENT, okey: "mom" }, x3, 7.45, z3, { mode: "stand", carry: true, expr: "relief", headTilt: -0.1 });
      break;
    }
    default: break;
  }
  return out;
};
export { FPS, SHOTS };
