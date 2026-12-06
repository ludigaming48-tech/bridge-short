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
//   5. Frame punch DIPIN dari words (wordFrame/punchAtFor di bawah) —
//      re-time Tigor otomatis re-pin semua punch; JANGAN hard-code angka
//      Edge sebagai sumber kebenaran (nilai Edge hanya verifikasi).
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
import { whipEase } from "../bridge/story";
import { WORDS_BANDUNG_V2 } from "./words-bandung-v2";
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

// ---------------- rev5 (motion round, Tier A): frame kata + punch + kick ----------------
// Frame kata dari words (Edge v2; re-time Tigor = ganti file words) — sumber
// KEBENARAN semua frame punch. wordFrame("garis") = 447, ("11") = 547.
const wordFrame = (w: string, occurrence = 1) => {
  const hits = WORDS_BANDUNG_V2.filter((x) => x.w === w);
  const h = hits[Math.min(occurrence - 1, hits.length - 1)];
  return Math.round((h?.s ?? 0) * FPS);
};
// punchAt = wordFrame − lead: lead 7f = ramp punch 8f selesai tepat di awal
// kata (anticipation); S5b lead 3f (onset frasa "Pak Dharma tinggal").
// Verifikasi Edge: "garis" 447−7=440 ✓ desain; "bakar" 1656−7=1649
// (desain 1650, 1f — pembulatan; burst 30f, tidak material); "lagu."
// 1746−7=1739 (desain 1740, 1f); "11" 547−7=540 ✓ desain (zoom S3a).
const punchAtFor = (w: string, occurrence = 1, lead = 7) => wordFrame(w, occurrence) - lead;
// Bump punch: tambahan rate di jendela [f0, f0+n) dgn tepi lembut 8f.
// punchSum dipakai pushK DAN fovPunch S3a (satu rumus, satu sumber).
const punchSum = (f: number, f0: number, punch: number, rate: number, n: number) => {
  let s = 0;
  for (let i = 0; i < Math.min(f - f0, n); i++)
    s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return s;
};
// fov saat zoom-punch: tan(fov/2) diskala k=exp(−punchSum) — optik eksak
// (fov 40 → ~36,7° di puncak burst; desain "~36,5").
const fovPunch = (f: number, fov0: number, f0: number, punch = 0.006, rate = 0.0025, n = 35) =>
  (360 / Math.PI) * Math.atan(Math.tan(((fov0 / 2) * Math.PI) / 180) * Math.exp(-punchSum(f, f0, punch, rate, n)));
/** roll 4° (0,07 rad) — naik smootherstep [up0,up1], tahan, turun [dn0,dn1]. */
const rollWin = (f: number, up0: number, up1: number, dn0: number, dn1: number, amp = 0.07) =>
  amp * smooth((f - up0) / (up1 - up0)) * (1 - smooth((f - dn0) / (dn1 - dn0)));
/** whip-pan look out-and-back: dari `a` ke `b` dan kembali dalam [f0, f0+dur) —
 *  sapu keluar paruh pertama, kembali paruh kedua (masing-masing whipEase
 *  tahan-sapu-tahan). Di luar jendela = `a`. Dipakai Tier B rev6 (S2b/S4b/S7a). */
