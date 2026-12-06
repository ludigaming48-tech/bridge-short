// Timeline of the Titanic short — RETIME TIGOR (5 Des 2026): 10 shots timed to the VO lines of
// NASKAH-07-TITANIC-V2.md (pengintai muda di sarang gagak — cerita fiksi;
// sains 69,5%; punchline callback "Lautnya tenang").
//
// ---- SATU TABEL BATAS SHOT (TIGOR, VO final ElevenLabs) ----
// Batas shot = line starts dari words_est_titanic_tigor.json (185 token,
// sha e0bb0139…; kata pertama "Tengah" 0.0, kata terakhir "pendek."
// 74.167-74.507; VO 74,684 dtk, total video 79,0 dtk = 2370 frame):
//   0 / 7,146 / 15,311 / 22,577 / 29,683 / 37,765 / 43,594 / 54,738 / 64,809 / 74,507 dtk
//   (+ 79,0 akhir) = frame 0/214/459/677/890/1133/1308/1642/1944/2235/2370.
// Retime dari v2 (Whisper atas VO Edge Ardi, 67,5 dtk, 2025 frame):
// semua batas bergeser +1,9 s.d. +12,4 dtk. Semua titik lin fisika +
// key frame CAMS + entri DOF di-re-key ke batas ini (offset v2 dipertahankan).
// BREAK_T = 47,253 ("patah" onset 47,253 dtk, baris 7 — terverifikasi dari
// words_est; SFX break_splash mix-titanic-tigor.wav di-anchor 47,253).
//
// PETA SHOT v2 (10 baris v2; urutan BERUBAH dari v1):
//   1 HOOK — BARU: close-up wajah pengintai muda BESAR di sarang gagak
//     (kepala ~20-23% tinggi frame di angle 2), mata terbelalak (expr
//     shock), laut hitam + bulan di belakang, slow push-in. Scene 1 v1
//     (kapal wide) DIGANTI — studi menuntut karakter besar di pembuka.
//     Look point [27,22,6,0] (bukan wajah 23,1): wajah duduk di sepertiga
//     atas frame, bukan tengah — still test estimasi f=98 menunjukkan
//     wajah di ~55% + langit mati di atasnya.
//   2 Southampton siang, kapal di dermaga (scene 2 v1).
//   3 Ruang radio + ladang es (scene 4 v1).
//   4 Pengintai menunjuk + tabrakan (scene 5 v1; kamera angle 1 DIPERBAIKI
//     — S5a v1 membidik [10,24,0] dan pengintai di (27,22,0) TIDAK masuk
//     frame; kini kamera membidik sarang gagak langsung).
//   5 Potongan melintang lambung: 16 sel, 5 depan terisi air biru, kapal
//     mulai miring (scene 3 v1; kamera DIPERBAIKI — S3a/S3b v1 membidik
//     x=0/8 sehingga sel banjir di x -28..-10 TIDAK masuk frame; kini
//     kamera membidik x≈-19/-18, sel banjir di tengah frame).
//   6 Sekoci (scene 7 v1).
//   7 Kapal patah dua + tenggelam (scene 6 v1; BREAK_T 47,253 = "patah dua"
//     ~46% baris 7 — onset kata "patah" 47,253 dtk, Tigor).
//   8 SAINS — DIAGRAM = DUNIA (obat shot 8 Pisa): close-up potongan
//     lambung, air BIRU MENYALA meluber melewati puncak sekat ke sel
//     berikutnya (spillAt), TANPA teks/angka. Bukan papan diagram.
//   9 Bangkai di dasar laut (scene 9 v1).
//   10 Matahari terbit + Carpathia menjauh, penutup golden (scene 10 v1).
// SCENE VARIETY: 10 scene BERBEDA. CAPTION BAND: subjek utama dijaga di
// 2/3 atas frame; pita bawah ~340 px (dari 1920) dibiarkan relatif kosong
// untuk layer caption Bahasa Indonesia (sistem caption mengikuti pola
// Pisa v2 — TIDAK dibangun sendiri di video ini).
// continuous slow push-ins; big reframes are cuts; no hand-held float.
// Label DIEGETIK (P7, F1): nama di lambung (TITANIC / CARPATHIA), papan
// dermaga (SOUTHAMPTON + 1912), pelat model (16 KOMPARTEMEN), pelat
// ekspedisi (1985) — teks yang hidup di dunia 1912, BUKAN overlay.
// Shot 8 spillover TETAP TANPA teks/angka. Watermark "INK THE ARCHIVE"
// overlay di Titanic.tsx (bukan dunia 3D). Blur OFF total (F1 H5): cInf 0
// di SEMUA entri DOF.
export const FPS = 30;
export const TOTAL = 2370;
export type V3 = [number, number, number];

/** Batas awal tiap shot dalam detik (Tigor — lihat header). */
export const SHOT_STARTS_S = [0.0, 7.146, 15.311, 22.577, 29.683, 37.765, 43.594, 54.738, 64.809, 74.507, 79.0];
/** Batas awal tiap shot dalam frame, diturunkan dari SHOT_STARTS_S. */
export const SHOT_STARTS_F = SHOT_STARTS_S.map((s) => Math.round(s * FPS));

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
/** P0-2 (PANDUAN-MIRIP-REFERENSI §3.2): SNAP — gerakan lengan/menunjuk/angkat
 * selesai dalam 5 frame (~0,17 dtk) lalu HOLD di pose akhir sampai beat berikut.
 * Pola: pose = snap(clamp01((f - f0) / 5)) — BUKAN easeOut atas durasi penuh.
 * Kurva: naik cepat (x^0.6) + overshoot ~5% di ujung (sinus kecil, puncak
 * x≈0,95, ~1 frame) lalu kembali ke 1 = HOLD. Ekspresi wajah TIDAK memakai
 * snap — wajah berubah per beat lewat ramp lambat (smooth) agar tidak berkedip. */
export const snap = (u: number) => {
  const x = clamp01(u);
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return Math.pow(x, 0.6) * (1 + 0.08 * Math.sin(x * Math.PI * 0.5));
};
const lin = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
};

// ---------------- sinking physics (tau = story time in seconds) ----------------
// The ship sails upright until the collision (~29.683 s, end of shot 4), heels to
// starboard, then pitches bow-down through shot 7 and breaks in two at ~47.253 s
// ("patah dua" in line 7, 43.594-54.738 s). After the break the bow half goes
// down fast, the stern half hangs a moment, then follows.
export const BREAK_T = 47.253;
export const listAt = (t: number) =>
  lin([[0, 0], [29.683, 0], [32.243, 2], [37.765, 8], [43.594, 10], [47.253, 10], [54.738, 0], [79, 0]], t);
export const pitchAt = (t: number) =>
  lin([[0, 0], [43.594, 0], [45.554, 6], [47.253, 18], [49.153, 34], [54.738, 0], [79, 0]], t);
export const sinkAt = (t: number) =>
  lin([[0, 0], [43.594, 0], [45.554, 1.5], [47.253, 4], [49.153, 12], [54.738, 30], [79, 30]], t);
// stern half after the break: rises, hangs vertical-ish, then goes down (shot 7 tail)
export const sternPitchAt = (t: number) =>
  lin([[0, 0], [BREAK_T, 0], [48.353, -14], [49.353, -28], [54.738, -30], [79, -30]], t);
export const sternSinkAt = (t: number) =>
  lin([[0, 0], [BREAK_T, 4], [49.153, 6], [51.153, 16], [54.738, 30], [79, 30]], t);
// cutaway flood (shot 5): the 5 forward compartments fill during the shot
export const floodAt = (t: number) =>
  lin([[0, 0], [29.683, 0], [37.765, 1], [79, 1]], t);
