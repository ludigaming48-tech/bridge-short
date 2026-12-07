// Timeline of the Majapahit short v2: 10 shots timed to the VO lines of
// NASKAH-06-MAJAPAHIT-V2.md (utusan pembawa surat — tokoh fiksi; sains/sejarah
// ~70% + punchline callback surat). Format baru hasil 8 studi:
import { drive } from "./p6driver";
//   - karakter BESAR + akting (close-up wajah >=20% frame: shot 1 utusan,
//     shot 5 juru tulis); 2-3 angle per scene, kamera SELALU bergerak
//     (tracking / aerial / crane / top-down), long take + gerakan kamera.
//   - DIAGRAM = DUNIA: shot 5 + 9, PETA Nusantara menyala di LANGIT di atas
//     istana — 98 titik cahaya menyebar dari Jawa (geometri menyala di dalam
//     scene). LARANGAN MUTLAK: tidak ada papan/kertas diagram di tepi frame
//     (cacat shot 8 Pisa v2 — papan 90% keluar frame).
//   - Busur cahaya: siang terang -> redup (shot 7, dim 0.55) -> golden (9-10).
//   - TIDAK ADA teks/label/angka apa pun di dalam video (label peta dihapus,
//     pelajaran #11). Watermark "INK THE ARCHIVE" overlay di Majapahit.tsx.
//   - Zona caption: sepertiga bawah frame dikosongkan dari objek penting —
//     kamera membidik subjek di tengah/atas frame; peta langit digantung
//     tinggi (pusat y=34, di atas candi) supaya tidak turun ke zona caption.
// NO text/caption/label anywhere in the video — the story is VO + visuals only.
//
// ---- BATAS SHOT (REAL — diretine ke VO TIGOR, 4 Des 2026 ~15:56 WIB) ----
// Line starts VO Tigor (koordinator audio; work/voice/shot_starts_majapahit_tigor.json):
//   starts (dtk): 0 / 7,802 / 15,796 / 24,252 / 33,994 / 41,054 / 46,91 / 54,223 /
//   60,937 / 67,127 (+ 71,5 akhir) = frame 0/234/474/728/1020/1232/1407/1627/
//   1828/2014/2145. Durasi shot (dtk): 7,80/7,99/8,46/9,74/7,06/5,86/7,31/
//   6,71/6,19/4,37. TOTAL 71,5 dtk (VO 67,32 + outro sunyi 4,37).
//   Nama shot: hook | 1293 | sumpah | puncak | kitab | Trowulan | takhta |
//   pelabuhan | twist | outro (silent).
// CAMS + DOF + mapProgressAt + world.ts map-gate di-re-key proporsional
// (posisi % yang sama di dalam shot) dari batas v2
// (0/228/459/663/872/1040/1230/1419/1598/1778/2025). cast.ts memakai
// SHOT_STARTS_S langsung — otomatis ikut. Mix Tigor terverifikasi 71,500 dtk.
export const FPS = 30;
export const TOTAL = 2145;
export type V3 = [number, number, number];

/** Batas awal tiap shot dalam detik (REAL VO Tigor — lihat header). */
export const SHOT_STARTS_S = [0, 7.802, 15.796, 24.252, 33.994, 41.054, 46.91, 54.223, 60.937, 67.127, 71.5];
/** Batas awal tiap shot dalam frame, diturunkan dari SHOT_STARTS_S. */
export const SHOT_STARTS_F = SHOT_STARTS_S.map((s) => Math.round(s * FPS));

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
const lin = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
};

// ---------------- utusan (shot 1 + 6) ----------------
// Berlari di jalan tanah dari gapura (z=30) ke halaman istana (z=14) selama
// shot 1: 16 m / 7,60 dtk ~ 2,1 m/dtk (lari pelan bergaya, bukan sprint).
// LEGACY (Commit 5): runnerAt() = path manual lama 16 m — TIDAK LAGI dipakai
// kamera (kamera ikut worldX driver: lari 5,9 + walkSlow 1,9 = 7,8 m).
// runnerAt dipertahankan untuk DOF focus (mati selama blur OFF) + probe lama.
export const runnerAt = (t: number): { x: number; z: number } => {
  const u = clamp01(t / SHOT_STARTS_S[1]);
  return { x: 0.8 * Math.sin(t * 1.1), z: 30 - 16 * u };
};
export const runnerFaceAt = (t: number): V3 => {
  const r = runnerAt(t);
  return [r.x, 2.05, r.z];
};

// ---------------- armada motion ----------------
// Jong ships bob gently on the harbour swell (shots 3 + 4 + 8).
export const shipBobAt = (t: number, k: number) => 0.35 * Math.sin(2 * Math.PI * 0.14 * t + k * 1.7);
// Shot 2 (Fase 1 #6: 1293, SWAP dari S3): pasukan Mongol mundur ke kapal — armada menjauh 0 -> 1 sepanjang shot 2.
export const retreatAt = (t: number) => smooth((t - SHOT_STARTS_S[1]) / (SHOT_STARTS_S[2] - SHOT_STARTS_S[1]));
// Shot 8: kapal dagang asing berlayar pergi — 1 kapal tersisa menjauh 0 -> 1 sepanjang shot 8.
export const departAt = (t: number) => smooth((t - SHOT_STARTS_S[7]) / (SHOT_STARTS_S[8] - SHOT_STARTS_S[7]));
// canal water shimmer (shot 6): slow travelling ripple, strongest mid-city
export const canalAt = (t: number) => 0.5 + 0.5 * Math.sin(t * 0.9);

