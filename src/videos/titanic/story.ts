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
// Light stays "day" | "golden" (the only bridge presets); night is a per-shot
// override in world.ts (dark sky stops + dimmed rig + moon/stars), same pattern
// as Krakatau's ash-sky override.
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; night: boolean };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 214, light: "day", night: true },      // hook: lookout close-up, moon + black sea (BARU v2)
  { id: 2, a: 214, b: 459, light: "day", night: false },   // 10 Apr 1912: departure from Southampton
  { id: 3, a: 459, b: 677, light: "day", night: true },    // radio room + ice field
  { id: 4, a: 677, b: 890, light: "day", night: true },    // lookout pointing + iceberg collision
  { id: 5, a: 890, b: 1133, light: "day", night: true },   // cutaway: 16 compartments, 5 forward flooded
  { id: 6, a: 1133, b: 1308, light: "day", night: true },  // lifeboats on the dark sea
  { id: 7, a: 1308, b: 1642, light: "day", night: true },  // sinking: bow down, breaks in two
  { id: 8, a: 1642, b: 1944, light: "day", night: true },  // DIAGRAM = DUNIA: glowing spillover over bulkheads
  { id: 9, a: 1944, b: 2235, light: "day", night: true },  // twist: the wreck on the seabed (1985)
  { id: 10, a: 2235, b: TOTAL, light: "golden", night: false }, // sunrise, Carpathia sails away (silent outro — CTA Baris 10 DIBUANG)
];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
/** hard cuts only (no crossfades): one layer per frame */
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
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
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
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
// shot 1 (BARU v2): low angle up at the lookout, moon ~9-18 deg off-axis
// behind him -> medium close-up, then a CUT to a true close-up (head ~20-23%)
const S1a = (f: number) => { const u = clamp01(f / 103); const ue = easeOut(u); return dolly([29.15, 16.75, 9.45], [27 + 0.8 * ue, 22.6, 0], pushK(f, 0, 0.0075), { fov: 44 }); }; // P21-fix 5 Des: push 0.0016→0.005 + pan look.x +1,2 sepanjang S1a (hook 0–3 dtk hampir diam, diff 0,6–2,0, freeze 3 segmen; target diff/dtk ≥7, tanpa rentang diam >2 dtk). Pan ke kanan = lookout geser ke kiri (ruang pandang ke arah laut). P7 R2: ditarik 2,5x sepanjang garis pandang v2 — sarang ~35% lebar, tiang + cerobong + bulan masuk frame // ITERASI-1 (5 Des ~05:00): push 0.005→0.0075 — diff 3,37/4,59/6,01 msh <7 DAN framing REGRESI (f102 wajah ~45% terpotong; push memperbesar amplifikasi pan). // ITERASI-2 (5 Des ~05:30): pan linear 1,2 → easeOut(kuartik) 0,8 — gerak pan di-depan-kan (3-4x lbh cepat di t0, melambat ke f103) + ujung pan dikecilkan agar framing f102 kembali aman; push tetap 0.0075. Alasan: ukur iter-1 membuktikan push datar hanya +9% di t0 (subjek kecil di f0) sementara pan adalah kontributor utama diff t0.
const S1b = (f: number) => dolly([27.97, 21.35, 1.99], [27.15, 22.75, 0.1], pushK(f, 103, 0.0012), { fov: 40 }); // RETIME Tigor: cut f103 = onset "seorang" 3,417 dtk (v2 f76) // P7 F1: jarak ~2,2 m (dulu ~2,9 m) — kepala ≥30% (A4), bukan 20–23%. P7 R3: kamera ditarik mundur (2,2→2,5 m) + look digeser naik-kanan — tangan shield di sudut kanan-atas terpotong di f150 R2 (tangan ~0,4 di atas tepi frame); kini tepi atas di ~23,7, tangan masuk frame; wajah ~26% H (masih dalam 22–40%)
// shot 2: dockside wide (ship + quay + crowd) -> quay crowd waving (ship behind)
const S2a = (f: number) => dolly([-52, 12, 70], [0, 8, 0], pushK(f, 214, 0.0015), { fov: 46 });
const S2b = (f: number) => dolly([8, 3.2, 22], [6, 2, 15.8], pushK(f, 362, 0.002), { fov: 50 }); // RETIME Tigor: cut f362 = onset "membawa" 12,051 dtk (v2 f258) // P7 F1: jarak ~6,6 m (dulu ~15,7 m) — penumpang ~29% (A4), kapal tetap di belakang kerumunan
// shot 3: radio room interior (operator at the key) -> ice field at night
const S3a = (f: number) => dolly([0.8, 2.0, 3.8], [-0.3, 1.6, -1.7], pushK(f, 459, 0.0015), { fov: 52 }); // P7 R2: kamera digeser ke depan operator (v2 [2.5,2.2,4.5]→look [-1,1.6,0] menaruh operator ~10° di luar sumbu = terpotong di tepi kanan f360/f420 GAGAL). Kini operator di tengah, kunci + jam dinding + lampu masuk frame
const S3b = (f: number) => dolly([20, 4, 40], [0, 3, 0], pushK(f, 546, 0.002), { fov: 52 }); // RETIME Tigor: cut f546 = onset "Tapi" 18,189 dtk (v2 f436)
// shot 4: lookout in the crow's nest (P7 F1: S4a reframed CLOSE-UP — jarak
// ~2,4 m, kepala ~27–30% (A4); v2 wide dari [20,20,12] membuat kepala ~5%.
// Berg TIDAK di S4a — shot/reverse-shot (P13a): S4a menunjuk, S4b wide tabrakan)
const S4a = (f: number) => { const u = clamp01((f - 677) / 163); return dolly([28.07, 21.71, 2.36], [27.15 + 0.25 * u, 22.65, 0.1], pushK(f, 677, 0.00154), { fov: 40 }); }; // P21-fix 5 Des: push 0.0015→0.0022 + pan look.x +0,5 sepanjang S4a (S4 t=24–27 diam 4 dtk, diff 4,9–6,1; target diff/dtk ≥7). Pan ke kanan = tangan menunjuk geser ke kiri, aman dari tepi kanan (R3: tangan terpotong = GAGAL). P7 R3: kamera ditarik mundur (2,4→2,6 m); wajah ~25% H (22–40%) // ITERASI-1 (5 Des ~05:00): diff LOLOS 15,96/12,53/11,54 (t24-26) TAPI framing GAGAL — wajah keluar tepi kiri sejak ~f740 (f780 ~55% terpotong, f810 ~65%; lama f810 penuh di frame); push 0.0022→0.00154 (x0,7, pan tetap) per aturan iterasi. // ITERASI-2 (5 Des ~05:30): push x0,7 TERBUKTI tidak memulihkan framing (f810 iter-1 msh ~70% terpotong; diff nyaris tak berubah 15,52/12,19/10,54 — bukti diff S4a didominasi PAN, bukan push). Pan 0,5→0,25 (penggerak geometris wajah keluar frame); push tetap 0.00154. Perkiraan diff t26 ~7,9 (margin tipis) — ukur ulang.
const S4b = (f: number) => dolly([52, 9, 62], [28, 3, -6], pushK(f, 840, 0.0015), { fov: 48, roll: shakeK(f, 832, 867, 0.02, 1.2) }); // P7 F1 (H1): getar saat impact f840 (28,014 dtk, onset "berbelok" — SFX hull_groan + impact_boom mix di-anchor 28,014). RETIME Tigor: cut f840 = onset "berbelok" (v2 f612; v2 impact 22,1 = onset "Kapal"). Kamera dibidik ke zona tabrakan (haluan + es) — v2 membidik [10,4,0] sehingga haluan (x 35-42) 26° di luar frame; kini haluan ~11° + es ~8° dari sumbu
// shot 5: cutaway side profile, flooded forward cells centred (FIXED: v1
// aimed at x=0/8, flooded cells at x -28..-10 off-frame) -> push-in on them
const S5a = (f: number) => dolly([-19, 6, 40], [-19, 4, 0], pushK(f, 890, 0.0015), { fov: 44 });
const S5b = (f: number) => dolly([-16, 5, 26], [-18, 3, 0], pushK(f, 999, 0.002), { fov: 44 }); // RETIME Tigor: cut f999 = onset "dan" kedua 33,298 dtk ("dan kapal yang dirancang", L5; v2 f835)
// shot 6: TRACKING SHOT on the nearest lifeboat (P7 F1: kamera MENGIKUTI
// perahu yang drift — A3; v2 wide statis membuat penyintas ~7%). Kamera
// menjaga offset tetap dari perahu (f5: x 4→0,8 selama S6) — penyintas
// ~27% + push-in → ~30% (A4), kapal miring tetap di latar (P13a/P15).
const S6a = (f: number) => {
  const d = boatDriftAt(f / FPS);
  const px = 4 - d * 0.7, pz = 10 + d * 0.25;
  return dolly([px + 2, 3.5, pz + 9], [px, 1.8, pz], pushK(f, 1133, 0.002), { fov: 50 });
}; // P7 R4: kamera DINAIKKAN (y 2,2→3,5) + dimundurkan (z +7→+9, x +1,5→+2) + look dinaikkan (y 1,4→1,8) — R3 (y 2,2, z+7) GAGAL: kano sendiri memenuhi frame (kano 5 satuan > lebar frame 3,8 di jarak 7,2 m), penyintas hanya puncak kepala di balik tepi kano. R2 (y 4,0) gagal karena thwart melintasi wajah (sudut pandang curam 27°). R4 jalan tengah: jarak ~9,3 m (kano ~pas lebar frame), sudut pandang ~10,5° (garis pandang ke wajah melompati tepi kano + thwart di bawah wajah); penyintas ~16% H (A4 30% TIDAK tercapai — kano 5 satuan di frame portrait membuat CU 30% mustahil tanpa kano meluap; S6a jadi medium tracking shot, LEMAH A4 — lihat laporan)
const S6b = (f: number) => dolly([25, 10, 48], [-10, 0, 0], pushK(f, 1220, 0.0015), { fov: 46 }); // RETIME Tigor: cut f1220 = tengah L6 40,68 dtk (v2 f1009)
// shot 7: low on the water, bow going down -> wide of the break
const S7a = (f: number) => dolly([30, 3, 55], [0, 10, 0], pushK(f, 1308, 0.002), { fov: 52, roll: shakeK(f, 1410, 1445, 0.025, 1.1) }); // P7 F1 (H1): getar saat BREAK_T f1418 (47,253 dtk)
const S7b = (f: number) => dolly([-60, 14, 85], [0, 8, 0], pushK(f, 1454, 0.0015), { fov: 46 }); // RETIME Tigor: cut f1454 = BREAK_T+1,2 dtk (48,453; v2 f1209)
// shot 8: DIAGRAM = DUNIA — tight on the spill point (wall between cell 5
// and cell 6 at x=-10.5, top y=6.2) -> second angle from the dry side
const S8a = (f: number) => dolly([-10.5, 7.5, 16], [-10.5, 4.8, 0], pushK(f, 1642, 0.0015), { fov: 40 });
const S8b = (f: number) => dolly([-4.5, 6.5, 13], [-10.5, 5.2, 0], pushK(f, 1788, 0.0015), { fov: 40 }); // RETIME Tigor: cut f1788 = onset "Air" 59,615 dtk ("Air meluber", L8; v2 f1478)
// shot 9: the wreck — high look down at the seabed -> closer on the broken bow
const S9a = (f: number) => dolly([14, -4, 32], [0, -18, 0], pushK(f, 1944, 0.0015), { fov: 48 }); // P7 R2: kamera DI BAWAH laut (y 14→-4) — v2 di y=14, DI ATAS permukaan laut (y=-0,6) sehingga bidang laut 800x800 yang opak menutupi bangkai (f1620 GAGAL, frame biru datar). Kini sepanjang shot kamera di bawah permukaan
const S9b = (f: number) => dolly([6, -2, 22], [2, -18, 2], pushK(f, 2076, 0.002), { fov: 46 }); // RETIME Tigor: cut f2076 = onset "Lautnya" 69,187 dtk (L9; v2 f1733) // P7 R2: look [0,-18,0]→[2,-18,2] — pelat "1985" di (5,-19,3,6) tadinya ~14° di luar sumbu (fov 46, setengah-FOV horizontal ~13°) = terpotong setengah di tepi kanan f1860; kini ~10° di luar sumbu
// shot 10: sunrise wide, Carpathia sailing away -> gentle crane up
const S10a = (f: number) => dolly([-5, 10, 40], [-29, 7, -4], pushK(f, 2235, 0.0015), { fov: 46 }); // P7 R2: look -38→-30 — penyintas kini di dek haluan Carpathia (cast.ts case 10), look digeser ke haluan agar mereka masuk frame S10b. P7 R3: look -30→-29, -7→-4 — pelat "CARPATHIA" terpotong di tepi kanan f1950 R2 (~18° di luar sumbu); kini ~13° (tepi frame). Pelat terbaca PENUH di S10b (f2020) — S10a ini perbaikan sebagian
const S10b = (f: number) => dolly([0, 18, 60], [-30, 7, -7], pushK(f, 2307, 0.0015), { fov: 46 }); // RETIME Tigor: glide f2307 = 53% dalam S10 (v2 f1949, 53%)

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: S1a },
    { f: 103, cut: true, s: S1b },
  ],
  2: [
    { f: 214, s: S2a },
    { f: 362, cut: true, s: S2b },
  ],
  3: [
    { f: 459, s: S3a },
    { f: 546, cut: true, s: S3b },
  ],
  4: [
    { f: 677, s: S4a },
    { f: 840, cut: true, s: S4b },
  ],
  5: [
    { f: 890, s: S5a },
    { f: 999, cut: true, s: S5b },
  ],
  6: [
    { f: 1133, s: S6a },
    { f: 1220, cut: true, s: S6b },
  ],
  7: [
    { f: 1308, s: S7a },
    { f: 1454, cut: true, s: S7b },
  ],
  8: [
    { f: 1642, s: S8a },
    { f: 1788, cut: true, s: S8b },
  ],
  9: [
    { f: 1944, s: S9a },
    { f: 2076, cut: true, s: S9b },
  ],
  10: [
    { f: 2235, s: S10a },
    { f: 2307, dur: 40, s: S10b },
  ],
};
export const camAt = (id: number, f: number): Cam => run(CAMS[id], f);