// spillover (shot 8, diagram = dunia): water crests the bulkhead tops and
// spills from cell 5 into cell 6 through shot 8 (54.738-64.809 s)
export const spillAt = (t: number) =>
  lin([[0, 0], [54.738, 0], [58.118, 0.7], [64.809, 1], [79, 1]], t);
// iceberg: drifts slowly toward the ship's path, bobs on the swell (shots 3b-4)
export const iceDriftAt = (t: number) => lin([[0, 0], [18.2, 0], [29.683, 6], [37.765, 9], [79, 9]], t); // 18,2 = cut S3b (onset "Tapi")
// distress rocket (shot 7): fired BREAK_T+0,4 = 47,653 s, climbs and bursts red;
// jendela [47,653, 54,738) = sampai awal S8. (SFX rocket_whoosh di mix mulai
// 45,321 "pukul" L7 — visual menyusul 2,33 dtk kemudian, pola yang sama
// seperti v2: whoosh 38,10 vs visual 39,5.)
export const rocketAt = (t: number) => {
  if (t < 47.653 || t >= 54.738) return { y: -100, burst: 0 };
  const u = (t - 47.653) / 1.6;
  return { y: 14 + 26 * Math.min(1, u), burst: smooth((u - 1) / 0.25) * (1 - smooth((t - 50.353) / 1.2)) };
};
// lifeboats drift away from the sinking ship (shots 6-7)
export const boatDriftAt = (t: number) => lin([[0, 0], [37.765, 0], [54.738, 14], [64.809, 26], [79, 30]], t);

// ---------------- shots ----------------
// Checklist #7 (v3): six light presets (bridge/lights.ts). SHOTS.light is the
// shot's PRIMARY preset; lightAt() below refines it per SUB-SHOT (S7 has
// three: night S7a, storm S7b, dusk S7c; S3/S5 split indoor/night).
// Night is still a per-shot override in world.ts (moon/stars/dimmed rig) —
// the presets carry the colours, the `night` flag carries the dimming.
export type Light = "day" | "golden" | "night" | "storm" | "dusk" | "indoor";
export type ShotDef = { id: number; a: number; b: number; light: Light; night: boolean };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 214, light: "night", night: true },     // hook: lookout close-up, moon + black sea (BARU v2)
  { id: 2, a: 214, b: 459, light: "day", night: false },    // 10 Apr 1912: departure from Southampton
  { id: 3, a: 459, b: 677, light: "indoor", night: true },  // radio room + ice field
  { id: 4, a: 677, b: 890, light: "night", night: true },   // lookout pointing + iceberg collision
  { id: 5, a: 890, b: 1133, light: "indoor", night: true }, // cutaway: 16 compartments, 5 forward flooded
  { id: 6, a: 1133, b: 1308, light: "night", night: true }, // lifeboats on the dark sea
  { id: 7, a: 1308, b: 1642, light: "night", night: true }, // sinking: bow down, breaks in two
  { id: 8, a: 1642, b: 1944, light: "indoor", night: true },// DIAGRAM = DUNIA: glowing spillover over bulkheads
  { id: 9, a: 1944, b: 2235, light: "night", night: true }, // twist: the wreck on the seabed (1985)
  { id: 10, a: 2235, b: TOTAL, light: "golden", night: false }, // sunrise, Carpathia sails away (silent outro — CTA Baris 10 DIBUANG)
];
/** colorScript v3 (6 preset — lolos ≥3): night S1/S3b/S4/S6/S7a/S9 · day S2 ·
 *  indoor S3a/S5/S8 · storm S7b · dusk S7c · golden S10. Sub-shot ranges
 *  [startF, endF) — lightAt falls back to the shot's primary preset. */
const LIGHT_RANGES: [number, number, Light][] = [
  [0, 214, "night"], [214, 459, "day"],
  [459, 546, "indoor"], [546, 677, "night"],
  [677, 890, "night"],
  [890, 1133, "indoor"],
  [1133, 1308, "night"],
  [1308, 1418, "night"], [1418, 1530, "storm"], [1530, 1642, "dusk"],
  [1642, 1944, "indoor"],
  [1944, 2235, "night"],
  [2235, TOTAL, "golden"],
];
export const lightAt = (id: number, f: number): Light => {
  for (const [a, b, l] of LIGHT_RANGES) if (f >= a && f < b) return l;
  return SHOTS[id - 1].light;
};
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
/** hard cuts only (no crossfades): one layer per frame */
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; whip?: boolean; lin?: boolean; s: (f: number) => Shot }; // P7 FIX8 (B1): lin=true = interpolasi LINIER (kecepatan sudut konstan; glide membuat ujung ~0 = still).
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
/** Checklist #3: whip ease — easeInOutCubic, much steeper in the middle than
 *  glide (smootherstep): the camera spends most of a 5-7f whip at full speed.
 *  Used only for keys with whip: true. */
const whipEase = (u: number) => { const x = clamp01(u); return x < 0.5 ? 4 * x * x * x : 1 - ((-2 * x + 2) ** 3) / 2; };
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
    const u = (f - k.f) / (k.dur ?? 24);
    const ease = k.whip ? whipEase : k.lin ? clamp01 : glide;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), ease(u));
  }
  return cur;
};
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
/** P7 (port p5-pompeii-v3 H1/H4): getar kamera — jitter roll kecil yang
 *  deterministik (sin), aktif hanya di jendela [f0, f1] (saat tabrakan /
 *  kapal patah). Di luar jendela = 0. Dipakai lewat `roll:` di dolly().
 *  Catatan jujur: shakeK hanya menggoyang ROLL, bukan pos/look. */
const shakeK = (f: number, f0: number, f1: number, amp: number, freq: number) =>
  f >= f0 && f <= f1 ? amp * Math.sin((f - f0) * freq) : 0;
/** Checklist #3: shakeK DIPERLUAS — offset look/pos (bukan hanya roll).
 *  shakeXY(f, f0, f1, amp, freq) mengembalikan [dx, dy] dalam satuan dunia
 *  untuk ditambahkan ke `look` (atau pos): amp 0.04 ≈ 3 px @1080p pada
 *  jarak ~30 m, decay linear ke 0.5x di ujung jendela. Dipakai S4b + S7b. */
export const shakeXY = (f: number, f0: number, f1: number, amp: number, freq: number): [number, number] => {
  if (f < f0 || f > f1) return [0, 0];
  const decay = 1 - 0.5 * ((f - f0) / Math.max(1, f1 - f0));
  return [amp * decay * Math.sin((f - f0) * freq), amp * 0.7 * decay * Math.cos((f - f0) * freq * 1.3)];
};
/** Checklist #3: whip roll — tendangan roll selama jendela whip [f0, f0+dur]
 *  (amp rad, puncak di tengah whip). Dipakai bersama key whip: true
 *  (S3b→S3b2). Catatan jujur: overlay smear-blur selama whip TIDAK
 *  dibangun (pipeline ini tidak punya motion-blur pass) — whip = pan 6f
 *  + roll + fov punch; blur-nya hanya dari kecepatan pan itu sendiri. */
export const whipRoll = (f: number, f0: number, dur: number, amp: number) =>
  f >= f0 && f <= f0 + dur ? amp * Math.sin(Math.PI * (f - f0) / dur) : 0;
/** Checklist #3: orbit — kamera mengelilingi subjek. center = titik yang
 *  dibidik, radius = jarak orbit, a0→a1 = sudut (rad, di bidang XZ),
 *  [f0, f1] = jendela, y = tinggi kamera di atas center. Mengembalikan Shot
 *  function yang dipakai sebagai key (dur = f1-f0, tanpa cut). */
