// Timeline of the Bandung short v2 (NASKAH-08-BANDUNG-V2.md): Pak Darma, the
// shopkeeper — TOKOH FIKSI — story-first: 10 shots follow the 10 VO lines
// (182 kata, target 67,5 dtk). Naskah lama 143 kata (paparan fakta) DIGANTI.
// Semua tanggal/angka/nama pejuang = fakta (tabel NASKAH-08-BANDUNG.md).
// Pak Darma is the face of the short: close-ups in shots 1/5/6/9 (scale 1.5
// at ~3.5-4 m, fov 36 — pola Krakatau v3: head + shoulders, face >= ~20%
// frame height). Shot 9 reuses the shot-1 close-up framing as a CALLBACK
// (same face, now calm — expr relief vs nervous).
//
// ---- SATU TABEL BATAS SHOT (EDGE v2 — TERVERIFIKASI, bukan provisional) ----
// Batas shot = line starts Whisper atas VO Edge v2 (work/voice/words-bandung-v2.json,
// 174 kata): 0 / 7.77 / 16.33 / 22.49 / 28.60 / 34.76 / 43.06 / 48.52 / 54.01 / 59.43 dtk
// (+ 67.5 akhir) = frame 0/233/490/675/858/1043/1292/1456/1620/1784/2025.
// Diverifikasi Fase 1 (5 Des 2026): Whisper "Marit" 7,768 / "Inggris" 16,329 /
// "sekitar" 28,602 / "Halo" 59,428 — cocok persis dengan SHOT_STARTS_S (commit
// 903a675 sudah me-retime). Header lama yang menulis "PROVISIONAL Piper v1"
// KEDALUWARSA. words_est_bandung_v2.json (184 token, spasi rata sintetis) BUKAN
// acuan batas — starts kumulatifnya menyimpang s.d. 1,6 dtk dari Whisper.
//
// ---- RETIME (saat VO final Tigor + Whisper words-bandung-tigor.json datang) ----
//   1. Ganti SATU array SHOT_STARTS_S di bawah dengan line starts Whisper Tigor
//      (detik, 10 angka + total di ujung). SHOTS, CAMS, DOF, fireAt, blastAt,
//      darmaEvacZ, dan cast.ts case 5 SEMUA diturunkan dari array ini —
//      tidak ada lagi frame absolut yang ditulis tangan di story/cast.
//   2. Sinkronkan JUGA (di luar file ini, lane audio): BANDUNG_SHOTS di
//      work/audio/mix_bandung.py + SFX cue times + caption .ass.
//   3. BATAS: key kamera kedua tiap shot = shot-start + offset (S1 +100,
//      S1 +100/+166, S2 +97/+177, S3 +115, S4 +88, S5 +77, S6 +110/+177,
//      S7 +90, S8 +54/+101, S9 +95, S10 +110/+182 frame). K() menjepit offset itu
//      ke panjang shot (min. 24 f push-in tersisa) — bila VO Tigor memendekkan
//      sebuah shot di bawah offsetnya, key kedua menempel di akhir shot:
//      framing akhir tetap benar, transisi tengah yang hilang. Bila memanjang,
//      key bergeser bersama shot-start (piecewise, benar).
//   4. Bila durasi total bergeser dari 67,5 dtk, TOTAL + ujung SHOT_STARTS_S
//      ikut berubah — dan render-bandung.yml (2025 frame) + mix ikut.
//
// VARIETY (format baru): 10 shots = 10 SET/ANGLE BERBEDA — toko 1946 senja,
// garis batas aerial, pos ultimatum, balai musyawarah, jalan pengungsian,
// obor malam, lautan api aerial, gudang mesiu, bukit lagu, Bandung kini.
// CAPTION-SAFE: aksi/wajah penting di 2/3 atas frame; ~25% bawah hanya
// tanah/kaki/jalanan kosong, zona caption (pola Pisa v2).
// DIAGRAM = DUNIA (bukan papan): garis batas MENYALA di atas rel (shot 2),
// garis api MENYALA membentang timur-barat (shot 7), peta di ATAS meja
// musyawarah (shot 4, prop diegetik di tengah scene — BUKAN papan di tepi
// frame; cacat shot 8 Pisa: papan ~90% di luar frame kiri).
// Continuous slow push-ins; big reframes are cuts; no hand-held float.
// Label diegetik ADA di dunia 3D (P7/P21 — papan/plakat/ jam, BUKAN caption);
// caption/subtitle dibakar saat mux, watermark "INK THE ARCHIVE" overlay di
// Bandung.tsx (bukan di dunia 3D). P21: tiap label punya jendela frame sendiri
// (world.ts labels f0/f1, maks 3-4 dtk, hilang saat beat berganti).
// LIGHT: preset bridge day/golden/dusk/indoor/night/storm (P8 restudy P5,
// checklist butir 7) — malam api dibawakan preset `night` (nilai sudah-dim,
// s.night = false); senja = `dusk`, balai = `indoor`.
// Busur cahaya: senja -> siang -> siang -> siang -> sore -> malam api ->
// malam api -> malam/gelap -> pagi keemasan -> sore modern.
import { whipEase, orbit, insertCU } from "../bridge/story";
import { type LightKey } from "../bridge/lights";
export const FPS = 30;
export const TOTAL = 2025;
export type V3 = [number, number, number];