// ---------------- peta menyala (shot 5 nyala, shot 9 padam) ----------------
// Shot 5: titik-titik menyala 0 -> 1 selama paruh kedua shot 5 (kamera sudah
// di peta langit, f 1127-1232). Shot 9: titik-titik PADAM 1 -> 0 sepanjang
// shot 9 (callback visual — kota hilang dari peta).
export const mapProgressAt = (t: number) => smooth((t - 37.1) / (SHOT_STARTS_S[5] - 37.1));
export const mapFadeAt = (t: number) => 1 - smooth((t - SHOT_STARTS_S[8]) / (SHOT_STARTS_S[9] - SHOT_STARTS_S[8]));

// ---------------- kamera mengikuti driver (Commit 5) ----------------
// Kamera HARUS mengikuti posisi dunia driver (worldX), bukan path manual lama
// (runnerAt 16 m / slz / tz 0,9 m/dtk). Bukti before (probe-p6-commit5):
// S1 tokoh OUT sejak f120 (lookErr 8,16 m di f233); S7b w72/w74 OUT total
// (ndc x 8,65/25,06 f1585); S8b drift 0,95 m (lookErr 1,15->2,11 m).
// drive() dipanggil LANGSUNG (bukan replikasi analitik): kinematika kit
// (speed lag dt*6 + want=min(maxSpeed, 2.6*dist)) tidak bisa direplikasi
// persis tanpa menduplikasi update(). Import sirkular story<->p6driver AMAN:
// tidak ada pemakaian antar-modul saat load — drive() hanya dipanggil di
// dalam fungsi kamera saat render (sudah terbukti di probe esbuild).
/** Posisi dunia karakter dari driver: basis (bx,bz) + worldX sepanjang (dx,dz)
 *  (persis put() cast.ts). */
const drvXZ = (who: number, shot: number, f: number, bx: number, bz: number, dx: number, dz: number): { x: number; z: number } => {
  const w = drive(who, shot, f).worldX;
  return { x: bx + w * dx, z: bz + w * dz };
};

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = {
  id: number; a: number; b: number; light: Light;
  /** light multiplier: 1 = preset, <1 = dimmed (shot 7 perebutan takhta: 0,55; shot 8: 0,8) */
  dim?: number;
};
// Busur cahaya: siang terang (1-6) -> redup (7: 0,55; 8: 0,8) -> golden (9-10).
export const SHOTS: ShotDef[] = [
  { id: 1, a: SHOT_STARTS_F[0], b: SHOT_STARTS_F[1], light: "day" },            // hook: utusan BERLARI + surat, CLOSE-UP tracking
  { id: 2, a: SHOT_STARTS_F[1], b: SHOT_STARTS_F[2], light: "day", dim: 0.95 }, // 1293 (naskah B2): Wijaya di hutan Tarik, Mongol mundur ke kapal — SWAP dari S3 (Fase 1 #6, naskah B2=1293 lalu B3=sumpah)
  { id: 3, a: SHOT_STARTS_F[2], b: SHOT_STARTS_F[3], light: "day" },            // sumpah (naskah B3): Gajah Mada tangan terangkat, surat diserahkan — SWAP dari S2 (Fase 1 #6)
  { id: 4, a: SHOT_STARTS_F[3], b: SHOT_STARTS_F[4], light: "day" },            // puncak: DARI GELADAK jong + pelabuhan ramai (Fase 1 #6: dulu aerial)
  { id: 5, a: SHOT_STARTS_F[4], b: SHOT_STARTS_F[5], light: "day" },            // kitab + PETA MENYALA di langit (98 titik)
  { id: 6, a: SHOT_STARTS_F[5], b: SHOT_STARTS_F[6], light: "day" },            // Trowulan: kota bata merah, utusan tiba + serah surat
  { id: 7, a: SHOT_STARTS_F[6], b: SHOT_STARTS_F[7], light: "day", dim: 0.85 }, // perebutan takhta: istana gelap, dua kubu — FIX6 jreng: 0,55->0,85 (tokoh tidak terbaca di 0,55; tetap lebih gelap dari siang 1,0)
  { id: 8, a: SHOT_STARTS_F[7], b: SHOT_STARTS_F[8], light: "day", dim: 1.0 },  // pelabuhan sepi; kapal pergi; masjid pertama — FIX6 jreng: 0,8->1,0
  { id: 9, a: SHOT_STARTS_F[8], b: SHOT_STARTS_F[9], light: "golden" },         // twist: istana ditelan hutan/sawah; peta PADAM
  { id: 10, a: SHOT_STARTS_F[9], b: TOTAL, light: "golden" },                   // OUTRO SUNYI (tanpa CTA, pola D9+P12): reruntuhan senja; SURAT TUA di bata merah
];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
/** hard cuts only (no crossfades): one layer per frame */
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// ---------------- camera ----------------
// Aturan framing: wajah >=20% tinggi frame butuh jarak <= 3,3 x skala karakter
// (wajah 0,48 m x skala; tinggi frame di jarak d = 0,73 x d pada fov 40).
// Close-up #1 shot 1: skala 1,15, jarak ~3,5 m -> wajah ~21%. Close-up #2
// shot 5a: skala 1,15, jarak ~3,7 m -> wajah ~20%. Zona caption: subjek
// dijaga di tengah/atas frame (look di atas tengah badan, bukan di kaki).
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
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
// A3 (STANDAR-AKSI-V2): progres 0->1 di dalam satu sub-shot — dipakai look kamera
// untuk MENGIKUTI tangan/prop yang bergerak (bukan zoom statis pada pose diam).
const prog = (f: number, f0: number, f1: number) => clamp01((f - f0) / (f1 - f0));