export const orbit = (center: V3, radius: number, a0: number, a1: number, f0: number, f1: number, y: number, fov = 46): ((f: number) => Shot) =>
  (f: number) => {
    const a = a0 + (a1 - a0) * glide((f - f0) / Math.max(1, f1 - f0));
    return { pos: [center[0] + radius * Math.cos(a), center[1] + y, center[2] + radius * Math.sin(a)], look: center, fov };
  };
/** P7 FIX8 (B1): orbit LINIER — seperti orbit() tapi sudut jalan KONSTAN
 *  (bukan glide: kecepatan ~0 di ujung = still). Dipakai S3a/S4a/S4a2/S5b/S9b. */
export const orbitLin = (center: V3, radius: number, a0: number, a1: number, f0: number, f1: number, y: number, fov = 46): ((f: number) => Shot) =>
  (f: number) => {
    const a = a0 + (a1 - a0) * clamp01((f - f0) / Math.max(1, f1 - f0));
    return { pos: [center[0] + radius * Math.cos(a), center[1] + y, center[2] + radius * Math.sin(a)], look: center, fov };
  };
/** Checklist #6: insertCU — hitung posisi kamera untuk insert close-up:
 *  subjek setinggi charH meter harus = pctH% tinggi frame pada fov.
 *  dir = arah unit dari subjek ke kamera. Mengembalikan { pos, look } untuk
 *  dipakai di fungsi kamera sub-shot (dolly dengan pushK di atasnya). */
export const insertCU = (subject: V3, pctH: number, fov: number, dir: V3, charH: number): { pos: V3; look: V3 } => {
  const dist = charH / (2 * (pctH / 100) * Math.tan((fov * Math.PI) / 360));
  const n = Math.hypot(dir[0], dir[1], dir[2]) || 1;
  return { pos: [subject[0] + (dir[0] / n) * dist, subject[1] + (dir[1] / n) * dist, subject[2] + (dir[2] / n) * dist], look: subject };
};
/** Checklist #6: charPctH — % tinggi frame yang ditempati subjek setinggi
 *  charH meter pada jarak dist dan fov. Dipakai QA (char-size.py + laporan):
 *  FAIL bila <30% H di shot aksi. */
export const charPctH = (dist: number, charH: number, fov: number) =>
  (charH / (2 * dist * Math.tan((fov * Math.PI) / 360))) * 100;
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });

// The ship is ~70 m long on the X axis (bow +X), waterline y=0, deck y=5,
// funnels top y=20, masts y=26. In 9:16 the ship is shot mostly bow-on 3/4
// (length receding into depth) — a full side-on 70 m ship cannot fit the
// narrow frame. Close-ups (deck, cutaway, radio room) move in tight.
// The lookout stands in the crow's nest at (27, 21.5, 0); his face centre is
// ~[27, 23.1, 0] and his head is ~0.48 units tall, so a head >=20% of frame
// height needs camera distance <= ~3.3 at fov 40. The look point is the
// chin/neck [27, 22.6, 0] so the face sits in the upper third, not dead
// centre (still-test fix, see header).
// ---------------- camera v3 (30 sub-shot, checklist #1-3, #6) ----------------
// Kerapatan v3: 30 sub-shot / 79 dtk ≈ 2,6 dtk/shot; TIDAK ADA sudut >4 dtk
// (P23 — S7b/S8b/S9b/S5b2 yang >4 dtk punya ≥2 peristiwa berurutan).
// pushK ≥0,0025/f = lantai baru (#2) KECUALI S4a (pengecualian P21-fix,
// lihat S4a — coba lantai, verifikasi via stills). Kamera SELALU bergerak:
// tiap sub-shot punya pushK / pan / tracking / orbit / whip / shake.
// %H dihitung charPctH(dist, charH, fov): wajah 0,48 m, badan 1,9 m,
// tubuh-duduk 1,0 m. Semua DOF cInf 0 (Blur OFF total).
// The ship is ~70 m long on the X axis (bow +X), waterline y=0, deck y=5,
// funnels top y=20, masts y=26. In 9:16 the ship is shot mostly bow-on 3/4
// (length receding into depth) — a full side-on 70 m ship cannot fit the
// narrow frame. Close-ups (deck, cutaway, radio room) move in tight.
// The lookout stands in the crow's nest at (27, 21.5, 0); his face centre is
// ~[27, 23.1, 0] and his head is ~0.48 units tall, so a head >=20% of frame
// height needs camera distance <= ~3.3 at fov 40. The look point is the
// chin/neck [27, 22.6, 0] so the face sits in the upper third, not dead
// centre (still-test fix, see header).
// shot 1 (v3): hook — telescope raise (medium) -> push-in CU (scan) -> shield + shock (CU held)
// S1a: P21-fix DIPERTAHANKAN (pushK 0.0075 + pan easeOut 0,8 — hook 0-3 dtk
// hampir diam di v2, pan adalah kontributor utama diff). S1a2: glide 51f ke
// CU (dist 7,6 -> 2,2 m, wajah ~30% H). S1b: v2 S1b, pushK 0.0012 -> 0.0025.
const S1a = (f: number) => dolly([24.2, 21.8, 3.4], [26.7, 22.6, -0.4], pushK(f, 0, 0.008), { fov: 44 }); // P7 FIX2 (F2-1): ORBIT samping sumbu tiang — kamera lama [28,4,19,5,2] memandang SEPANJANG garis muka→tiang (dot 0,94, tiang belah muka f26/f800). Kini di sisi −x/+z, tegak lurus garis muka→tiang: f26 kepala ~16%H, tiang di tepi kanan (gap 0,43 ndc dari muka). pushK 0,008 (0,009 memotong puncak kepala f103).
const S1a2 = (f: number) => dolly([23.0, 22.1, 4.3], [26.55, 22.15, 0.0], 1, { fov: 52 }); // P7 FIX2 (F2-1/F2-11): ORBIT + wide — kandidat C4 (probe cam-probe.js): muka 8,3%H, tiang gap 0,14 ndc dari muka, plat "30 METER" UTUH (semua sudut IN), lonceng 7,7%H. Re-aim midpoint fix1 GAGAL TOTAL (tiang di tengah muka).
const S1b = (f: number) => dolly([25.2, 22.5, 1.6], [26.7, 22.7, -0.5], pushK(f, 103, 0.0012), { fov: 42 }); // P7 FIX9 (M1): pushK 0,0015->0,0012 — kepala f179 ~31%H (vonis fix8 klaim ~40%H, overestimate firsthand) + margin di bawah plafon; target ~29-31%H (referensi chef ~30%H). // P7 FIX8 (B1): pushK 0,005 DIBATALKAN -> 0,0015 — probe f179: pushK 0,005 = kepala ~50%H (di atas plafon 40%, topi di tepi); kepala mulai ~34%H di f103, jadi pushK maks 0,002 agar ≤40%H. 0,0015 = kompromi (gerak >1,4 asli, kepala ~37%H di f179). // P7 FIX3 rev2 (15:47): PUSH-IN — pull-back 4,2 m kebablasan: kepala 17%H (di bawah band CU 22–40%, referensi chef ~30%H). Jarak 4,2→2,6 m (target ~28%H, aman ≤40%). Arah pandang sama (orbit −x/+z), tiang tetap OUT.
// shot 2 (v3): departure — gangplank tracking -> ticket CU -> orbit on deck
const S2a = (f: number) => { // TRACKING keluarga naik gangplank (bukan wide dermaga v2): kamera mengikuti dari [-8,4,20] ke [-3,9,10] sambil look naik ke dek (17% -> 37% H)
  const u = smooth((f - 214) / 76);
  return dolly([-8 + 5 * u, 4 + 5 * u, 20 - 10 * u], [2, 2.5 + 5 * u, 12 - 7 * u], pushK(f, 214, 0.005), { fov: 46 }); // P7 FIX8 (B1): pushK 0,0025->0,005.
};
const S2a2 = (f: number) => dolly([3.5, 8.4, 8.5], [2, 7.8, 4.5], pushK(f, 290, 0.005), { fov: 40 }); // P7 FIX9 (C3-REVERT, 06:2x): pushK 0,007 DIBATALKAN -> 0,005 — probe f325 firsthand: lum 119,3 (+0,2 saja, tetap <120), slab gelap tepi kanan TIDAK ter-crop, KEDUA kepala terpotong tepi (penumpang kiri + perwira atas); tiket sudah 1,23× via toon.ts C2, pushK tak perlu. // P7 FIX8 (B1): pushK 0,0025->0,005. // insertCU tiket: perwira cek tiket di puncak gangplank (~32% H) + penumpang menyerahkan tiket
const S2b = (f: number) => {
  // P7 FIX2 (F2-7): orbit LAMA pusat [6,2,5,15,8] r=6,5 — anak di (11,3,15)
  // 35,3° di luar sumbu + waver-2 33,8° di luar + cerobong 37–44° di luar (probe
  // cam-probe.js, firsthand f410: hanya 1 waver). Kini orbit di sekitar PUSAT
  // grup waver [9,5,2,5,15,5], r=9,5, kamera y 3,5, look y 4,5, fov 56: anak
  // 11,4° dari sumbu sepanjang orbit, cerobong haluan ~26° di atas sumbu
  // (dalam half-V 28°), asap atas masuk. Saputangan SUDAH ADA di toon.ts:1035
  // (pass letter di waveHand, fix1) — hanya perlu anaknya masuk frame.
  // P7 FIX2 (F2-7, revisi probe f410): anak+ saputangan TERBUKTI, TAPI asap
  // TIDAK terlihat — cerobong di 2%H (tepi atas), asap (y 19–31) DI LUAR frame
  // atas. Dongakkan kamera: look y 4,5→6,0 + fov 56→60 — cerobong turun ke
  // ~15%H, asap bawah (y 19–22) masuk 5–15%H; pelambai turun ~10%H (masih frame).
  const a = 1.05 + 0.9 * glide((f - 362) / 97); // P7 FIX9 (B1/F5): revert LINIER->glide — orbit LINIER merugikan shot sudut-kecil (S2b 10,2->8,5; puncak glide sumber bigchange). Baseline glide staging-08: 10,2/0%.
  const pos: [number, number, number] = [9.5 + 9.5 * Math.cos(a), 3.5, 15.5 + 9.5 * Math.sin(a)];
  const look: [number, number, number] = [9.5, 6.0, 14.5];
  return { pos, look, fov: 60 };
}; // ORBIT penumpang melambai di dermaga (≥1 orbit/video, #3); radius 9,5 m -> grup waver + anak + cerobong + asap satu frame
// shot 3 (v3): radio room (keep v2, pushK -> lantai) -> ice field -> WHIP to lookout CU
const S3a = (f: number) => orbitLin([-0.3, 1.6, -1.7], 5.61, 1.37, 1.89, 459, 546, 0.4, 52)(f); // P7 FIX8 (B1): orbit 10° glide -> 30° LINIER (0,34°/f). Kamera di depan ruangan (z 3,6-3,8), tak sentuh dinding; probe f500/f515 (jam 11:40 + utusan). // P7 FIX4 (motion, Hukum ke-4): ORBIT 10° — proyeksi S3a 7,7/0% bigchange: operator mengetuk + utusan berlari hanya 15f dari 87f, sisanya diam + push-in. Orbit menggeser dinding/meja radio terus (ruang kecil — sweep dibatasi 10° agar kamera tidak menembus dinding). Radius/sudut = posisi kamera lama (0,8,2,0,3,8).
const S3b = (f: number) => {
  const s = dolly([25.4, 22.5, 1.6], [26.7, 22.7, -0.5], pushK(f, 546, 0.005), { fov: 42 }); // P7 FIX8 (B1): pushK 0,0025->0,005.
  // P7 FIX5 (T3, revisi probe f605): tarik 0,5 m TIDAK CUKUP — tangan masih
  // di tepi tiang (x~900, jari tak terbaca). Tarik 0,75 m: kepala ~34%H->~25%H
  // (tetap CU), tangan bergeser ~70 px dari tiang, jari masuk frame penuh.
  const w = smooth((f - 595) / 5);
  if (w > 0) {
    const dx = s.pos[0] - s.look[0], dy = s.pos[1] - s.look[1], dz = s.pos[2] - s.look[2];
    const n = Math.hypot(dx, dy, dz) || 1;
    s.pos = [s.pos[0] + (dx / n) * 0.75 * w, s.pos[1] + (dy / n) * 0.75 * w, s.pos[2] + (dz / n) * 0.75 * w];
  }
  return s;
}; // P7 FIX2 (F2-1): ORBIT — f580 kepala 26,5%H, tiang OUT 16,6°, lonceng 21,1%H (probe). Lengan menunjuk baru aktif f595 (pointK kCurve f−595) — probe f580 muka/tiang + f605 lengan.
// P7 FIX4 (S3b/F2-5): S3bPoint (kamera medium (28,30,6), fov 55) DICOBA lalu
// DIHAPUS — probe f605 membuktikan pengintai hanya 7%H (gunung es 15 m
// mendominasi frame; dari ketinggian, platform menutupi kaki pengintai).
// "Menunjuk + gunung es satu frame" TIDAK MUNGKIN secara geometri (jarak
// sudut pengintai–berg ~30-40°; dekat = berg tidak muat, jauh = pengintai
// 7%H, lengan tak terbaca). Beat point dirender sebagai SHOT/REVERSE-SHOT:
// S3b CU (lengan menunjuk + jari + wajah SHOCK terbaca) → S3b2 whip (ladang
// es, 3 berg). Yang diperbaiki: lengan menunjuknya (bukan palu) — cast.ts
// split + toon.ts hammer-fix. S3bPoint dihapus dari CAMS + DOF (2026-12-06).
const S3b2 = (f: number) => dolly([24, 6, 48], [32, 2, -8], pushK(f, 610, 0.005), { fov: 52, roll: whipRoll(f, 610, 6, 0.05) }); // P7 FIX8 (B1): pushK 0,0025->0,005. // P7 FIX2 (F2-6): MUNDUR + LEBAR — kamera lama [20,4,40] look [28,2,−7] membaca midship (superstruktur dominan). Kini haluan ~4,4° + gunung es ~5,7° dari sumbu, floes masuk frame (probe).
// shot 4 (v3): bell pull (P21-fix, COBA pushK lantai) -> bell insert + shout -> collision
// S4a: #2 COBA naikkan pushK 0.00154 -> 0.0025 (lantai); cek framing via
// stills f740/f755 — bila wajah keluar kiri (seperti f810 v2), PERTAHANKAN
// 0.00154 + laporkan pengecualian (gerak S4a didominasi pan, bukan push).
const S4a = (f: number) => orbitLin([26.7, 23.0, -0.55], 2.2, 2.15, 2.67, 677, 760, -0.2, 42)(f); // P7 FIX8 (B1): orbit 12° glide -> 30° LINIER (0,36°/f; menjauhi sumbu tiang). // P7 FIX4 (motion, Hukum ke-4): ORBIT 12° — dolly pushK 0,0025/f hampir tidak menggerakkan frame (proyeksi S4a 6,3). Orbit menjaga jarak (kepala %H tetap) tapi latar (laut/langit/tiang) bergeser terus ~4°/detik. Radius/sudut = posisi kamera lama (25,5,22,8,1,3). Lonceng juga berayun (world.ts FIX4) — dua sumber gerak.
const S4a2 = (f: number) => orbitLin([26.75, 23.2, -0.6], 2.67, 2.10, 2.62, 760, 840, -0.4, 42)(f); // P7 FIX8 (B1): orbit 12° glide -> 30° LINIER (0,38°/f; teriak statis + lonceng ayun). // P7 FIX4 (motion, Hukum ke-4): ORBIT 12° — proyeksi S4a2 4,5 (terburuk ke-2): teriak statis + lonceng meredam + push-in 0,001. Kini orbit + lonceng berayun (lantai 0,4, world.ts). Radius/sudut = posisi kamera lama (25,4,22,8,1,7, FIX3 rev2: jarak 2,7 m, kepala ~28%H — orbit menjaga jarak itu).
const S4b = (f: number) => { const sh = shakeXY(f, 832, 867, 0.04, 1.2); return dolly([52, 9, 62], [28 + sh[0], 3 + sh[1], -6], pushK(f, 840, 0.005), { fov: 48, roll: shakeK(f, 832, 867, 0.02, 1.2) }); }; // P7 FIX8 (B1): pushK 0,0025->0,005. // shakeXY (#3, look/pos) + shakeK roll saat impact f840 (28,014 dtk, onset "berbelok")
// shot 5 (v3): ENGINE ROOM (baru, H-V3-3) -> model room (perwira + model) -> insert air sel -> wajah perwira-2
const S5a = (f: number) => dolly([3.5, 2.2, 4.5], [-1, 1.5, -1], pushK(f, 890, 0.005), { fov: 52 }); // P7 FIX8 (B1): pushK 0,0025->0,005. // ruang mesin: tungku oranye + kru berlari + air naik di kaki (~30% H)
const S5b = (f: number) => orbitLin([-15, 2.2, 2.0], 11.66, 1.03, 1.47, 999, 1066, 1.8, 50)(f); // P7 FIX8 (B1): orbit 8° glide -> 25° LINIER (0,37°/f). Probe f1030 (perwira + plat '5 KOMPARTEMEN' utuh). // P7 FIX4 (motion, Hukum ke-4): ORBIT 8° — proyeksi S5b 7,0/7%: perwira menunjuk (snap 5f) lalu DIAM 60f + push-in. Orbit menggeser model + perwira + plat terus. Sweep kecil (8°) karena framing perwira/plat "5 KOMPARTEMEN" rapuh (FIX2: perwira harus di kiri plat, tidak menutupi "5") — orbit menjaga jarak + pusat, jadi keduanya tetap di tempatnya relatif terhadap frame. Radius/sudut = posisi kamera lama (−9,4,12).
const S5b2water = (f: number) => dolly([-12, 4.0, 9], [-12.25, 2.2, 0], pushK(f, 1066, 0.005), { fov: 40 }); // P7 FIX8 (B1): pushK 0,0025->0,005. // P7 FIX1: TARIK kamera (dist ~9,1 m, dulu ~6 m: muka kotak air 5,4 tinggi MELUAP dari frame 4,4 tinggi = VOID biru 100%). Look di garis permukaan air (y~2,2): garis permukaan + dinding sel di atas + sel kering di samping masuk frame.
const S5b2face = (f: number) => dolly([-17.5, 2.8, 5.5], [-18, 1.5, 3.5], pushK(f, 1100, 0.005), { fov: 40 }); // P7 FIX8 (B1): pushK 0,0025->0,005. // P7 FIX1: look LAMA y=3,2 — 1,4 DI ATAS kepala perwira-2 (y~1,8) = frame biru kosong. Look kini DI WAJAH (y 1,8); kamera turun ke tinggi wajah.
  // P7 FIX2 (F2-5, revisi probe f1115): CUT TERBUKTI (wajah ~26%H, khawatir ✓) TAPI
  // wajah 52–78%H = MENYENTUH band subtitle 62–75%H (P29 — v6 lesson #1). Turunkan
  // look y 1,8→1,5 (wajah naik ~19%H → ~33–59%H, di atas band subtitle).