/** Batas awal tiap shot dalam detik — Edge v2 Whisper (terverifikasi, lihat header). */
export const SHOT_STARTS_S = [0, 7.77, 16.33, 22.49, 28.6, 34.76, 43.06, 48.52, 54.01, 59.43, 67.5];
/** Batas awal tiap shot dalam frame, diturunkan dari SHOT_STARTS_S. */
export const SHOT_STARTS_F = SHOT_STARTS_S.map((s) => Math.round(s * FPS));

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
/** P0-2 (PANDUAN-MIRIP-REFERENSI §3.2, port p7-titanic): SNAP — gerakan
 * lengan/menunjuk/angkat selesai dalam 5 frame (~0,17 dtk) lalu HOLD di pose
 * akhir sampai beat berikut. Pola: pose = snap(clamp01((f - f0) / 5)) — BUKAN
 * easeOut atas durasi penuh. Kurva: naik cepat (x^0.6) + overshoot ~5% di ujung
 * (sinus kecil, puncak x≈0,95, ~1 frame) lalu kembali ke 1 = HOLD. Ekspresi
 * wajah TIDAK memakai snap — wajah berubah per beat lewat ramp lambat (smooth)
 * agar tidak berkedip. */
export const snap = (u: number) => {
  const x = clamp01(u);
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return Math.pow(x, 0.6) * (1 + 0.08 * Math.sin(x * Math.PI * 0.5));
};
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
const lin = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
};

// ---------------- shared staging positions (single source of truth) ----------------
// Pak Darma's shop: just south of the railway (the boundary line, z = 0) —
// "toko tepat di garis batas". Shop front wall faces north (-z, the railway).
export const SHOP_POS: V3 = [0, 0, 8];
/** Darma stands in front of his shop, between the railway and the shopfront. */
export const DARMA_SHOP_POS: V3 = [0.5, 0, 5.0];
/** Darma on the dawn hill (shot 9): same man, now calm — callback to shot 1. */
export const DARMA_HILL_POS: V3 = [0, 5, 64];
/** Darma's z while walking south in the evacuation column (shot 5, t = seconds). */
export const darmaEvacZ = (t: number) => 30 + (t - SHOT_STARTS_S[4]) * 0.55;
/** Darma's x in the evacuation column. */
export const DARMA_EVAC_X = 0.8;
/** Evacuation column slot i (shot 5): [x, z] of walker i at time t — single source
 * of truth shared by cast.ts (people) and world.ts (the cart, H5). Slot 4 is the
 * cart slot: the parent walks 1.6 m ahead of it, the kid sits IN the cart. */