// ---------------- lens: depth of field ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 0, focus: () => [27, 22.6, 0] }, // hook medium close-up, lookout face
  { f: 103, cInf: 0, focus: () => [27.15, 22.75, 0.1] }, // hook true close-up (R3: ikut look S1b baru)
  { f: 214, cInf: 0, focus: () => [0, 8, 0] }, // dockside wide
  { f: 362, cInf: 0, focus: () => [6, 2, 15.8] }, // quay crowd waving
  { f: 459, cInf: 0, focus: () => [-0.3, 1.6, -1.7] }, // radio room (R2: ikut kamera S3a baru)
  { f: 546, cInf: 0, focus: () => [0, 3, 0] }, // ice field
  { f: 677, cInf: 0, focus: () => [27.15, 22.65, 0.1] }, // lookout in the nest (R3: ikut look S4a baru)
  { f: 840, cInf: 0, focus: () => [28, 3, -6] }, // collision wide
  { f: 890, cInf: 0, focus: () => [-19, 4, 0] }, // cutaway wide
  { f: 999, cInf: 0, focus: () => [-18, 3, 0] }, // flooded cells close
  { f: 1133, cInf: 0, focus: () => [4, 1.8, 10] }, // lifeboats close (R4: ikut look tracking S6a baru, y 1,8)
  { f: 1220, cInf: 0 },
  { f: 1308, cInf: 0, focus: () => [0, 10, 0] }, // sinking low
  { f: 1454, cInf: 0 },
  { f: 1642, cInf: 0, focus: () => [-10.5, 5, 0] }, // spillover close-up
  { f: 1788, cInf: 0, focus: () => [-10.5, 5, 0] }, // spillover second angle
  { f: 1944, cInf: 0, focus: () => [0, -18, 0] }, // wreck wide
  { f: 2076, cInf: 0, focus: () => [0, -18, 0] }, // broken bow close
  { f: 2235, cInf: 0, focus: () => [-29, 7, -4] }, // sunrise wide (R3: ikut look S10a baru)
  { f: 2307, dur: 40, cInf: 0, focus: () => [-30, 7, -7] },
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