// The great candi stands at the origin, ~26 m tall; the palace courtyard
// spreads around it, the harbour lies to the north (-z), sawah to the south (+z).
// Vertical FOV 40 deg shows 0.73 x distance of height, so wides sit ~80-95 m out.
// --- shot 1: tracking CLOSE-UP utusan berlari (kamera di depan, mundur bersamanya) ---
// Frame 100 (still-test v2): wajah hanya ~16% + surat di 80% — TERLALU JAUH.
// Perbaikan: jarak 3,55 m -> ~2,8 m (wajah ~20,5%) + look di dada (y 1,7)
// supaya wajah di sepertiga atas dan surat di ~77% (di atas garis caption 82%).
// Commit 5: kamera ikut worldX driver (bukan runnerAt 16 m). Utusan: basis
// (0,30), dz=-1 — lari 5,9 + walkSlow 1,9 = 7,8 m. Bukti before: f120 kepala
// OUT (ndc -1,01), f233 lookErr 8,16 m. x karakter = 0 (tanpa sway sinus).
const S1a = (f: number) => {
  const zc = drvXZ(11, 1, f, 0, 30, 0, -1).z; // basis (0,30), dz=-1
  // FIX probe-p6: kamera 4 m di belakang + lebih rendah, look ke torso (y=1,0) — dulu
  // 2,45 m + look kepala (y=1,7) sehingga kaki terpotong (OUT) padahal badan 68%.
  return { pos: [1.35, 1.6, zc - 4] as V3, look: [0, 1.0, zc] as V3, fov: 44 };
};
const S1b = (f: number) => {
  const zc = drvXZ(11, 1, f, 0, 30, 0, -1).z; // Commit 5: ikut worldX driver
  const ox = 5.2 - 0.8 * smooth((f - 187) / 47); // side tracking, slow push-in
  // A3: look naik mengikuti surat yang diangkat utusan — 0,35 (bukan 0,5):
  // look 2,1 mendorong kaki keluar frame di f233 (py 1949, terpotong 29 px);
  // surat terangkat (~2,0 m) tetap di tengah dengan look 1,95.
  // FIX7 (f233): kamera TURUN 2,4->1,8 saat lift->1 + look NAIK 1,6->2,15 —
  // frame miring ke atas mengikuti surat terangkat, kaki tetap IN (kamera
  // rendah + look tinggi = kaki turun di frame, bukan keluar).
  const lift = clamp01((f - 140) / 40);
  return { pos: [ox, 2.4 - 0.6 * lift, zc + 1.5] as V3, look: [0, 1.6 + 0.55 * lift, zc] as V3, fov: 46 };
};
// --- shot 2: 1293 (Fase 1 #6 SWAP: dulu S3). Hutan Tarik + Mongol mundur ---
// A4: S2a DIPERDEKAT (dulu 22 m, Wijaya ~11%) — kini ~4,9 m, Wijaya ~37%.
// FIX probe-p6: dulu [7,2.8,15.5] (6,3 m, 26,5% LEMAH) — kini [6.2,2.6,14.2].
// A3: look NAIK mengikuti lengan Wijaya yang menunjuk (naik di sekitar f=318).
// FIX6 (f352 fix-baseline): kaki Wijaya TERPOTONG di tepi bawah (pushK 0,002
// mendorong masuk selama shot + look y 1,6-2,1 terlalu tinggi mengikuti lengan).
// Kini kamera mundur sedikit (6,5,2,7,15) + look turun (1,4+0,3u) + pushK 0,001
// — kaki IN, lengan menunjuk tetap terbaca. Armada Mongol TIDAK terlihat dari
// sini (di balik candi) — itu tugas S2b aerial, bukan S2a (CU menunjuk).
const S2a = (f: number) => {
  const u = prog(f, 300, 340);
  return dolly([6.5, 2.7, 15], [4, 1.4 + 0.3 * u, 10], pushK(f, 234, 0.001), { fov: 44 });
};
// A3: look S2b mengikuti armada yang mundur ke utara (look z -55 -> -80).
const S2b = (f: number) => {
  const u = prog(f, 354, 474);
  return dolly([8, 14, 40], [0, 2, -55 - 25 * u], pushK(f, 354, 0.0015), { fov: 50 });
};
// FIX7 (re-maptest f410 aerial ~3-4%H): aerial S2b HANYA establishing armada
// (f354-403, 50f), lalu CUT ke close-up GM yang masuk (walkProud t=5,51,
// basis (2,12) jalan -z). S2c mengikuti GM (drvXZ) 5 m dari selatan —
// jalan terbaca ~35%H di f430 (bukan bintik aerial).
const S2c = (f: number) => {
  const p = drvXZ(31, 2, f, 2, 12, 0, -1);
  return dolly([p.x, 2.2, p.z + 5], [p.x, 1.2, p.z], pushK(f, 404, 0.0015), { fov: 44 });
};
// --- shot 3: sumpah di halaman istana (Fase 1 #6 SWAP: dulu S2) ---
// S3a: medium-wide halaman istana + Gajah Mada (~15%, bukan speck 6%).
// FIX probe-p6: dulu [11,6.5,30] (GM 6,1% — terlalu kecil untuk dibaca sebagai tokoh).
// FIX6b (f550 LEMAH): S3a LAMA (5,3.5,20) terlalu ke kanan + terlalu dekat —
// utusan HUGE + terpotong kanan-bawah, HW + Wijaya keluar frame. Kini
// TENGAH + MUNDUR (0,4,26): keempat tokoh masuk frame, candi jadi latar.
// FIX6d (f550 fix4c GAGAL): (2,3.2,22) masih terlalu jauh — GM ~15%H,
// dinding 55% + paving kosong 35%. Kini (2,3.0,19) look (0,5,1,6,11):
// GM 9 m ~22%H, look di dada GM (pusat vertikal frame, paving tidak kosong).
const S3a = (f: number) => dolly([2, 3.0, 19], [0.5, 1.6, 11], pushK(f, 474, 0.0015), { fov: 44 });
// A3: look S3b NAIK mengikuti lengan Gajah Mada yang terangkat bersumpah.
// FIX6: kamera z 8,2 -> 18, look z 4,4 -> 12 (tokoh di z=12).
// FIX6c (f625 fix4b): S3b LAMA (0,2.6,20) look (0,5,2,12,5) — utusan di
// (2,24,13,69) 1,74 m di kanan sumbu, di luar half-width 1,43 m (6,3 m):
// serah surat TIDAK terbaca (GM menjangkau ke NOBODY). Kini kamera
// (1,2.8,21) look (1,2,12): GM 11 m + utusan 7,3 m, keduanya dalam frame
// (GM ~19%H, utusan ~28%H) — titik serah di tengah frame.
const S3b = (f: number) => {
  const u = prog(f, 530, 570);
  return dolly([1, 2.8, 21], [1, 2.0 + 0.5 * u, 12], pushK(f, 591, 0.002), { fov: 46 });
};
// A3: look S3c BERGESER dari Gajah Mada ke utusan mengikuti surat yang berpindah tangan.
// FIX6: kamera z 10,5 -> 18, look z 5,2 -> 12 (tokoh di z=12-14).
const S3c = (f: number) => {
  const u = prog(f, 662, 728);
  return dolly([4.6, 2.6, 18], [1.2 - 1.0 * u, 1.6, 12], pushK(f, 662, 0.002), { fov: 46 });
};
// --- shot 4: puncak, DARI ATAS GELADAK JONG (§4.3 Fase 1 #6: dulu aerial kembar S3b) + pasar ---
// A4: S4a DIPERDEKAT (~5,2 m, pelaut ~34%) — dulu 9,6 m (~26%), probe-p6: 22,2% LEMAH.
// FIX probe-p6: kamera lebih dekat ke pelaut-1; layar atas tetap di luar frame (9:16)
// tapi tiang + layar bawah + geladak terbaca.
// FIX6 (f780 fix3): kamera LAMA (1,5,3,8,-67,5) 4 m — 3 pelaut (lebar 4 m) TIDAK
// MUAT (half-width 0,9 m): w41/w42 terpotong tepi kiri, w43 HUGE di kanan,
// layar 60% frame. Kini (0,4,5,-62) look (0,3,0,-71): 9-11 m, ketiga pelaut
// dalam frame (~20%H, wide geladak) + layar di belakang mereka.
// FIX6t (f780 fix4s): w41 MASIH terpotong tepi kiri (2 m di kiri sumbu di 9 m,
// half-width 2,05 m + pushK). Kamera geser kiri + mundur (-0,5,4,5,-61).
const S4a = (f: number) => dolly([-0.5, 4.5, -61], [-0.5, 3.0, -71], pushK(f, 728, 0.0015), { fov: 46 }); // geladak: layar + pelaut menarik tali
const S4a2 = (f: number) => dolly([5, 5.5, -80], [0, 2.5, -68], pushK(f, 822, 0.0015), { fov: 46 }); // FIX9a (f860): dari haluan TIMUR-LAUT, tinggi 5,5 m — geladak + pelaut + laut/langit di latar, layar ter-foreshorten (bukan bidang beige 85% seperti dari haluan lurus); dari haluan, menyusuri geladak; armada + pelabuhan di latar
// A4: S4b DIPERDEKAT + DIPUSATKAN ke pedagang-0 (~5,0 m, ~31%) — dulu 13 m (~18%),
// probe-p6: 21,9-27,3% LEMAH + pedagang-0 di tepi kiri; probe-p6 ronde 2: 29,9% di
// awal shot — base didekatkan 0,4 m lagi. Look diarahkan ke pasar (x 16,5) supaya
// kios ikut masuk frame kanan.
const S4b = (f: number) => dolly([14.0, 3.4, 21.5], [16.5, 1.6, 15], pushK(f, 880, 0.001), { fov: 46 }); // pasar dekat (FIX7: mundur+naik, look ke kelompok pedagang)
// --- shot 5: juru tulis + peta langit ---
// A3: look S5a mengikuti quill yang bergerak melintasi lontar (x -2 -> -1,7),
// lalu NAIK saat quill diangkat (u>0,7).
// FIX6e (f1040/f1080 fix4d): (0.2,2.2,16) TERLALU DEKAT + RENDAH — hanya
// kepala juru tulis (di pita subtitle, P29) + meja, lengan/quill tidak
// terlihat, HW di luar frame. Kini (0.2,2.6,19) look (-3,2,1,5,12,3):
// 7 m, menunduk ke meja — badan + lengan + quill + meja terbaca, juru
// tulis + HW sama-sama dalam frame.
// FIX6f: close-up diagnostik (-2,1.6,15) MEMBUKTIKAN lengan TIDAK ADA
// (bukan framing) — akar = hy reach mode sit di bawah meja. Kamera
// DIKEMBALIKAN ke FIX6e; perbaikan di toon.ts (hy sit) + world.ts (meja
// rendah 0,45 m, FIX6h).
// FIX6g (f1080 fix4f-s5b): lengan MASIH tidak terlihat setelah hy sit —
// probe-scribe-arms MEMBUKTIKAN lengan DIGAMBAR (tangan kanvas 748,8 =
// 0,56 m) tapi DI BAWAH meja 0,75 m. Akar = meja terlalu tinggi untuk
// juru tulis berlutut (bahu 0,66 m). FIX6h: meja 0,75 -> 0,45 m.
const S5a = (f: number) => {
  const u = prog(f, 1020, 1140);
  const lift = clamp01((u - 0.7) / 0.3);
  // FIX7b (f1130): kamera (0,2,2,6,19) TERLALU DEKAT — juru tulis + HW
  // (2,5 m berjauhan) KEDUANYA terpotong tepi; kneel + lengan tak terbaca.
  // Mundur ke z=22 (10 m, half-width ~2,3 m) — keduanya utuh bermargin.
  return dolly([0.2, 2.6, 22], [-3.2 + 0.3 * u, 1.5 + 0.3 * lift, 12.3], pushK(f, 1020, 0.002), { fov: 44 });
};
const S5b = (f: number) => dolly([0, 8, 58], [0, 24, 0], pushK(f, 1140, 0.0015), { fov: 48 }); // peta menyala di langit (pusat y=34, di atas candi)
// --- shot 6: Trowulan ---
const S6a = (f: number) => dolly([-30, 15, 84], [0, 11, 0], pushK(f, 1232, 0.0015), { fov: 46 });
// FIX7 (re-maptest f1240 aerial ~2-3%H): wide S6a HANYA establishing kota
// (f1232-1279), lalu CUT ke follow-shot utusan yang masuk (walk 5,8 m
// t=0, basis (1,5,18) arah (-0,22,-0,98)). S6a2 mengikuti utusan (drvXZ)
// 5 m dari selatan — jalan terbaca ~35%H di f1300 (bukan bintik aerial).
const S6a2 = (f: number) => {
  const p = drvXZ(61, 6, f, 1.5, 18, -0.22, -0.98);
  return dolly([p.x, 2.2, p.z + 5], [p.x, 1.2, p.z], pushK(f, 1280, 0.0015), { fov: 44 });
};
// FIX7 (re-maptest f1340): kamera DITARIK ke selatan penuh (0,18,5) — kamera
// lama (1,8,15,5) di tenggara, SEJAJAR garis HW–utusan: HW 67%H menutupi
// utusan di belakangnya, surat (tangan utusan) tampak di sisi HW. Dari selatan
// kedua tokoh berdampingan (jarak 6,5 m, keduanya ~45%H, seperti f625) +
// kid warga (0,91,13,19) 5,4 m dari kamera (bukan 2,2 m — tidak memenuhi
// foreground). TEST framing: look TETAP di titik tengah HW–utusan
// (−0,24,11,96) — look lama mengikuti surat (−0,57,11,68 di f1395) menaruh
// HW di tepi kanan frame (proyeksi camAt+three.js bilang HW 45% tengah,
// frame bilang tepi kanan — framing renderer tidak cocok proyeksi;
// look tengah = uji empiris apakah look mengendalikan centering).
// FIX7b (f1395): look.x −0,24→+0,06 (geser 0,3 m ke timur) — kepala utusan
// yang membungkuk terpotong tepi kanan; geser ini memasukkannya penuh.
const S6b = (f: number) => {
  return dolly([0, 2.4, 18.5], [0.06, 1.35, 11.96], pushK(f, 1319, 0.002), { fov: 40 });
};
// --- shot 7: perebutan takhta (gelap) ---
// A4: S7a DIPERDEKAT + DIFOKUSKAN ke Hayam Wuruk yang menunjuk (~5,3 m, ~34%).
// FIX probe-p6 (KRITIS): look dulu bergeser -2 -> +2 mengikuti arah tunjuk sehingga
// HW (x=-5) KELUAR frame (ndc x=-1,79). Kamera HARUS tetap di aktor; arah tunjuk
// dibaca dari lengan yang mengarah ke kanan (Wijaya implied off-frame).
// Commit 5: look ikut worldX HW (w71 berjalan +x 1,5 m ke takhta, t=1,4-3,9)
// + look y 1,8 -> 1,2. Bukti before: f1518 kaki TERPOTONG (py 2070) — HW
// mendekat (worldX 1,30) + look terlalu tinggi. Kandidat: lookY 1,2 MENANG
// (f1440 33,8%H + f1518 43,6%H, kaki IN bermargin; 1,5: kaki 1840, mepet tepi).
// FIX7 (re-maptest f1440 VOID TOTAL): staging HW di (x,-5,4) + kamera z=8,5
// — push-in S7a MENYEBERANG muka candi z=8 di f1466; sesudah itu kamera di
// DALAM base1 (backface-culled) → frame cokelat polos. HW PINDAH ke z=9
// (di DEPAN muka candi) + kamera ke z=13 + look z 4→9 — kamera selalu di
// selatan muka candi (z≥9), HW di antara kamera dan candi.
const S7a = (f: number) => {
  const x71 = drvXZ(71, 7, f, -5, 9, 1, 0).x; // HW basis (-5,9), dx=+1 ke takhta
  return dolly([-2, 2.0, 13], [x71, 1.2, 9], pushK(f, 1407, 0.002), { fov: 44 });
};
// A4/A3: S7b DIREFRAME — two-shot kubu Wijaya (Commit 5, kandidat C3f).
// w72 (x=5-worldX, z=4) + w74 (8,7): kamera diagonal dari tenggara, look =
// midpoint + bias 0,5 ke w74 (kompensasi drift: look ikut w72 ke kiri,
// w74 statis bergeser kanan relatif terhadap look; pushK diperlambat
// 0,0015 -> 0,0008 supaya framing stabil).
// Bukti before: w72/w74 OUT total (ndc x 8,65/25,06 f1585; lookErr 11,6 m).
// Kandidat: C1/C2 GAGAL (w74 OUT f1585+); C3 MENANG tapi pushK 0,0015 merusak
// (w74 OUT f1626, px 1129); C3f: w72+w74 IN semua frame (f1585: w72 px 184,
// w74 px 835; f1626: w72 px 126, w74 px 946).
// Trade-off JUJUR: kedua tokoh 14-25%H (A4 LEMAH — geometri 5,4 m dalam 9:16;
// two-shot penuh = ~16-18%H, tidak bisa 30% tanpa menggeser tokoh).
// w73 (prajurit, x=-8) DI LUAR FRAME — kubu kiri terlihat di S7a; prajurit
// TETAP x=-8 (geser x + geser kamera = pasangan Commit 5, sudah dipenuhi:
// kamera digeser, prajurit tidak).
const S7b = (f: number) => {
  const x72 = drvXZ(72, 7, f, 5, 11, -1, 0).x; // Wijaya basis (5,11), dx=-1 masuk
  const midX = (x72 + 8) / 2;
  // FIX6 (maptest f1585): kamera LAMA (midX+4.5,2.5,14) look z=5,5 — tokoh
  // di DALAM tapak candi (z=4-7), garis pandang menembus muka selatan.
  // Kini kamera z=20, look z=11,5 (tokoh di z=11-12, halaman terbuka).
  return dolly([midX + 4.5, 2.5, 20.0], [midX + 0.5, 1.5, 11.5], pushK(f, 1520, 0.0008), { fov: 46 });
};
// --- shot 8: pelabuhan sepi + masjid ---
// A4: S8a DIPERDEKAT (~5,4 m, kapten ~33%) — dulu 17 m (~14%), probe-p6: 22,2% LEMAH.
// Kamera mengikuti kapal yang menjauh (departAt 0->1) + look NAIK mengikuti lambaian.
// FIX6 (maptest f1680 + fix4k): kamera LAMA x=2 — segaris dengan tiang (kapten 99%
// tertutup tiang; kapten + tiang di (0,sz) yang sama). Kini x=6: kamera dari
// timur-laut, tiang jadi garis tipis di kiri kapten, bukan menutupinya.
// FIX6k: x=6 SAJA tidak cukup — kapten di (0,sz) TEPAT DI BELAKANG layar bawah
// sail2 (DoubleSide). Kapten PINDAH ke (2,2,sz) (cast.ts); look ikut x=2,2.
// FIX6l (f1680 fix4k2): kapten di x=2,2 BEBAS dari layar+tiang TAPI kini
// tersembunyi di balik STRUKTUR BATA (dermaga?) di utara kapal — hanya puncak
// topi emas yang mengintip. Kamera PINDAH KE SELATAN (sz+6): kapten melambai
// KE kota (selatan) — dari selatan terlihat DEPANnya, struktur bata di utara
// tidak lagi di antara kamera dan kapten.
const S8a = (f: number) => {
  const dep = departAt(f / FPS);
  const sz = -72 - dep * 34;
  const u = prog(f, 1650, 1690);
  return dolly([6, 3.2, sz + 6], [2.2, 2.8 + 0.5 * u, sz], pushK(f, 1627, 0.0015), { fov: 46 });
};
// A4/A3: S8b DIREFRAME — bukan wide masjid 28 m, tapi medium pedagang yang BERJALAN
// pergi; kamera MENGIKUTI pedagang ke utara (z = tz + 4,5) sehingga jarak tetap ~5,2 m.
// FIX probe-p6 (KRITIS): kamera dulu tetap di [-10,2.5,-14] sementara pedagang berjalan
// ke utara 0,9 m/dtk — di akhir shot pedagang MELEWATI kamera (ndc z=-6,36, di belakang
// kamera, tinggi -2246%). Probe-p6 ronde 2: 27,8% di awal — offset didekatkan 0,5 m.
// Masjid di latar kanan tidak tercapai di 9:16 (x=30, 65° ke kanan) — masjid tetap
// terlihat di S8a/wide, bukan di S8b.
// Commit 5: tz ikut worldX driver (bukan 0,9 m/dtk manual). Pedagang: basis
// (-6,-20), dz=+1, walk 4,0 m @ 0,6. Bukti before: lookErr 1,15 -> 2,11 m
// (f1733->f1827), kepala bergeser kiri (ndc -0,38 -> -0,70). %H ~26-27%
// (A4 LEMAH, pre-existing — jarak kamera tidak diubah Commit 5).
const S8b = (f: number) => {
  const tz = drvXZ(81, 8, f, -6, -20, 0, 1).z; // Commit 5: ikut worldX driver
  // FIX9a (f1806): kamera TURUN 2.3->1.6 + look NAIK 1.5->1.9 — pandangan
  // miring ke atas: langit/laut masuk ~25% atas frame (dulu halaman beige
  // ~80%); kepala pedagang tetap ~55%H (di atas pita subtitle 62-75%H).
  // FIX9b: look 1.9->1.7 + kamera 1.6->1.8 — kaki pedagang KEMBALI masuk
  // frame (f1806 firsthand: kaki terpotong tepi bawah); langit tetap ~40%.
  return dolly([-8.5, 1.8, tz + 4.5], [-6, 1.7, tz], pushK(f, 1733, 0.002), { fov: 46 });
};
// --- shot 9: twist, DARI DALAM SAWAH (§4.3 Fase 1 #6: dulu wide golden kembar S6a) ---
// A3: kamera MENGIKUTI petani yang berjalan ke utara (z petani + 5 m); low-angle di sawah.
// FIX probe-p6 (KRITIS): look dulu ke candi (y=9) sehingga petani (y=0, x=3) KELUAR
// frame kanan (ndc x=2,01). Kini look ke petani (y=1,8, sedikit di atas kepala supaya
// puncak candi ikut masuk frame atas). FIX ronde 3: petani + kamera digeser ke x=0
// (jalur candi) — dulu petani x=3, kamera menoleh timur-laut, candi (x=0) di luar
// frame kiri (ndc x=-1,65); kini petani + candi searah utara (sudut ke candi 5,1°).
const S9a = (f: number) => {
  const fz = 56 - 0.8 * (f / FPS - SHOT_STARTS_S[8]); // z petani-1 (lihat cast.ts S9)
  // FIX11 (B1 S9 bigchange 29% <35, video re-maptest-2): pushK 0,001->0,002 —
  // dolly-in 2x lebih cepat (pola FIX8-D S10 motion 10,6->12). BUKAN reframe
  // (jalur/sudut kamera sama); probe jalan f1880 tetap di S9a.
  return dolly([0, 1.3, fz + 5], [0, 1.8, fz], pushK(f, 1828, 0.002), { fov: 48 });
};
const S9b = (f: number) => dolly([0, 24, 64], [0, 10, 0], pushK(f, 1889, 0.001), { fov: 46 }); // FIX9a (f1892): aerial OBLIK rendah (dulu 52 m tegak lurus — cobble gelap top-down 85%): 24 m + 64 m selatan, miring 12° — langit ~24% atas + candi bermandikan matahari + sawah; peta di langit tetap di porsi atas (look y 10)
// FIX6 (S9b CUT — keputusan parent, maptest f1966/f2000 aerial VOID): aerial
// HANYA establishing singkat (20f), lalu CUT ke close-up callback: petani
// close-up — kepala menunduk + shadeEyes TERBACA. Kriteria: "menunduk terbaca,
// bukan VOID" (f1966). fz dijepit di 54 (petani berhenti jalan 2,5 dtk).
const S9bClose = (f: number) => {
  const dt = f / FPS - SHOT_STARTS_S[8];
  const fz = Math.max(54, 56 - 0.8 * dt); // z petani-1 (berhenti di 54)
  // FIX6o (f1966/f2000 fix4n): kamera LAMA (-1,2,0,fz+6) look (-1,5,1,5,fz+1)
  // — 6 m, half-width 1,4 m; kedua petani DI LUAR frame (w91 1,5 m kanan,
  // w92 2,5 m kiri). Kini (-1,25,2,5,fz+9) look (-1,25,1,5,fz+1): 7-9 m,
  // petani 2,5 m bersebelahan, keduanya dalam frame (~25-28%H).
  // FIX6p (f1966 fix4o): bowHead w91 TIDAK TERLIHAT di wide (kepala tegak
  // padahal probe driver headTilt 9,3 + tilt 12, dan probe-bowhead membuktikan
  // bodyFront memutar badan 12° + kepala 21,3°) — uji close-up sementara
  // pada w91 saja: kamera (0,2,0,58) look (0,1,5,54). Bila bow terbaca di
  // close-up = masalah SKALA wide; bila tidak = rotasi tidak sampai ke render.
  // FIX6q (f1966 fix4p): close-up MEMBUKTIKAN bow LOLOS (~50%H, kepala
  // menunduk + wajah duka JELAS) — bow-nya ADA, wide 25%H terlalu kecil
  // untuk membacanya. Kamera final: medium two-shot 6,5 m (~35-40%H),
  // (-1,25,2,2,fz+7,5) look (-1,25,1,5,fz+1) — bow + shadeEyes terbaca
  // tanpa kehilangan two-shot.
  // FIX6r (f1966/f2000 fix4q): bow w91 TERBACA (kepala menunduk, topi miring)
  // + shadeEyes w92 TERBACA (tangan di dahi) TAPI w92 TERPOTONG tepi kiri
  // (setengah badan keluar frame — dia 1,25 m di kiri sumbu di 5,6 m,
  // half-width 1,27 m). Kamera geser kiri + mundur: (-1,6,2,2,fz+8,5)
  // look (-1,6,1,5,fz+1) — w92 0,9 m kiri (masuk), w91 1,6 m kanan (masuk).
  // FIX6s (f1966 fix4r, dibaca firsthand): klaim "w91 masuk" di atas
  // TERBANTAH frame — w91 SETENGAH KELUAR tepi kanan, kepalanya (bow)
  // tidak terbaca. Geser kiri -1,6 -> -1,25 MENYEBABKAN ini: sumbu harus
  // di TENGAH pasangan (w92 -2,5 / w91 0 -> tengah -1,25), bukan di w92.
  // Kamera (-1,25,2,2,fz+9,5) look (-1,25,1,5,fz+1): pasangan terpusat +
  // 1 m mundur untuk margin; bow w91 + shadeEyes w92 keduanya dalam frame.
  // FIX11 (B1 S9 bigchange 29% <35): pushK 0,001->0,003 — dolly-in 3x lebih
  // cepat di two-shot (pola FIX8-D); jarak 8,6 m -> ~6,5 m di f2000, subjek
  // ~35%H (tetap dalam frame, margin FIX6r terjaga). BUKAN reframe.
  return dolly([-1.25, 2.2, fz + 9.5], [-1.25, 1.5, fz + 1], pushK(f, 1909, 0.003), { fov: 46 });
};
// --- shot 10: OUTRO SUNYI, surat tua di bata merah -> crane up ---
const S10a = (f: number) => dolly([13.2, 2.6, 11.0], [11, 0.8, 9], pushK(f, 2014, 0.003), { fov: 42 }); // surat tua di tanah + anak (FIX7: kamera dekat 2,6 m, anak ~26%H) — FIX8 #6 (B1 S10 motion 10,6->12): pushK 0,002->0,003 (dolly-in lebih kuat = motion naik) — FIX9b: REVERT reframe FIX9a (mundur 4,5 m): firsthand f2064 = semak (12,8) RAKSASA di tepi kanan + anak mengecil 26%->12%H + surat tak terlihat + langit TETAP tak masuk (dinding 26 m, kamera 4 m darinya) — S10a bukan shot langit, colorful f2064 diterima LEMAH ronde ini
// A4: S10b DIPERDEKAT (~3,6 m, anak ~36%) — dulu 18 m (~13%), probe-p6: 26,5% LEMAH.
// A3: look NAIK mengikuti tangan anak yang melambai.
const S10b = (f: number) => {
  const u = prog(f, 2080, 2145);
  return dolly([12.8, 2.2, 12.2], [11.3, 1.0 + 0.5 * u, 9.2], pushK(f, 2080, 0.002), { fov: 42 });
};
const S10c = (f: number) => dolly([24, 20, 86], [0, 12, 0], pushK(f, 2125, 0.0015), { fov: 46 });

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: S1a },
    { f: 133, cut: true, s: S1b },
  ],
  2: [
    { f: 234, s: S2a },
    { f: 354, cut: true, s: S2b },
    { f: 404, cut: true, s: S2c }, // FIX7: GM walk close-up (f410 aerial)
  ],
  3: [
    { f: 474, s: S3a },
    { f: 591, cut: true, s: S3b },
    { f: 662, cut: true, s: S3c },
  ],
  4: [
    { f: 728, s: S4a },
    { f: 822, dur: 60, s: S4a2 },
    { f: 880, cut: true, s: S4b },
  ],
  5: [
    { f: 1020, s: S5a },
    { f: 1140, cut: true, s: S5b }, // FIX7: CUT 1127->1140, kneel peak f1115-1130 di S5a
  ],
  6: [
    { f: 1232, s: S6a },
    { f: 1280, cut: true, s: S6a2 }, // FIX7: utusan walk follow (f1240 aerial)
    { f: 1319, cut: true, s: S6b },
  ],
  7: [
    { f: 1407, s: S7a },
    { f: 1520, cut: true, s: S7b },
  ],
  8: [
    { f: 1627, s: S8a },
    { f: 1733, cut: true, s: S8b },
  ],
  9: [
    { f: 1828, s: S9a },
    { f: 1889, dur: 10, s: S9b }, // FIX6 CUT: aerial establishing singkat (10f)
    { f: 1899, cut: true, s: S9bClose }, // FIX7 CUT: 1909->1899, gasp peak f1915 di dalam close-up
  ],
  10: [
    { f: 2014, s: S10a },
    { f: 2080, cut: true, s: S10b },
    { f: 2125, dur: 60, s: S10c }, // FIX7: CUT 2099->2125, puncak wave f2115 di S10b close-up
  ],
};
export const camAt = (id: number, f: number): Cam => run(CAMS[id], f);