export const evacSlot = (i: number, t: number): [number, number] => {
  const h = Math.sin(i * 127.1) * 43758.5453, hh = h - Math.floor(h);
  // P8 rev4 (R2 gate): jarak antar-pejalan 4,5 m → 2,8 m — kolom lama
  // tersebar 27 m (f896 firsthand: hanya gerobak + 1 figur di frame S5a);
  // kini tersebar ~17 m, 3-4 pejalan + gerobak masuk frame bersama.
  return [-1.5 + (i % 3) * 1.6 + (hh - 0.5), 24 + ((t - SHOT_STARTS_S[4]) * 1.1 + i * 2.8) % 34];
};

// ---------------- fire + blast envelopes (tau = story time in seconds) ----------------
// Fire starts with the 21.00 torch (shot 6), peaks across the sea-of-fire aerial
// (shot 7), burns down through the depot blast, and is out by the dawn hill (shot 9).
export const fireAt = (t: number) =>
  lin([[0, 0], [SHOT_STARTS_S[5], 0], [SHOT_STARTS_S[5] + 3.5, 0.85], [SHOT_STARTS_S[6], 1], [SHOT_STARTS_S[7], 1], [SHOT_STARTS_S[7] + 4.04, 0.55], [SHOT_STARTS_S[8], 0.3], [SHOT_STARTS_S[8] + 3.02, 0.08], [SHOT_STARTS_S[9], 0], [67.5, 0]], t);
// Depot blast flash: sharp spike at the S8b cut (f1557 = 51,90 dtk).
// P8 rev4 (R2 gate): amplop LAMA hanya 0,3 dtk efektif — (1-smooth(u/0,12))
// mematikan flash di u=0,12; f1565 firsthand sudah gelap (kilat hanya
// ~5 frame) + fireLight DI DALAM hall (tak menyinari dinding luar).
// Amplop BARU: durasi 3,5 dtk, decay exp(-u*2,0), jendela smooth 0,6 —
// kilat + bara terbaca ~1,5 dtk; fireLight dipindah ke luar hall (world.ts).
export const blastAt = (t: number) => {
  const s0 = SHOT_STARTS_S[7] + 101 / FPS;
  if (t < s0 || t > s0 + 3.5) return 0;
  const u = (t - s0) / 3.5;
  return Math.exp(-u * 2.0) * (1 - smooth(u / 0.6));
};

// ---------------- shots ----------------
export type Light = LightKey;
export type ShotDef = {
  id: number; a: number; b: number; light: Light;
  /** night fire: sun dimmed + sun disc hidden (world.ts) — golden grade stays warm.
   *  DIPERTAHANKAN mati: preset `night` sudah membawa dimming (s.night harus
   *  false untuk shot preset night); field ini hanya peninggalan golden+night. */
  night?: boolean;
};
export const SHOTS: ShotDef[] = [
  { id: 1, a: SHOT_STARTS_F[0], b: SHOT_STARTS_F[1], light: "dusk" },           // hook: Darma close-up + torch, shop, dusk (P8 butir 7: golden->dusk)
  { id: 2, a: SHOT_STARTS_F[1], b: SHOT_STARTS_F[2], light: "day" },           // divided city aerial, boundary line GLOWS
  { id: 3, a: SHOT_STARTS_F[2], b: SHOT_STARTS_F[3], light: "dusk" },          // ultimatum post close-up, wall clock near midnight (P8 butir 7: day->dusk, remang pos luar)
  { id: 4, a: SHOT_STARTS_F[3], b: SHOT_STARTS_F[4], light: "indoor" },        // MP3 council, map on the table, stand decision (P8 butir 7: day->indoor, balai)
  { id: 5, a: SHOT_STARTS_F[4], b: SHOT_STARTS_F[5], light: "dusk" },          // evacuation road, Darma in the column looks back (P8 butir 7: golden->dusk)
  { id: 6, a: SHOT_STARTS_F[5], b: SHOT_STARTS_F[6], light: "night" },         // first torch 21.00, shop catches fire (P8 butir 7: golden+night->night)
  { id: 7, a: SHOT_STARTS_F[6], b: SHOT_STARTS_F[7], light: "night" },         // sea of fire aerial, 12 km fire line (P8 butir 7: golden+night->night)
  { id: 8, a: SHOT_STARTS_F[7], b: SHOT_STARTS_F[8], light: "night" },         // Dayeuhkolot depot doorway + blast (P8 butir 7: golden+night->night)
  { id: 9, a: SHOT_STARTS_F[8], b: SHOT_STARTS_F[9], light: "golden" },        // dawn hill, Darma calm — callback to shot 1
  { id: 10, a: SHOT_STARTS_F[9], b: TOTAL, light: "golden" },                  // Bandung today: modern street, golden close
];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
/** hard cuts only (no crossfades): one layer per frame */
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