// shot 6 (v3): lifeboat DIAGONAL side-tracking (CU rower) -> deck + davit
// Kenney canoe, sumbu lokal Z; ry=1.1 -> sumbu dunia (0.89, 0, 0.45). Kamera
// DIAGONAL ~45° ke sumbu (bukan sepanjang sumbu: lean dayung searah kamera =
// tak terbaca) — pendayung profile + dayung terbaca, dist 5 m, tracking ikut
// sekoci 1,5 m sepanjang sub-shot. Pendayung duduk ~31% H, penimba ~41% H di
// tepi frame, anak ~21% H. (Koreksi atas rencana awal sepanjang sumbu.)
const S6a = (f: number) => {
  const d = boatDriftAt(f / FPS);
  const px = 4 - d * 0.7, pz = 10 + d * 0.25, u = (f - 1133) / 87;
  const bx = px + 0.89 * (u * 1.5), bz = pz + 0.45 * (u * 1.5);
  return dolly([bx - 5.4, 4.0, bz + 10.68], [bx, 0.8, bz], pushK(Math.min(f, 1200), 1133, 0.0025), { fov: 46 }); // P7 FIX6 (f1220 overshoot): push-in DI-CAP di f1200 (k=0,846) — f1200 BAIK, f1220 lambung 70% frame + 2 kepala mengintip + plat terpotong (dolly terus mendekat s.d. k=0,80). Framing beku di komposisi f1200; boat-drift tracking (bx/bz) tetap jalan → gerak terjaga. Probe: f1200/f1220.
  // P7 FIX2 (F2-10): TARIK ke ~7,5 m — kamera lama 5 m: sekoci 4,8 m (diagonal 45°, proyeksi 3,4 m) > lebar frame 2,38 m → sekoci meluap, penghuni terpotong tepi, ember 22,6° di luar frame (probe). Kini sekoci ~96% lebar frame, pendayung + penimba + ember + anak masuk frame.
  // P7 FIX2 (F2-10, revisi probe f1175): sekoci masuk frame ✓ TAPI kamera y=2,3
  // TERLALU RENDAH — penghuni DUDUK, hanya kepala mengintip di atas gunwale
  // (2 kepala kecil di tepi kanan, anak + ember + dayung TIDAK terlihat). Naikkan
  // kamera y 2,3→3,8 + turunkan look y 1,8→1,2 (menunduk ke DALAM sekoci) agar
  // pendayung + penimba + anak + ember + dayung terbaca. → FIX4: sudut samping
  // menggantikan menunduk-dari-atas (yang tetap hanya menunjukkan kepala).
  // → FIX4 rev2: samping SAJA tidak cukup — harus TINGGI + JAUH (12 m, y 4,0).
};
const S6b = (f: number) => dolly([-3, 9, 11], [-8, 7.8, 4.5], pushK(f, 1220, 0.0025), { fov: 40 }); // P7 FIX8 (B1): pushK 0,005 DIBATALKAN -> kembali 0,0025 — probe f1300: pushK 0,005 = kamera 18% lebih dekat di f1300 -> pelat 'KAPASITAS 1.178' terpotong '1.17' (REGRESI golden, B4). Gerak S6b dari haul 36f (tetap).
// shot 7 (v3): row away -> point at the ship -> BREAK (survivors foreground) -> aftermath -> reaction CU
const S7a = (f: number) => {
  const d = boatDriftAt(f / FPS);
  const px = 4 - d * 0.7, pz = 10 + d * 0.25, u = (f - 1308) / 55;
  const bx = px + 0.89 * (u * 1.0), bz = pz + 0.45 * (u * 1.0);
  return dolly([bx, 4.0, bz + 12], [bx, 1.0, bz], pushK(f, 1308, 0.0025), { fov: 46 }); // P7 FIX4 (F2-10) rev2: CENTER-BEHIND TINGGI — percobaan 1 (9 m, y 2,2): GAGAL (probe f1335): dinding lambung tan memenuhi tengah frame + penghuni hanya kepala + permukaan cokelat bawah tak terbaca. Kini 12 m (sekoci muat) + y 4,0 (menunduk ke dalam sekoci) + look y 1,0. Lambung/dek kapal tetap menjulang di latar atas (probe CENTER-BEHIND).
  // P7 FIX2 (F2-10): TARIK ke ~7,4 m (alasan sama dengan S6a: 5 m terlalu dekat, sekoci meluap).
  // P7 FIX2 (F2-10, revisi probe f1175): kamera y 2,5 TERLALU RENDAH untuk melihat
  // ke dalam sekoci (penghuni duduk). Naikkan y 2,5→3,8 + look y 2,5→1,8. → FIX4:
  // masalahnya BUKAN tinggi kamera — look lama menembus sekoci (bx−1,5, bz−3)
  // sehingga sekocinya sendiri di luar frame. Look kini DI sekoci.
  // → FIX4 rev2: look di sekoci SAJA tidak cukup — harus TINGGI + JAUH (12 m, y 4,0)
  // agar badan + dayung + ember terbaca, bukan hanya kepala.
}; // DIAGONAL seperti S6a tapi look menembus sekoci ke arah kapal — KOREKSI
// JUJUR (FIX2): kapal TIDAK masuk frame dari kamera dekat sekoci (37° di luar
// sumbu; sekoci 14 m dari kapal, kamera 5 m dari sekoci — geometri tak
// memungkinkan keduanya satu frame). → FIX4: dari belakang sekoci (+z, 9 m),
// lambung kapal MASUK frame di atas sekoci (probe) — koreksi FIX2 dibatalkan
// oleh geometri baru. Latar S7a = sekoci + kapal menjulang; arah kapal ditegaskan
// tatapan penyintas (look -0,5, ke luar tepi kiri frame) lalu S7a2 (menunjuk)
// + S7b (patah, keduanya satu frame). Pendayung ~27% H, penyintas ~34% H.
const S7a2 = (f: number) => {
  const d = boatDriftAt(f / FPS);
  const px = 4 - d * 0.7, pz = 10 + d * 0.25;
  return dolly([px + 1, 3.0, pz + 4], [px, 2.0, pz], pushK(f, 1363, 0.005), { fov: 44 }); // P7 FIX8 (B1): pushK 0,0025->0,005.
}; // penyintas menoleh + menunjuk KAPAL (bukan roket — roket baru ditembak f1429; shot list dikoreksi jujur)
const S7b = (f: number) => { // PATAH: sekoci foreground + kapal patah di belakang, SATU frame (P13a); shake saat BREAK_T
  // KOREKSI (perhitungan charPctH): kamera lama [-4,3,16] -> [-1,6,2] menempatkan
  // penunjuk 38,8° di luar sumbu (tak masuk frame). Kamera baru DI BELAKANG
  // sekoci (6,1 m di +z), look menembus sekoci ke kapal: penunjuk ~33% H di
  // sepertiga bawah frame (17° di bawah sumbu), titik patah (0,10,0) 19° di
  // atas sumbu — keduanya masuk frame (half-FOV vertikal 23°).
  const d = boatDriftAt(f / FPS);
  const px = 4 - d * 0.7, pz = 10 + d * 0.25;
  const sh = shakeXY(f, 1418, 1450, 0.05, 1.1);
  return dolly([px, 2.5, pz + 6.1], [px - 1.5 + sh[0], 4 + sh[1], pz - 5.4], pushK(f, 1418, 0.0025), { fov: 46, roll: shakeK(f, 1418, 1450, 0.025, 1.1) });
};
const S7c = (f: number) => {
  const d = boatDriftAt(f / FPS);
  const px = 4 - d * 0.7, pz = 10 + d * 0.25;
  // P7 FIX4 (motion, Hukum ke-4): ORBIT 12° mengikuti sekoci — proyeksi S7c
  // 7,1/6%: penimba + pendayung bersiklus tapi kamera diam (push-in). Orbit
  // (helper `orbit` tidak bisa — pusatnya ikut sekoci yang hanyut) menggeser
  // laut + asap terus; sekoci tetap di tengah (jarak dijaga 4,92 m).
  const a = 1.99 + 0.52 * clamp01((f - 1530) / 112); // P7 FIX8 (B1): orbit glide 12° -> LINIER 30° (0,27°/f; laut terbuka, aman).
  const pos: V3 = [px + 4.92 * Math.cos(a), 2.8, pz + 4.92 * Math.sin(a)];
  const look: V3 = [px, 1.9, pz];
  return { pos, look, fov: 46 };
}; // aftermath: penyintas muram + menimba air (penimba ~39% H) — KOREKSI
// JUJUR: buritan tegak TIDAK masuk frame (56° di luar sumbu; buritan 13 m di
// atas sekoci pada jarak 17 m — tak mungkin satu frame dengan CU sekoci).
// Latar S7c = laut terbuka + asap; buritan tampil di S7b (patah).
const S7c2 = (f: number) => {
  const d = boatDriftAt(f / FPS);
  const px = 4 - d * 0.7, pz = 10 + d * 0.25;
  // P7 FIX1: look LAMA (px, 2,15, pz) 23° off-axis dari penyintas
  // (px-1,07, 1,85, pz-0,54) = wajah terpotong tepi. Look kini DI penyintas
  // (sx, 1,7, sz); kamera (sx+0,17, 2,1, sz+1,44) dist ~1,5 m = CU ~40% H.
  // P7 FIX9 (M10): pull-back 1,5× — dist 1,5->2,26 m (offset (0,17,0,4,1,44)->
  // (0,25,0,6,2,16), sumbu SAMA); kepala f1610 ~51%H (firsthand, vonis fix8
  // klaim ~80%H = overestimate) + topi terpotong -> ~34%H utuh.
  return dolly([px - 0.82, 2.3, pz + 1.62], [px - 1.07, 1.7, pz - 0.54], pushK(f, 1586, 0.0025), { fov: 40 });
}; // REACTION SHOT #2: wajah muram CU ~40% H (sad) — dist ~1,5 m
// shot 8 (v3): pour (perwira + ceret) -> CU ceret + aliran -> insert spillover -> wajah CU -> gelas
const S8a = (f: number): Shot => { // P7 FIX7 (S8a motion 3,2/4%/52% — estimasi fix6 ~5-8 vs bar 12): orbit LINIER 55° (1,25→2,21), BUKAN helper orbit() — helper pakai glide() (smootherstep: kecepatan ~0 di ujung → pasang still; di sini ujung = CUT (f1642 dari S7c2, f1710 ke S8a2), jadi start/stop mendadak TAK TERLIHAT). Kecepatan sudut konstan 0,81°/f → lantai gerak naik di SEMUA pasang, bukan cuma tengah. Radius 4,3 (FIX6), look tetap pusat tableau, y 4,0, fov 46. DIPILIH orbit (bukan CUT): CUT hanya 1 spike bigchange dari 23 pasang (mean +~1,7). BUKTI: motion-metrics.py lokal tiap-3f 1680-1750 (bukan estimasi pair-diff). Probe framing ujung: f1642/f1680/f1710 + f1750 (S8a2).
  const u = Math.min(1, Math.max(0, (f - 1642) / 68));
  const a = 1.25 + (2.21 - 1.25) * u; // P7 FIX8 (B1): orbit 55° LINIER (0,81°/f, = fix7). KOREKSI 2x: 75° (a1 2,56) + 65° (a1 2,38) SAMA-SAMA sembunyikan gelas di f1710 (pemisahan officer-gelas menyusut 8°->0,7° seiring orbit; officer menutupi gelas di ujung). KEMBALI ke 55° fix7 (gelas terbaca, probe f1710). Gerak S8a mengandalkan orbit S8a2 + nod + stream goyang, bukan sudut lebar.
  return { pos: [-10.7 + 4.3 * Math.cos(a), 1.3 + 2.7, 3.3 + 4.3 * Math.sin(a)], look: [-10.7, 1.3, 3.3], fov: 46 };
};
const S8a2 = (f: number): Shot => { // P7 FIX8 (B1): dolly pushK 0,001 (hampir diam) -> ORBIT LINIER 35° mengelilingi jug + radius mengecil 3,0->2,6 (push-in lembut). Start (-9,91, 3,2, 6,1) = posisi dolly lama; look tetap pusat tableau.
  const u = clamp01((f - 1715) / 73);
  const a = 1.2 + (1.81 - 1.2) * u;
  const r = 3.0 - 0.4 * u;
  return { pos: [-11 + r * Math.cos(a), 1.2 + 2.0, 3.3 + r * Math.sin(a)], look: [-11.0, 1.2, 3.3], fov: 46 };
}; // P7 FIX3 (vonis parent 15:27): REFRAME — f1750 muka perwira TERPOTONG tepi kiri + stream berakhir di udara (gelas tak ada di frame). Look x −10,7→−11,0 (pusat di perwira, muka utuh) + y 1,9→1,2 (gelas di bawah masuk frame) + fov 44→46 + pushK 0,0025→0,001. Target: muka utuh + jug + stream KE gelas, satu frame.
const S8b = (f: number) => dolly([-4.5, 4.5, 10], [-10.3, 3.5, 1.8], pushK(f, 1788, 0.0025), { fov: 44 }); // P7 FIX1: look LAMA [-10,5,5,2,0] dari atas = hanya topi perwira + spillover datar. Kamera kini dari samping (y 4,5, z 10) + look di tengah vertikal (y 3,5): tangan menunjuk + spillover + perwira satu frame.
const S8b2face = (f: number) => dolly([-10.2, 2.6, 6], [-10.8, 1.8, 3.5], pushK(f, 1866, 0.005), { fov: 40 }); // P7 FIX8 (B1): pushK 0,0025->0,005. // P7 FIX1: look LAMA y=2,9 — 1,1 DI ATAS kepala perwira (y~1,8) = VOID total f1885. Look kini DI WAJAH (y 1,8); kamera turun ke tinggi wajah.
const S8b2glass = (f: number) => dolly([-10.8, 2.2, 5.5], [-10.5, 0.3, 3.24], pushK(f, 1905, 0.005), { fov: 40 }); // P7 FIX8 (B1): pushK 0,0025->0,005. // P7 FIX3: gelas PINDAH ke bawah stream (−10,5, 3,24) — kamera ikut (look + kamera x −1,0). Emas f1925 dicek ulang di staging (gelas+es+kilau sama, posisi baru).
// shot 9 (v3): COCKPIT (baru, H-V3-9) -> wreck + newspaper -> CU koran
const S9a = (f: number) => dolly([7.0, -10.0, 14.0], [5, -10.6, 12.5], pushK(f, 1944, 0.005), { fov: 52 }); // P7 FIX8 (B1): pushK 0,0025->0,005. // P7 FIX6 (f2010 ghost): AKAR = kamera LAMA [7.8,-10,15.2] di LUAR kokpit — 0,7 m DI BELAKANG dinding belakang (z 14,5); dinding menutup pilot s.d. ~f2005 lalu ter-clip near-plane (pilot "pop" + kerucut menyapu = ghost). Kamera kini DI DALAM ruangan (z 14,0 < 14,4) + look BENAR di wajah pilot (5,-10,3,12,5) seperti niat FIX1 (kode lama look [5,-10,4,11,8] — 0,7 m di depan wajah → pilot 20° off-axis di tepi kiri). REVISI: look y -10,3→-10,6 (bidik dada, bukan wajah — probe f2010: wajah 49-69%H, mulut/dagu MASUK pita subtitle 62-75%H (P29); wajah naik ~13%H → dagu ~56%H, bersih dari subtitle; panel ikut naik ke frame). Probe: f2000/f2010/f2020.
const S9b = (f: number) => orbitLin([3.5, -13, 8], 14.22, 1.39, 2.18, 2076, 2155, 2.0, 52)(f); // P7 FIX8 (B1): orbit 15° glide -> 45° LINIER (0,57°/f; bawah air terbuka, aman). // P7 FIX4 (motion, Hukum ke-4): ORBIT 15° — proyeksi S9b 5,9/4%: sapuan cahaya + salju laut sudah ada tapi terlalu halus (salju = titik 1,6px, hilang di width 90). Orbit menggeser bangkai + koran + sub terus (bawah air terbuka — sweep besar aman). Radius/sudut = posisi kamera lama (6,−11,22, FIX1: sub + bangkai + koran satu frame).
const S9b2 = (f: number) => dolly([4.5, -18, 12], [3, -19.5, 8], pushK(f, 2155, 0.005), { fov: 40 }); // P7 FIX8 (B1): pushK 0,0025->0,005. // CU koran (mengisi frame, headline terbaca)
// shot 10 (v3): Carpathia deck close (ibu + anak di bahu) -> sunrise wide
// Carpathia berlayar selama S10 (u = smooth((t-74.507)/4.493): (-36,-6) ->
// (-46,-10), drift 10 m) — S10a TRACKING ikut kapal (kamera+look bergeser
// bersama grup, rumus sama dengan cast.ts onCarpathia / world.ts:694).
// Grup di DEK HALUAN lokal (19,2.5)/(20,1)/(18,-2) -> dunia f2235: ibu
// (-18.1,-12.9), anak (-18.0,-14.7), perwira (-21.2,-16.4). Dek haluan
// (x 16..22) satu-satunya dek terbuka — lokal (12,2.5) TERKUBUR deck2
// (y 7,45..8,95, x 3..20; v2 F1). Kamera asli [-14,9.5,-8] -> ibu ~33% H,
// unit ibu+anak carry ~44% H. S10b look digeser ke titik tengah grup
// (u 0,5..1: (-24..-29,-17..-19)).
const carpathiaLocal = (t: number, lx: number, lz: number): [number, number] => {
  const u = smooth(Math.max(0, t - 74.507) / 4.493);
  const cx = -36 - 10 * u, cz = -6 - 4 * u, c = Math.cos(0.5), s = Math.sin(0.5);
  return [cx + lx * c + lz * s, cz - lx * s + lz * c];
};
const S10a = (f: number) => {
  const t = f / FPS;
  const [gx, gz] = carpathiaLocal(t, 19, 2.5); // ibu (dunia, ikut kapal)
  const dx = gx + 18.12, dz = gz + 12.9; // drift relatif awal S10a (f2235: ibu di (-18.12,-12.9))
  // P7 FIX1 (R1 verdict §8.10): kamera lama y=9,5 + look y=7,8 = 30% bawah
  // frame dek kosong. Turunkan kamera ke 8,8 + naikkan look ke 8,2 (di dada
  // grup): grup lebih besar di frame, dek kosong menyusut.
  return dolly([-14 + dx, 8.8, -8 + dz], [-18 + dx, 8.2, -14.5 + dz], pushK(f, 2235, 0.005), { fov: 46 }); // P7 FIX8 (B1): pushK 0,0025->0,005.
};
const S10b = (f: number) => dolly([-6, 13, 33], [-26, 7, -17], pushK(f, 2307, 0.005), { fov: 46 }); // P7 FIX9 (M8): kamera 38->33 m (dolly start [0,14,38]->[-6,13,33]; penyintas ~4,5%H; matahari tetap di arah look). Probe f2307/f2340/f2369. // P7 FIX8 (B1+B2, F2-12): kamera 60 m->38 m + turun y 18->14 — kapal + penyintas ~1,6x lebih besar (dulu 2-3%H, laut datar kosong); matahari tetap di arah look. Probe f2307/f2340/f2369. // v2 S10b, pushK -> lantai; look = titik tengah grup saat berlayar (u 0,5..1)

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: S1a },
    { f: 52, dur: 51, s: S1a2 }, // P7 FIX9 (B1/F5): revert LINIER->glide (hapus lin:true) — linier merugikan shot sudut-kecil (S1a2 9,7->8,9; puncak glide sumber bigchange). Baseline glide staging-08: 9,7/33%.
    { f: 103, cut: true, s: S1b },
  ],
  2: [
    { f: 214, s: S2a },
    { f: 290, cut: true, s: S2a2 },
    { f: 362, cut: true, s: S2b },
  ],
  3: [
    { f: 459, s: S3a },
    { f: 546, cut: true, s: S3b },
    { f: 610, dur: 6, whip: true, s: S3b2 },
  ],
  4: [
    { f: 677, s: S4a },
    { f: 760, cut: true, s: S4a2 },
    { f: 840, cut: true, s: S4b },
  ],
  5: [
    { f: 890, s: S5a },
    { f: 999, cut: true, s: S5b },
    { f: 1066, cut: true, s: S5b2water },
    { f: 1100, cut: true, s: S5b2face }, // P7 FIX2 (F2-5): CUT — tanpa cut, kamera GLIDE 33f dari S5b2water dan baru tiba di wajah f1133 (akhir shot); f1115 = 100% air (probe: wajah 42,3° di luar sumbu; firsthand f1115).
  ],
  6: [
    { f: 1133, s: S6a },
    { f: 1220, cut: true, s: S6b },
  ],
  7: [
    { f: 1308, s: S7a },
    { f: 1363, cut: true, s: S7a2 },
    { f: 1418, cut: true, s: S7b },
    { f: 1530, cut: true, s: S7c },
    { f: 1586, cut: true, s: S7c2 },
  ],
  8: [
    { f: 1642, s: S8a },
    { f: 1715, cut: true, s: S8a2 },
    { f: 1788, cut: true, s: S8b },
    { f: 1866, dur: 20, s: S8b2face },
    { f: 1905, dur: 20, s: S8b2glass },
  ],
  9: [
    { f: 1944, s: S9a },
    { f: 2076, cut: true, s: S9b },
    { f: 2155, cut: true, s: S9b2 },
  ],
  10: [
    { f: 2235, s: S10a },
    { f: 2307, dur: 40, s: S10b },
  ],
};
export const camAt = (id: number, f: number): Cam => run(CAMS[id], f);