const whipPan = (f: number, f0: number, dur: number, a: V3, b: V3): V3 => {
  if (f < f0 || f >= f0 + dur) return a;
  const u = (f - f0) / dur;
  const w = u < 0.5 ? whipEase(u * 2) : 1 - whipEase((u - 0.5) * 2);
  return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w];
};
// KICK (port bridge/kickAt, frame-based): K1 strike obor S6 (f1043+9 —
// kCurve(f,1043) snap selesai d=9), K2 ledakan S8 (cut S8b f1557).
// ~3 px @720p/unit, roll ±0,23°/unit, decay 7f.
const KICKS: [number, number][] = [[K(6, 0) + 9, 0.5], [K(8, 101), 1.6], [K(8, 101) + 23, 0.7]]; // rev6 Tier B: kick ke-2 f1580 g=0,7 (debris mendarat)
const kickAtF = (f: number) => {
  let a = 0;
  for (const [f0, g] of KICKS) {
    const n = f - f0;
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
// orbitG: orbit dgn glide/smootherstep (bukan easeOut bridge) — S10b rev5.
// Sweep 35° (a1 1,67→1,85), pushRate 0,0035. Rumus posisi = bridge orbit.
const orbitG = (c: V3, r: number, a0: number, a1: number, y: number, fov: number, f0: number, dur: number, pushRate = 0.0035) => (f: number): Shot => {
  const u = glide((f - f0) / dur);
  const a = a0 + (a1 - a0) * u;
  return dolly([c[0] + r * Math.cos(a), y, c[2] + r * Math.sin(a)], c, pushK(f, f0, pushRate), { fov });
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
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35, punchAt?: number) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) s += punchSum(f, punchAt ?? f0, punch, rate, n);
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
const S1a = (f: number) => { // rev8.2 (f50 rev8 45,0–46,6%H KETAT LEWAT plafon 40% — pull-back eye−look ×1,20 DI DALAM S1a, pola S6a ×1,12; rate 0,0045 + look.y 2,28 TETAP — P29 mata 57,5%H dipertahankan; prediksi kepala f50 ~37,5–38,8%H, buktikan still f50, BUKAN char-size.py):
  const look: V3 = [0.5, 2.28, 5.0];
  const eye: V3 = [look[0] + (2.14 - look[0]) * 1.20, look[1] + (2.77 - look[1]) * 1.20, look[2] + (2.49 - look[2]) * 1.20];
  return dolly(eye, look, pushK(f, SHOT_STARTS_F[0], 0.0045), { fov: 36 });
}; // rev7 (R4: Aturan 26 S1 6,1/9% — CU statis; rate 0,0025→0,0035). rev8: rate 0,0035→0,0045 (R5: S1 7,2/9% — ekor statis) + look.y 2,55→2,28 (P29: mata keluar pita subtitle 62–75%H, naik ~11%H). // KOREKSI ARAH (bukti still r8-test/f50.png — JANGAN ulangi): desain §8.1 butir 11(d) + audit §11d memerintahkan look.y +0,27 (2,55→2,82) dengan klaim "mata naik ~11%H" — SALAH TANDA, terbantah frame: menaikkan titik bidik memutar kamera ke ATAS sehingga subjek turun di frame (mata 71%→~91%H, dagu terpotong — REGRESI emas f50). Yang benar: TURUNKAN look.y (bidik lebih rendah → subjek naik di frame). -0,27 simetris dengan besaran desain, arah berlawanan. Buktikan ulang f50 batch #2. // P8 rev4.1 (R2 gate, verifikasi f50 resolusi penuh): wajah Darma TERGAMBAR (mata + kumis + mulut wave + topi — klaim "wajah blank" di checkpoint LAMA SALAH, itu artefak baca montase kecil). Cacat sebenarnya: pan look.x +0,5 menggeser wajah 6-8° ke kanan hingga terpotong tepi (f50: hanya 1 mata terlihat) + kepala 38%→43% H (melewati band 22-40% H di akhir). Rev4 hapus pan; rev4.1 tarik eye 2,75→2,96 m (kepala 35%→40% H, terpusat, tidak terpotong).
const S1b = (f: number) => dolly([7, 3.2, 2], [0.5, 1.8, 5.0], pushK(f, K(1, 100), 0.0025, 0.006, 45), { fov: 46 }); // rev5 punch f100 = kata "ini," f100 + "membakar" f125-135 di ujung burst; rev6 Tier B: n 35→45
const S1b2 = (f: number) => dolly([3.5, 1.2, 0.5], [0.5, 2.0, 5.0], pushK(f, K(1, 166), 0.0025), { fov: 46, roll: rollWin(f, 166, 178, 178, 190) }); // rev5: roll 4° saat whip landing f166-190 (bukan CU wajah — medium Darma ~56% H)
// shot 2: divided-city aerial (map-like), slow push-in — DIPOTONG jadi 3 angle
// (P23 + QA-P31/P32, bar L 05:28): aerial 3,23 dtk -> angle DARAT di garis batas
// (TRI menunjuk ke selatan, perwira Inggris di seberang — karakter penggerak)
// -> aerial oblique kembali. Segmen peta tanpa karakter TIDAK PERNAH >4 dtk.
const S2a = (f: number) => dolly([0, 55, 72], [0, 0, 0], pushK(f, SHOT_STARTS_F[1], 0.004, 0.006), { fov: 46 }); // rev5 punch f233 = shot start ("Bandung" f305 di dalam burst; "1946." f244-271). rev7 (R4: Aturan 26 S2 6,7/6% — aerial statis; rate 0,0025→0,004, push-in lebih cepat).
const S2b = (f: number) => dolly([6, 2.4, 7], [0, 1.6, 2.5], pushK(f, K(2, 97), 0.0025), { fov: 40, roll: rollWin(f, 340, 364, 386, 410) }); // rev5 roll 4° f340-410; rev6.1: whip-pan ke papan DICABUT — papan datar tak terbaca dari kamera rendah (f365 re-render tetap 75% tanah kosong, 0 karakter); motion S2 dipegang RIFLEMAN crosser (f387 PASS).
const S2c = (f: number) => dolly([30, 30, 55], [0, 0, 0], pushK(f, K(2, 177), 0.005, 0.006, 35, punchAtFor("garis")), { fov: 46 }); // rev5 punchAt f440 = "garis" f447 − 7 (ramp = anticipation; burst f440-475 menutup "garis batas." f447-462). rev7: rate 0,0025→0,004 (Aturan 26 S2). rev8: rate 0,004→0,005 (R5: S2 7,5/6% — aerial statis, ekor).
// shot 3: ultimatum post close-up (British tent at [-14, -14]) — the letter
// handover, then a cut to the wall clock near midnight
const S3a = (f: number) => dolly([-13, 2.6, -2.5], [-13.6, 1.4, -10.5], pushK(f, SHOT_STARTS_F[2], 0.0025), { fov: fovPunch(f, 40, punchAtFor("11")) }); // rev6 (R3 gate: S3 VOID — akar = rumah grid(-12,-12) menutup kedua pria + look tracking menyempitkan frame). rev7 (R4: Aturan 26 S3 4,7/3% TERENDAH — rate 0,0012→0,0025, push-in lebih cepat; tetap CU (~31%H) karena jarak 8 m.: (a) rumah dibersihkan world.ts; (b) kamera mundur z -4→-2,5 (jarak 8 m, setengah-lebar ~1,64 m — kedua pria muat); (c) look TETAP (-13,6) — HAPUS tracking (tracking -13,55→-14,12 yang + push + zoom menyusutkan setengah-lebar 1,36→0,96 m = salah satu kepala selalu terpotong); (d) push 0,003→0,0012 (creep pelan — jarak sudah 8 m, kepala ~31%H tetap CU). DOF focus S3a → (-13,6,1,5,-10,5).
const S3b = (f: number) => dolly([-4, 3.0, -8], [-10.5, 2.6, -12], pushK(f, K(3, 115), 0.004, 0.006), { fov: 46 }); // rev6 (R3: jam setengah piringan kosong — rumah grid(-4,-12) menutup sightline + separuh kiri jam). rev7 (R4: S3b 70f STATIS — rate 0,0025→0,004, push-in jam lebih cepat + Nasution berjalan masuk (cast.ts) = S3b punya gerak).: rumah dibersihkan world.ts; kamera (-5,2.8,-9)→(-4,3,-8), fov 38→46 (jam ~3° off-axis, piringan 2 m di 7,79 m ≈ 30%H; TRI[2] ~2° off-axis ~23%H; papan ultimatum baru di kanan jam). Punch f605 tetap. DOF focus S3b → (-10,5,2,6,-12).
// shot 4: council pavilion at [14, 18] — seated circle, then the standing decision
const S4a = (f: number) => dolly([7, 3, 7], [14, 1.5, 16.5], pushK(f, SHOT_STARTS_F[3], 0.003, 0.006), { fov: 48 }); // rev5 punch f675 = shot start. rev7 (R4: Nasution setengah-terpotong tepi kiri f719 — look z 18→17,5 (0,5 m ke arah Nasution), dia lebih ke tengah frame). rev7.3 (stills uji f719: Nasution MASIH setengah-terpotong — look z 17,5→16,5 (1 m lagi ke selatan, ke arah Nasution; sudut off-axis 9,6°→~6,9°, masuk frame penuh; peta 7,7° off-axis, tetap terbaca).
const S4b = (f: number) => dolly([10, 2.2, 8], whipPan(f, 800, 12, [13.5, 1.8, 17], [14, 1.5, 14.5]), pushK(f, K(4, 88), 0.0035), { fov: 46 }); // rev7 (R4: kepala anggota TRI kanan terpotong tepi kanan f763 — look dasar x 14→13,5 (0,5 m ke barat), bingkai geser kiri, anggota kanan masuk frame). rev7.3 (stills uji f763: Nasution (penunjuk, beat f763) setengah-terpotong tepi kiri — fov 42→46 (half-angle 12°→13,4°, Nasution ~9° off-axis masuk penuh; anggota kanan tetap masuk). // rev6.2b: kamera [8,6,12,3]→[10,2,2,8] — f775 (kamera 8,6) Nasution 18,8° off-axis = DI LUAR frame pembuka S4b (hanya peta + anggota lingkaran). Kamera (10,8) di selatan: Nasution 7,63 m, 31%H, 7,7° off-axis (di frame); peta 9,85 m; TRI[1] walk-in 6,8° off-axis, 24%H. Whip peta→Nasution jadi sapuan 7,7° (halus, tetap terbaca). rev8: rate 0,0025→0,0035 (R5: S4 7,2/5% — CU statis, ekor).
// shot 5: evacuation road — low side view along the walking crowd, then a
// CLOSE-UP of Darma in the column looking back north toward the city
// (camera north of him: he faces the camera = faces the city).
const S5a = (f: number) => dolly([-6, 3, 22], [2, 2, 55], pushK(f, SHOT_STARTS_F[4], 0.005, 0.006), { fov: 50 }); // rev5 punch f858 = shot start, awal kolom pengungsian ("Bumi Hangus" f804-830 ada di ujung S4b, bukan di burst ini). rev7 (R4: S5 bigchange 34% — kurang 1 poin; rate 0,0025→0,004, push-in kecil untuk +1 poin). rev8: rate 0,004→0,005 (R5: S5 10,0/38% — ekor).
const S5b = (f: number) => {
  const z = darmaEvacZ(f / FPS);
  return dolly([DARMA_EVAC_X + 1.2, 2.7, z - 3.2], [DARMA_EVAC_X, 2.1, z], pushK(f, K(5, 77), 0.0025, 0.006, 25, punchAtFor("Pak", 2, 3)), { fov: 36 }); // rev5 punchAt f970 = "Pak" (ke-2) f973 − 3, n=25 (burst f970-995 menutup "Pak Dharma tinggal" f973-1000)
};
// shot 6: first torch — close on Darma + the torch at the shop wall, then wide
// as the fire spreads house to house
const S6a = (f: number) => { // rev8 (R5: kepala f1100 ~44%H, LEWAT plafon 40% — audit §3): vektor eye−look dikali ×1,10 DI DALAM S6a (eye awal (2,72,2,04,3,17) → (2,94,2,01,2,99); eye f1100 ≈ (2,62,2,05,3,25) → kepala prediksi 39,9%H, buktikan dari FRAME f1100, bukan char-size.py). rev8.1 (koordinator 11:30: ukur firsthand f1100 cap-top ~y700 → dagu ~y1480 = ~40,6%H — grid saya 40,5%H ±0,5, BORDERLINE di atas plafon 40%; mundurkan ke ×1,12 → kepala ~39,7%H; sekaligus obor tepi kanan sedikit lebih masuk frame). JANGAN geser angka mentah tanpa hitung — komentar rev4.1 di bawah sudah kedaluwarsa (kepala kini 44%H, bukan 42%H).
  const look: V3 = [0.5, 2.3, 5.0];
  const eye: V3 = [look[0] + (2.72 - look[0]) * 1.12, look[1] + (2.04 - look[1]) * 1.12, look[2] + (3.17 - look[2]) * 1.12];
  return dolly(eye, look, pushK(f, SHOT_STARTS_F[5], 0.0025), { fov: 36 });
}; // P8 rev4.1: rev4 sudah pusatkan look di wajah; tarik eye 2,21→2,89 m — kepala 32%→42% H (reaction shot; rev4 42%→55% H terlalu ketat, wajah memenuhi frame hingga obor + jam tak muat).
const S6b = (f: number) => { const u = easeOut(clamp01((f - K(6, 110)) / 67)); return dolly([10, 4, 22], [0 + 6 * u, 3, 8 + 6 * u], pushK(f, K(6, 110), 0.0025), { fov: 48, roll: rollWin(f, 1153, 1165, 1165, 1189) }); }; // rev5 roll 4° selama whip f1153-1165, kembali 0 di f1189
const S6b2 = (f: number) => { const rz = 12 + 8 * smooth(clamp01((f - 1220) / 72)); const base: V3 = [-1, 2, 12]; const run: V3 = [-2, 2, rz]; const w = f < 1250 ? 0 : f < 1262 ? whipEase((f - 1250) / 12) : 1; const look: V3 = [base[0] + (run[0] - base[0]) * w, base[1] + (run[1] - base[1]) * w, base[2] + (run[2] - base[2]) * w]; return dolly([6, 2.5, 16], look, pushK(f, K(6, 177), 0.0035, 0.006), { fov: 46 }); }; // rev7 (R4: S6 motion 11,1 — kurang 0,9; rate 0,0025→0,0035). // rev5 punch f1220 = shot start ("lautan api" f1246-1256 di ujung burst); rev6 Tier B: pelari FOLK[3] BERGERAK ke selatan (z 12→20, f1220-1292 — bukan lari di tempat) + whip-pan ke-2 f1250-1262 mengikuti pelari (fxSmear cast.ts), lalu tracking pelari sampai akhir angle
// shot 7: sea of fire — high aerial over the burning 12 km line, then a LOWER
// oblique that includes the evacuation road (P19: api menyebar + warga pergi
// dalam satu frame — QA-P32: aerial murni tanpa karakter = hitungan objek)
const S7a = (f: number) => dolly([0, 80, 62], whipPan(f, 1335, 12, [0, 0, 10], [20, 0, 10]), pushK(f, SHOT_STARTS_F[6], 0.004, 0.006), { fov: 46 }); // rev5 punch f1292 = shot start; rev6 Tier B: whip-pan f1330-1342 (look menyapu ke timur garis api + kembali ke tengah — out-and-back agar papan "12 KM" tetap terbingkai penuh sesudah whip; fxSmear cast.ts). rev7: rate 0,0025→0,004 (Aturan 26 S7 8,3/6% — aerial statis) + whip digeser +5f (f1335).
const S7b = (f: number) => dolly([18, 14, 44], [0, 2, 26], pushK(f, K(7, 90), 0.004, 0.006), { fov: 50, roll: rollWin(f, 1382, 1406, 1432, 1456) }); // rev5 punch f1382 = shot start ("merah" f1381) + roll 4° f1382-1456. rev7: rate 0,0025→0,004 (Aturan 26 S7).
// shot 8: depot at [-18, 34] — CU dua pemuda di ambang pintu (penyebab:
// menyalakan sumbu), then wide on the blast (klimaks sendiri, P25)
const S8a = (f: number) => dolly([-14.25, 2.52, 40.6], [-17.5, 2, 38], pushK(f, SHOT_STARTS_F[7], 0.0025, 0.006), { fov: 46 }); // rev5 punch f1456 = shot start. rev8 (R5 §9.9 + audit §9: papan timeline terpotong + kepala guard terpotong f1483): pull-back eye ×1,3 — eye (-15,2,4,40) → look + 1,3·(eye−look) = (-14,25,2,52,40,6) (kepala TRI[0] prediksi 86%→72%); rotY timeline → 0 di world.ts (papan W X% -42→5). JANGAN geser look barat (kepala → 98%).
// P8 rev6 (R3 gate: f1533 = dinding pintu gudang + rumput, TANPA sumbu):
// akar = (a) TIDAK ADA geometri sumbu di world.ts (hanya billboard fxBurst
// statis di titik nyala); (b) insertCU membidik titik nyala STATIS dari
// 1,65 m — bingkai 1,2 m diisi pintu M.dark navy 2 m di belakangnya,
// sementara percikan SUDAH BERJALAN 4,4 m dari titik bidik. Perbaikan:
// sumbu DIBANGUN (world.ts: silinder + bola percikan bergerak) dan kamera
// TRACKING percikan (bukan titik statis). Percikan menyala penuh 101f
// (f1456–1557, 0,15 m/f — di bawah batas glide 25 px/f); insert 47f ini
// menangkap 7 m terakhirnya (dari sudut gudang ke ujung timur).
/** Posisi percikan sumbu gudang (sumber tunggal — dipakai story.ts kamera/DOF,
 *  world.ts bola percikan, cast.ts fxBurst). */
export const fuseSpark = (f: number): V3 => {
  // rev6 (stills uji f1533: kamera tracking diagonal MENABRAK rumah (−8,28)
  // + arah TERBALIK — percikan harus berjalan MENUJU gudang, tiba di pintu
  // f1557 lalu ledakan; rute lama menjauhi gudang): sumbu LURUS ke utara
  // x=−18, z 50→37,5 (12,5 m, tanah lapang — grid rumah hanya s.d. gz=36).
  // f1456 (u=0): (−18,50) — jauh di selatan gudang; f1557 (u=1): (−18,37,5)
  // — pintu gudang. Kamera tracking (offset +2,8/+2,0/+3,2) menempuh
  // (−15,2,53,2)→(−15,2,40,7) — juga tanah lapang, tanpa rumah.
  const u = clamp01((f - 1456) / 101);
  return [-18, 0.5, 50 - 12.5 * u];
};
const S8fuse = (f: number) => { const s = fuseSpark(f); return dolly([s[0] + 2.8, 2.5, s[2] + 3.2], [s[0], 0.5, s[2]], pushK(f, K(8, 54), 0.0035), { fov: 40 }); }; // rev6: tracking percikan dari tenggara (sumbu lurus utara-selatan di tanah lapang, pintu gudang jadi latar — bukan isi frame); kamera bergerak 12,5 m/47f mengikuti percikan = diff kontinu (S8fuse lama = dinding statis → still S8 22%)
const S8b = (f: number) => dolly([-2, 6, 52], [-18, 4, 34], pushK(f, K(8, 101), 0.0025), { fov: 50, roll: shakeK(f, K(8, 101), K(8, 101) + 40, 0.02 * blastAt(f / 30), 1.2) }); // rev5: shakeK 63f→40f (f1557-1597) + amp 0,02·blastAt (decay dgn blast, bukan wobble konstan)
// shot 9: dawn hill — from behind-above the survivors toward the smoking city,
// then the CALLBACK close-up: same framing as S1a, Darma calm (relief)
const S9a = (f: number) => dolly([0, 8, 78], [0, 3, 30], pushK(f, SHOT_STARTS_F[8], 0.0015, 0.006, 30, punchAtFor("bakar")), { fov: 46 }); // rev8 (R5: S9 GAGAL 4,4/2% — regresi dari R4 11,1/28%; PENENTU ronde 6): punch "bakar" DIKEMBALIKAN persis R4 (0,006, n=30, punchAt f1649) dengan rate dasar TETAP 0,0015 (bukan 0,003 R4): burst f1649–1679, settle 36f sebelum cut f1715; prediksi audit f1710 21,4%H, margin kamera→Darma 4,0 m (R4: 0,3 m — itu yang membunuh K6; kini aman). JANGAN 0,0022 tanpa punch (15,7%H); JANGAN 0,0022+punch n=30 (39,4%H). // KOREKSI komentar rev7: "Darma ~28%H" SALAH — hitungan 10,6%H, verdict firsthand ~12%H (audit D1); z≈71,6-nya benar, %H-nya klaim target sebagai hasil. Buktikan still f1649/f1665/f1700/f1710/f1714 (burst + settle, tanpa smear/wash oranye).
const S9b = (f: number) => dolly([1.74, 7.77, 66.43], [0, 7.28, 64], pushK(f, K(9, 95), 0.0022, 0.006, 12, punchAtFor("lagu.")), { fov: 36 }); // rev8.2: rate 0,0025→0,0022 (ekor f1755 ≤40%H, f1749 tetap ≥35%H — buktikan still) + expr shock f1725+ di cast.ts case 9 (bar chef f06 §8.5). rev5 punchAt f1739 = "lagu." f1746 − 7 (desain f1740, 1f pembulatan), n=20. CUT (bukan whip — K6: desain §4.4 larang whip ke/dari CU wajah; punch n=20 menandai punchline). rev7: rate 0,0025→0,0035 (Aturan 26 S9 11,1/28% — kompensasi punch S9a yang dihapus untuk K6). rev8 (R5: kepala f1749 ~42%H LEWAT band + "O" melayang): rate 0,0035→0,0025 + punch "lagu." n=20→12 (prediksi f1749 ≤40%H ~39,5%H; punch n=12 membantu lebih dari rate — hitung ulang di still) + look.y 7,55→7,28 (P29 — KOREKSI ARAH, lihat S1a: desain/audit "+0,27" salah tanda, terbantah still f50 batch #1; turunkan bidik agar mata naik ~11%H keluar pita subtitle). Beat dagu-angkat di cast.ts case 9 (headTilt -0,15→+0,10 f1740–46) — "O" f1747–51 kini terbaca menyanyi, bukan melayang; siklus mouthFor DIPERTAHANKAN (audit D3: "O" = siklus kata "lagu.", BUKAN sisa punch "bakar").
// shot 10: Bandung today — street close WITH characters (twist: Darma TUA di
// tikungan — pria yang sama 80 tahun kemudian), then mid, then crane wide.
// P23: S10a lama 4,87 dtk DIPECAH jadi 3 angle (3,67 + 2,40 + 2,00 dtk).
const S10a = (f: number) => dolly([3, 2, 14.5], [-1, 2.0, 13], pushK(f, SHOT_STARTS_F[9], 0.004), { fov: 40 }); // P8 rev4.1 (R2 gate, f1838): look LAMA [2,5,1,4,10] — Darma tua (-1,0,13) 4 m dari titik bidik, ~20° off-axis kiri (di tepi, tampak kecil). Look BARU TEPAT di Darma tua (tubuh 87% H, kepala 20% H) — kota modern di latar; papan BANDUNG dibaca penuh di S10b (orbit), bukan di sini. rev7: rate 0,0025→0,004 (Aturan 26 S10 6,3/4%).
// P8 restudy P1 (checklist butir 3): S10b = ORBIT (bukan dolly statis) —
// kamera mengelilingi jalan modern (sweep 25°) sambil Darma tua menatap kota.
const S10b = orbitG([0, 4, 6], 36.3, 1.23, 2.28, 8, 46, K(10, 110), 72, 0.005); // rev5: orbitG (glide, bukan easeOut bridge) + sweep 25°→35° + pushRate 0,0035. rev7 (R4: Aturan 26 S10 6,3/4% — orbit lambat; sweep 1,85→2,05 (+47°) + pushRate 0,0035→0,005 — orbit lebih cepat + push-in lebih kuat). rev8: a1 2,05→2,28 (sweep 47°→~60°; pushRate tetap 0,005). KOREKSI premis: "sweep 2,05" adalah sudut AKHIR a1, bukan besar sweep (audit D6).
const S10c = (f: number) => {
  const u = glide((f - K(10, 182)) / 40);
  return dolly([20, 16 + 6 * u, 70], [0, 6 - 4 * u, 0], pushK(f, K(10, 182), 0.0025), { fov: 46 - 2 * u });
}; // rev5: crane glide 40f (y 16→22, look y 6→2, fov 46→44) lalu hold-creep

const CAMS: Record<number, Key[]> = {
  1: [
    { f: SHOT_STARTS_F[0], s: S1a },
    { f: K(1, 100), cut: true, s: S1b },
    { f: K(1, 166), dur: 12, whip: true, s: S1b2 }, // rev5: WHIP 12f (bukan cut) + fxSmear cast.ts f166-178 + roll 4° di S1b2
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
    { f: K(6, 140), cut: true, s: S6b2 }, // rev8 (R5 §9.8: S6b opening ~67f jalan kosong — look S6b menyapu ke TIMUR sementara pelari di barat, di luar frame kiri; BUKAN karena pelari belum jalan — audit §8): S6b2 tracking pelari mulai 37f lebih cepat (≈f1183), S6b tinggal 30f. S6b2 sendiri tetap memakai timing internal f1220 (runner mulai jalan + punch "lautan api") — kamera hanya tiba lebih awal di base (-1,2,12).
  ],
  7: [
    { f: SHOT_STARTS_F[6], s: S7a },
    { f: K(7, 90), cut: true, s: S7b },
  ],
  8: [
    { f: SHOT_STARTS_F[7], s: S8a },
    { f: K(8, 54), cut: true, s: S8fuse }, // rev6: tracking sumbu f1510-1557 (1,57 dtk), cut — sebelum ledakan (bukan lagi insertCU statis)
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
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAtF(f);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(d[0], d[1], d[2]), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a; // meter di jarak look utk 3 px x a (port bridge camAt)
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens: depth of field ----------------
// Blur OFF TOTAL (perintah L, Fase 1 #8): SEMUA entri DOF cInf 0 — DOF
// dimatikan total; entri + focus dipertahankan sebagai struktur (cInf 0 =
// LensBlur no-op). JANGAN kembalikan nilai 5-12 tanpa perintah L.
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: SHOT_STARTS_F[0], cInf: 0, focus: () => [0.5, 2.28, 5.0] }, // Darma close-up, shop soft behind (rev8: ikut look.y S1a 2,28 — koreksi arah, lihat S1a)
  { f: K(1, 100), dur: 40, cInf: 0, focus: () => [0, 2.5, 6] },
  { f: K(1, 166), cInf: 0, focus: () => [0.5, 2.2, 5.5] }, // low angle from the street
  { f: SHOT_STARTS_F[1], cInf: 0 }, // divided-city aerial, sharp
  { f: K(2, 97), cInf: 0, focus: () => [0, 1.6, 3] }, // ground at the line
  { f: K(2, 177), cInf: 0 },
  { f: SHOT_STARTS_F[2], cInf: 0, focus: () => [-13.6, 1.5, -10.5] }, // ultimatum close-up (rev6: look TETAP S3a)
  { f: K(3, 115), cInf: 0, focus: () => [-10.5, 2.6, -12] }, // wall clock (rev6)
  { f: SHOT_STARTS_F[3], cInf: 0, focus: () => [14, 1.5, 18] }, // council pavilion
  { f: K(4, 88), cInf: 0, focus: () => [14, 1.8, 17] },
  { f: SHOT_STARTS_F[4], cInf: 0, focus: () => [2, 2, 55] }, // evacuation crowd
  { f: K(5, 77), cInf: 0, focus: (f) => [DARMA_EVAC_X, 2.3, darmaEvacZ(f / FPS)] }, // Darma looks back
  { f: SHOT_STARTS_F[5], cInf: 0, focus: () => [0.6, 1.8, 6.0] }, // torch / shop wall
  { f: K(6, 110), cInf: 0, focus: () => [0, 3, 8] },
  { f: K(6, 140), cInf: 0, focus: () => [-1, 2, 12] }, // street + fleeing figures (rev8: ikut K(6,140) — S6b2 mulai f1183)
  { f: SHOT_STARTS_F[6], cInf: 0 }, // sea-of-fire aerial, sharp
  { f: K(7, 90), cInf: 0 },
  { f: SHOT_STARTS_F[7], cInf: 0, focus: () => [-17.5, 2, 38] }, // depot doorway CU
  { f: K(8, 54), cInf: 0, focus: (f) => fuseSpark(f) }, // sumbu (rev6: tracking percikan)
  { f: K(8, 101), cInf: 0, focus: () => [-18, 4, 34] }, // blast wide
  { f: SHOT_STARTS_F[8], cInf: 0, focus: () => [0, 3, 30] }, // dawn hill, city behind soft
  { f: K(9, 95), cInf: 0, focus: () => [0, 7.28, 64] }, // Darma callback close-up (rev8: ikut look.y S9b 7,28 — koreksi arah, lihat S9b)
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