/** frame of the `off`-th frame inside shot `id` (clamped — see header §3). */
const K = (id: number, off: number) => {
  const a = SHOT_STARTS_F[id - 1], len = SHOT_STARTS_F[id] - a;
  return a + Math.min(off, Math.max(0, len - 24));
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; whip?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    // P8 restudy P1 (checklist butir 3): whip = transisi sapu-cepat
    // (whipEase: tahan-sapu-tahan) vs glide halus biasa.
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), (k.whip ? whipEase : glide)((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
/** P8 (port p7-titanic H4): getar kamera — jitter roll kecil yang deterministik
 * (sin), aktif hanya di jendela [f0, f1] (saat ledakan gudang S8). Di luar
 * jendela = 0. Dipakai lewat `roll:` di dolly().
 * Catatan jujur: shakeK hanya menggoyang ROLL, bukan pos/look. */
const shakeK = (f: number, f0: number, f1: number, amp: number, freq: number) =>
  f >= f0 && f <= f1 ? amp * Math.sin((f - f0) * freq) : 0;
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });

// The city is centred on the origin; the railway (z = -6..6) divides British north
// (z < 0) from TRI south (z > 0). The evacuation road runs south (+z) to the hills
// at z ~ 80; the depot sits at Dayeuhkolot (-18, 34); the dawn hill at z ~ 70.
// shot 1: Darma CLOSE-UP in front of his shop (camera ~2,75 m, fov 36, scale 1.5 —
// head + shoulders, face >= ~30% frame height (A4, bar L 05:28 — dulu ~20%),
// pola Krakatau v3 S1a), then a medium of the shop + torch + 1946 street.
// Torch flame is a cast Fx billboard.
const S1a = (f: number) => dolly([2.14, 2.77, 2.49], [0.5, 2.55, 5.0], pushK(f, SHOT_STARTS_F[0], 0.0025), { fov: 36 }); // P8 rev4.1 (R2 gate, verifikasi f50 resolusi penuh): wajah Darma TERGAMBAR (mata + kumis + mulut wave + topi — klaim "wajah blank" di checkpoint LAMA SALAH, itu artefak baca montase kecil). Cacat sebenarnya: pan look.x +0,5 menggeser wajah 6-8° ke kanan hingga terpotong tepi (f50: hanya 1 mata terlihat) + kepala 38%→43% H (melewati band 22-40% H di akhir). Rev4 hapus pan; rev4.1 tarik eye 2,75→2,96 m (kepala 35%→40% H, terpusat, tidak terpotong).
const S1b = (f: number) => dolly([7, 3.2, 2], [0.5, 1.8, 5.0], pushK(f, K(1, 100), 0.0025), { fov: 46 }); // P8 rev4 (R2 gate): eye LAMA [7,3.2,14] di SELATAN toko — toko menghalangi Darma (f133 firsthand: hanya rumah/toko, Darma tak terlihat) + pan -1,2 menggeser Darma keluar kanan. Eye BARU di UTARA toko (z=2), look TEPAT di Darma (0,5,1,8,5,0) — toko jadi latar belakang, Darma ~42% H. Pan DIHAPUS.
const S1b2 = (f: number) => dolly([3.5, 1.2, 0.5], [0.5, 2.0, 5.0], pushK(f, K(1, 166), 0.0025), { fov: 46 }); // P8 rev4 (R2 gate): eye LAMA [4,1.2,12] di selatan — sightline menabrak DINDING TIMUR toko (f200 firsthand: hanya tembok). Eye BARU di utara jalan (z=0,5), low angle menengadah ke Darma + toko + obor berlatar langit senja; Darma ~56% H.
// shot 2: divided-city aerial (map-like), slow push-in — DIPOTONG jadi 3 angle
// (P23 + QA-P31/P32, bar L 05:28): aerial 3,23 dtk -> angle DARAT di garis batas
// (TRI menunjuk ke selatan, perwira Inggris di seberang — karakter penggerak)
// -> aerial oblique kembali. Segmen peta tanpa karakter TIDAK PERNAH >4 dtk.
const S2a = (f: number) => dolly([0, 55, 72], [0, 0, 0], pushK(f, SHOT_STARTS_F[1], 0.0025), { fov: 46 }); // P8 Aturan 26: push aerial 0,0015→0,0025 (angle statis — push satu-satunya gerak selain patroli)
const S2b = (f: number) => dolly([6, 2.4, 7], [0, 1.6, 2.5], pushK(f, K(2, 97), 0.0025), { fov: 40 }); // P8 rev4 (R2 gate): eye LAMA [3,2.4,10] di selatan toko — sightline menabrak DINDING UTARA toko (f370 firsthand: hanya tembok krem). Eye BARU di tenggara garis batas (x=6, z=7, timur toko), look ke garis + TRI (2,0,4) — TRI ~43% H menghadap kamera sambil menunjuk ke selatan; garis batas di latar.
const S2c = (f: number) => dolly([30, 30, 55], [0, 0, 0], pushK(f, K(2, 177), 0.0025), { fov: 46 }); // P8 Aturan 26: push aerial 0,0015→0,0025 (lihat S2a)
// shot 3: ultimatum post close-up (British tent at [-14, -14]) — the letter
// handover, then a cut to the wall clock near midnight
const S3a = (f: number) => dolly([-13, 2.2, -8], [-14.5, 1.4, -14], pushK(f, SHOT_STARTS_F[2], 0.003), { fov: 40 }); // P8 rev4 (R2 gate): eye LAMA [-11,2,-11] 4,2 m dari tenda — sightline MASUK ke kerucut tenda (f550 firsthand: void cokelat). Eye BARU dari SELATAN (-13,2,2,-8): serah-terima di depan tenda, tenda jadi latar (bukan dinding); British ~44% H, Nasution ~31% H.
const S3b = (f: number) => dolly([-5, 2.8, -9], [-10.8, 3.0, -11.8], pushK(f, K(3, 115), 0.0025), { fov: 38 }); // P8 rev4 (R2 gate): eye LAMA [-8,2.6,-8] 4,7 m dari jam 1,84 m — jam 58% H + tembok rumah (-12,-12) memenuhi frame (f640 firsthand). Eye BARU dari timur (-5,2,8,-9): sightline bersih dari dinding timur rumah; jam ~41% H + TRI[2] membaca (~39% H) + tiang + meja terlihat.
// shot 4: council pavilion at [14, 18] — seated circle, then the standing decision
const S4a = (f: number) => dolly([7, 3, 7], [14, 1.5, 18], pushK(f, SHOT_STARTS_F[3], 0.003), { fov: 48 }); // P8 Aturan 26: push 0,002→0,003 (lingkaran duduk — gerak utama = push + Nasution menunjuk)
const S4b = (f: number) => dolly([11.5, 2.2, 13.5], [14, 1.8, 17], pushK(f, K(4, 88), 0.0025), { fov: 42 }); // P8 A4: diperketat (dulu [10,2.2,11], 7,22 m) — Nasution menunjuk >=30% H
// shot 5: evacuation road — low side view along the walking crowd, then a
// CLOSE-UP of Darma in the column looking back north toward the city
// (camera north of him: he faces the camera = faces the city).
const S5a = (f: number) => dolly([-6, 3, 22], [2, 2, 55], pushK(f, SHOT_STARTS_F[4], 0.0025), { fov: 50 });
const S5b = (f: number) => {
  const z = darmaEvacZ(f / FPS);
  return dolly([DARMA_EVAC_X + 1.2, 2.7, z - 3.2], [DARMA_EVAC_X, 2.1, z], pushK(f, K(5, 77), 0.0025), { fov: 36 }); // P8 rev4.1 (R2 gate, f989 resolusi penuh): wajah Darma TERGAMBAR (mata setengah-terpejam sedih + kumis + mulut wave + topi — ekspresi TEPAT untuk beat menoleh). Cacat sebenarnya: kamera 2,52 m — kepala 42-49% H mendominasi + pohon di belakangnya menutupi kota (beat "menoleh ke kota" tak terbaca: kota tak terlihat). Tarik ke 3,46 m (kepala 27%→35% H) + geser x +1,2 agar kota terlihat di belakangnya. (Klaim "wajah blank" di checkpoint LAMA SALAH.)
};
// shot 6: first torch — close on Darma + the torch at the shop wall, then wide
// as the fire spreads house to house
const S6a = (f: number) => dolly([2.72, 2.04, 3.17], [0.5, 2.3, 5.0], pushK(f, SHOT_STARTS_F[5], 0.0025), { fov: 36 }); // P8 rev4.1: rev4 sudah pusatkan look di wajah; tarik eye 2,21→2,89 m — kepala 32%→42% H (reaction shot; rev4 42%→55% H terlalu ketat, wajah memenuhi frame hingga obor + jam tak muat).
const S6b = (f: number) => { const u = easeOut(clamp01((f - K(6, 110)) / 67)); return dolly([10, 4, 22], [0 + 6 * u, 3, 8 + 6 * u], pushK(f, K(6, 110), 0.0025), { fov: 48 }); }; // P8 P23 + Aturan 26/6 prioritas #6: S6b DIPECAH — S6b1 (f1153-1220) wide api menyebar + pan; S6b2 (f1220-1292) medium jalan + warga lari; kerapatan 2,23 + 2,40 dtk (dulu 4,63 dtk satu angle). Transisi S6a→S6b1 = WHIP PAN (H10): whipEase 12 frame, bukan cut/glider halus.
const S6b2 = (f: number) => dolly([6, 2.5, 16], [-1, 2, 12], pushK(f, K(6, 177), 0.0025), { fov: 46 });
// shot 7: sea of fire — high aerial over the burning 12 km line, then a LOWER
// oblique that includes the evacuation road (P19: api menyebar + warga pergi
// dalam satu frame — QA-P32: aerial murni tanpa karakter = hitungan objek)
const S7a = (f: number) => dolly([0, 80, 62], [0, 0, 10], pushK(f, SHOT_STARTS_F[6], 0.0025), { fov: 46 }); // P8 Aturan 26: push aerial 0,0015→0,0025 (angle statis — push + garis api satu-satunya gerak)
const S7b = (f: number) => dolly([18, 14, 44], [0, 2, 26], pushK(f, K(7, 90), 0.0025), { fov: 50 });
// shot 8: depot at [-18, 34] — CU dua pemuda di ambang pintu (penyebab:
// menyalakan sumbu), then wide on the blast (klimaks sendiri, P25)
const S8a = (f: number) => dolly([-15, 2.4, 40], [-17.5, 2, 38], pushK(f, SHOT_STARTS_F[7], 0.0025), { fov: 46 }); // P8 P25 + A4: CU pemuda >=30% H di pintu; TANPA shake (getar milik klimaks S8b)
// P8 rev4 (R2 gate): S8fuse DITEMBAK ULANG dari SELATAN — eye0 LAMA
// [-15,3,2,35,39,75] (posisi S8a) mendolly ke dinding SELATAN gudang (f1533
// firsthand: hanya sudut tembok, sumbu + percikan tak terlihat). Eye0 BARU
// di selatan sumbu (-18,2,1,9,42,8): kamera menengadah ke utara — sumbu +
// percikan di tengah frame, pintu gudang di latar (bukan dinding samping).
const S8fuse = insertCU([-18.2, 0.8, 39.2], 0.5, 0.6, 40, [-18.2, 1.9, 42.8], K(8, 54), 47);
const S8b = (f: number) => dolly([-2, 6, 52], [-18, 4, 34], pushK(f, K(8, 101), 0.0025), { fov: 50, roll: shakeK(f, K(8, 101), K(8, 101) + 63, 0.02, 1.2) }); // P8 P25/H6: KLIMAKS sendiri — flash + ring + debris + shakeK f1557-1620 (blastAt 2,54 dtk dari cut S8b)
// shot 9: dawn hill — from behind-above the survivors toward the smoking city,
// then the CALLBACK close-up: same framing as S1a, Darma calm (relief)
const S9a = (f: number) => dolly([0, 8, 78], [0, 3, 30], pushK(f, SHOT_STARTS_F[8], 0.003), { fov: 46 }); // P8 Aturan 26: push 0,0015→0,003 (penyintas berdiri di bukit — gerak utama = push + anak melambai + asap)
const S9b = (f: number) => dolly([1.74, 7.77, 66.43], [0, 7.55, 64], pushK(f, K(9, 95), 0.0025), { fov: 36 }); // P8 rev4.1: tarik eye 2,59→3,00 m — kepala Darma 31%→37% H (rev4 36%→42% H, melewati band di akhir angle).
// shot 10: Bandung today — street close WITH characters (twist: Darma TUA di
// tikungan — pria yang sama 80 tahun kemudian), then mid, then crane wide.
// P23: S10a lama 4,87 dtk DIPECAH jadi 3 angle (3,67 + 2,40 + 2,00 dtk).
const S10a = (f: number) => dolly([3, 2, 14.5], [-1, 2.0, 13], pushK(f, SHOT_STARTS_F[9], 0.0025), { fov: 40 }); // P8 rev4.1 (R2 gate, f1838): look LAMA [2,5,1,4,10] — Darma tua (-1,0,13) 4 m dari titik bidik, ~20° off-axis kiri (di tepi, tampak kecil). Look BARU TEPAT di Darma tua (tubuh 87% H, kepala 20% H) — kota modern di latar; papan BANDUNG dibaca penuh di S10b (orbit), bukan di sini.
// P8 restudy P1 (checklist butir 3): S10b = ORBIT (bukan dolly statis) —
// kamera mengelilingi jalan modern (sweep 25°) sambil Darma tua menatap kota.
const S10b = orbit([0, 4, 6], 36.3, 1.23, 1.67, 8, 46, K(10, 110), 72);
const S10c = (f: number) => dolly([20, 16, 70], [0, 6, 0], pushK(f, K(10, 182), 0.0025), { fov: 46 });