// ---------------- lens: depth of field ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
/** Blur OFF total (v3): cInf 0 di SEMUA entri (30 sub-shot). Focus mengikuti
 *  subjek tiap sub-shot (sekoci mengikuti boatDriftAt). */
const boatFocus = (y: number) => (f: number): V3 => {
  const d = boatDriftAt(f / FPS);
  return [4 - d * 0.7, y, 10 + d * 0.25];
};
export const DOF: Dof[] = [
  { f: 0, cInf: 0, focus: () => [27, 22.6, 0] }, // S1a hook medium
  { f: 52, cInf: 0, focus: () => [27.15, 22.75, 0.1] }, // S1a2 insertCU teleskop
  { f: 103, cInf: 0, focus: () => [27.15, 22.75, 0.1] }, // S1b shield + shock CU
  { f: 214, cInf: 0, focus: () => [2, 5, 8] }, // S2a gangplank tracking
  { f: 290, cInf: 0, focus: () => [2, 7.8, 4.5] }, // S2a2 ticket CU
  { f: 362, cInf: 0, focus: () => [6, 2, 15.8] }, // S2b orbit deck
  { f: 459, cInf: 0, focus: () => [-0.3, 1.6, -1.7] }, // S3a radio room
  { f: 546, cInf: 0, focus: () => [27.2, 22.9, 0] }, // S3b lookout CU
  { f: 610, cInf: 0, focus: () => [0, 3, 0] }, // S3b2 whip -> ice field
  { f: 677, cInf: 0, focus: () => [27.15, 22.65, 0.1] }, // S4a bell pull
  { f: 760, cInf: 0, focus: () => [27.1, 23.3, -0.7] }, // S4a2 bell insert + shout
  { f: 840, cInf: 0, focus: () => [28, 3, -6] }, // S4b collision wide
  { f: 890, cInf: 0, focus: () => [-1, 1.5, -1] }, // S5a engine room
  { f: 999, cInf: 0, focus: () => [-14.5, 3.2, 1.5] }, // S5b model room
  { f: 1066, cInf: 0, focus: () => [-12.25, 3.4, 0] }, // S5b2 water CU
  { f: 1100, cInf: 0, focus: () => [-18, 1.8, 3.5] }, // S5b2 face CU — P7 FIX2 (F2-5): focus y 3,2 → 1,8 (DI WAJAH; lama 1,4 di atas kepala)
  { f: 1133, cInf: 0, focus: boatFocus(1.8) }, // S6a tracking rower
  { f: 1220, cInf: 0, focus: () => [-8, 7.8, 4.5] }, // S6b davit
  { f: 1308, cInf: 0, focus: boatFocus(1.8) }, // S7a row away
  { f: 1363, cInf: 0, focus: boatFocus(2.0) }, // S7a2 point at the ship
  { f: 1418, cInf: 0, focus: () => [-1, 6, 2] }, // S7b break
  { f: 1530, cInf: 0, focus: boatFocus(1.9) }, // S7c aftermath
  { f: 1586, cInf: 0, focus: boatFocus(2.15) }, // S7c2 reaction CU
  { f: 1642, cInf: 0, focus: () => [-11, 3.5, 1] }, // S8a pour
  { f: 1715, cInf: 0, focus: () => [-11, 4.2, 1] }, // S8a2 jug CU
  { f: 1788, cInf: 0, focus: () => [-10.5, 5.2, 0] }, // S8b spillover insert
  { f: 1866, cInf: 0, focus: () => [-10.8, 2.9, 3.5] }, // S8b2 face CU
  { f: 1905, cInf: 0, focus: () => [-9.5, 0.3, 3.5] }, // S8b2 glass CU
  { f: 1944, cInf: 0, focus: () => [5, -10.8, 11.5] }, // S9a cockpit
  { f: 2076, cInf: 0, focus: () => [2.5, -19.3, 6] }, // S9b wreck + newspaper
  { f: 2155, cInf: 0, focus: () => [3, -19.5, 8] }, // S9b2 newspaper CU
  { f: 2235, cInf: 0, focus: () => [-18, 7.8, -14.5] }, // S10a Carpathia deck
  { f: 2307, dur: 40, cInf: 0, focus: () => [-30, 7, -7] }, // S10b sunrise wide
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