// ---------------- lens: depth of field ----------------
// BLUR OFF TOTAL (Fase 1 #6, perintah L 3 Des 18:27 — "Gak usah pake blur"):
// cInf 0 di SEMUA entri. Focus tetap dipertahankan (dipakai focusAt bila
// LensBlur dihidupkan kembali) tapi tidak memengaruhi gambar selama cInf 0.
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 0, focus: (f) => runnerFaceAt(f / FPS) }, // hook close-up: wajah utusan
  { f: 133, cInf: 0, focus: (f) => runnerFaceAt(f / FPS) },
  { f: 234, cInf: 0, focus: () => [4, 2, 10] }, // 1293 hutan Tarik (SWAP)
  { f: 354, cInf: 0, focus: () => [0, 2, -55] }, // wide pelabuhan, kapal menjauh (SWAP)
  { f: 474, cInf: 0, focus: () => [0, 3, 3] }, // halaman sumpah (SWAP)
  { f: 591, cInf: 0, focus: () => [0, 2.1, 4] }, // Gajah Mada close (SWAP)
  { f: 662, cInf: 0, focus: () => [1.2, 1.6, 5.2] }, // serah surat (SWAP)
  { f: 728, cInf: 0 }, // geladak jong
  { f: 822, cInf: 0 }, // geladak dari haluan
  { f: 880, cInf: 0, focus: () => [17, 2, 14] }, // pasar dekat
  { f: 1020, cInf: 0, focus: () => [-2, 1.9, 8] }, // juru tulis close-up
  { f: 1127, cInf: 0 }, // peta langit
  { f: 1232, cInf: 0 }, // kota wide
  { f: 1319, cInf: 0, focus: () => [0, 1.2, 12.5] }, // CU tangan + surat
  { f: 1407, cInf: 0, focus: () => [0, 3, 4] }, // dua kubu
  { f: 1520, cInf: 0 },
  { f: 1627, cInf: 0 }, // kapal terakhir
  { f: 1733, cInf: 0, focus: () => [30, 5, -32] }, // masjid
  { f: 1828, cInf: 0, focus: () => [0, 9, 0] }, // twist dari dalam sawah
  { f: 1889, cInf: 0 }, // aerial tinggi, peta padam
  { f: 2014, cInf: 0, focus: () => [12, 2.2, 8] }, // surat tua
  { f: 2080, cInf: 0, focus: () => [0, 12, 0] },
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