const CAMS: Record<number, Key[]> = {
  1: [
    { f: SHOT_STARTS_F[0], s: S1a },
    { f: K(1, 100), cut: true, s: S1b },
    { f: K(1, 166), cut: true, s: S1b2 },
  ],
  2: [
    { f: SHOT_STARTS_F[1], s: S2a },
    { f: K(2, 97), cut: true, s: S2b },
    { f: K(2, 177), cut: true, s: S2c },
  ],
  3: [
    { f: SHOT_STARTS_F[2], s: S3a },
    { f: K(3, 115), cut: true, s: S3b },
  ],
  4: [
    { f: SHOT_STARTS_F[3], s: S4a },
    { f: K(4, 88), cut: true, s: S4b },
  ],
  5: [
    { f: SHOT_STARTS_F[4], s: S5a },
    { f: K(5, 77), cut: true, s: S5b },
  ],
  6: [
    { f: SHOT_STARTS_F[5], s: S6a },
    { f: K(6, 110), dur: 12, whip: true, s: S6b }, // WHIP PAN H10: whipEase 12 frame (0,4 dtk), bukan cut
    { f: K(6, 177), cut: true, s: S6b2 },
  ],
  7: [
    { f: SHOT_STARTS_F[6], s: S7a },
    { f: K(7, 90), cut: true, s: S7b },
  ],
  8: [
    { f: SHOT_STARTS_F[7], s: S8a },
    { f: K(8, 54), cut: true, s: S8fuse }, // P8 restudy P4: INSERT CU sumbu f1510-1557 (1,57 dtk), cut — sebelum ledakan
    { f: K(8, 101), cut: true, s: S8b },
  ],
  9: [
    { f: SHOT_STARTS_F[8], s: S9a },
    { f: K(9, 95), cut: true, s: S9b },
  ],
  10: [
    { f: SHOT_STARTS_F[9], s: S10a },
    { f: K(10, 110), cut: true, s: S10b },
    { f: K(10, 182), cut: true, s: S10c },
  ],
};
export const camAt = (id: number, f: number): Cam => run(CAMS[id], f);

// ---------------- lens: depth of field ----------------
// Blur OFF TOTAL (perintah L, Fase 1 #8): SEMUA entri DOF cInf 0 — DOF
// dimatikan total; entri + focus dipertahankan sebagai struktur (cInf 0 =
// LensBlur no-op). JANGAN kembalikan nilai 5-12 tanpa perintah L.
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: SHOT_STARTS_F[0], cInf: 0, focus: () => [0.5, 2.55, 5.0] }, // Darma close-up, shop soft behind
  { f: K(1, 100), dur: 40, cInf: 0, focus: () => [0, 2.5, 6] },
  { f: K(1, 166), cInf: 0, focus: () => [0.5, 2.2, 5.5] }, // low angle from the street
  { f: SHOT_STARTS_F[1], cInf: 0 }, // divided-city aerial, sharp
  { f: K(2, 97), cInf: 0, focus: () => [0, 1.6, 3] }, // ground at the line
  { f: K(2, 177), cInf: 0 },
  { f: SHOT_STARTS_F[2], cInf: 0, focus: () => [-13.5, 1.5, -13] }, // ultimatum close-up
  { f: K(3, 115), cInf: 0, focus: () => [-10.8, 3.0, -11.8] }, // wall clock
  { f: SHOT_STARTS_F[3], cInf: 0, focus: () => [14, 1.5, 18] }, // council pavilion
  { f: K(4, 88), cInf: 0, focus: () => [14, 1.8, 17] },
  { f: SHOT_STARTS_F[4], cInf: 0, focus: () => [2, 2, 55] }, // evacuation crowd
  { f: K(5, 77), cInf: 0, focus: (f) => [DARMA_EVAC_X, 2.3, darmaEvacZ(f / FPS)] }, // Darma looks back
  { f: SHOT_STARTS_F[5], cInf: 0, focus: () => [0.6, 1.8, 6.0] }, // torch / shop wall
  { f: K(6, 110), cInf: 0, focus: () => [0, 3, 8] },
  { f: K(6, 177), cInf: 0, focus: () => [-1, 2, 12] }, // street + fleeing figures
  { f: SHOT_STARTS_F[6], cInf: 0 }, // sea-of-fire aerial, sharp
  { f: K(7, 90), cInf: 0 },
  { f: SHOT_STARTS_F[7], cInf: 0, focus: () => [-17.5, 2, 38] }, // depot doorway CU
  { f: K(8, 54), cInf: 0, focus: () => [-18.2, 0.8, 39.2] }, // insert CU sumbu (S8fuse)
  { f: K(8, 101), cInf: 0, focus: () => [-18, 4, 34] }, // blast wide
  { f: SHOT_STARTS_F[8], cInf: 0, focus: () => [0, 3, 30] }, // dawn hill, city behind soft
  { f: K(9, 95), cInf: 0, focus: () => [0, 7.55, 64] }, // Darma callback close-up
  { f: SHOT_STARTS_F[9], cInf: 0, focus: () => [2.5, 1.4, 10] }, // modern street close
  { f: K(10, 110), cInf: 0, focus: () => [0, 4, 6] },
  { f: K(10, 182), cInf: 0, focus: () => [0, 6, 0] },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};
