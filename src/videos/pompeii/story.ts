// Timeline of the Pompeii short — FASE 1 rework (standar D9, 2026-12-04).
// RETIME ke VO Tigor (ElevenLabs, 63.242 dtk) — SHOT_STARTS_S dari
// work/voice/shot_starts_pompeii_tigor.json (parent, terverifikasi 13:21).
// Line starts Tigor: 0 / 5.567 / 13.842 / 20.709 / 26.865 / 31.972 / 38.885 /
// 44.992 / 51.866 / 59.742 s (total 67.5 dtk, 2025f). Shot 10 = twist + outro sunyi
// 4.258 dtk (pola D9). TANPA CTA (Baris 10 CTA dihapus, preseden D9 + P12).
// Baris->shot (naskah Tigor, 139 kata): 1 hook/kota ramai | 2 langit hitam |
// 3 hujan batu | 4 awan panas | 5 Plinius Muda | 6 dua surat | 7 jenazah |
// 8 penggalian 1748 | 9 Fiorelli 1863 | 10 twist + outro sunyi.
// Protagonis TITUS (baker) aktor S1-S4, Plinius Muda S5-S6, Archaeologist/Fiorelli
// S7-S10; 15 verb tubuh berbeda. DOF OFF TOTAL (cInf 0 semua — perintah L, blur OFF).
// S4 = torn + RUN tracking + RESCUE (awan panas: v2 S4+S5 digabung);
// S5 = POINT + WAVE kapal (v2 S6a+S6c); S6 = WRITE 2 setup (v2 S6b, diperpanjang);
// S9 = TOUCH + HOLD roti (callback, 2 setup); S10b = CUT ke CU shard (bukan crane glide).
// P5v3 (shot list §D S9): bread callback DIGANTI tuang plester + cetakan terangkat
// (narasi "menuang plester" — P1 literal). S9a = Fiorelli menuang plester dari
// bejana ke rongga galian (8,8); S9b = cetakan plester DIANGKAT — wajah muncul.
// P5v3 (S5/S6): Pliny pindah ke (-4,98) di S5 (barat meja — meja tidak lagi
// tepat di belakangnya, kapal + teluk terlihat); S6 = 3 setup (wajah -> INSERT
// top-down/45° -> wajah kembali, ekspresi + isyarat baru).
// Shot plan: 1 bakery close-up (Titus + oven, hook), 2 busy town -> sky blackens,
// 3 pumice rain + ash strata piling, 4 pyroclastic surge (Titus torn -> lari -> tolong),
// 5 Pliny at Misenum (terrace + rescue ship), 6 Pliny writes the two letters,
// 7 DIAGRAM = DUNIA: strata cutaway cross-section of the buried town (NO board/paper,
// NO text/numbers in video), 8 time passes: ash mounds -> dig 1748, 9 Fiorelli 1863
// (bread callback close-up — carbonised loaf, wajah terakhir yang terawetkan),
// 10 Pompeii today (twist) + outro sunyi.
// Continuous slow push-ins; big reframes are cuts; no hand-held float.
// NO text/caption/label anywhere in the video — captions are burned at mux.
// Watermark "INK THE ARCHIVE" is a DOM overlay in Pompeii.tsx.
// The town stands at the origin; Vesuvius looms to the north (-z, ~280 m out);
// the bay / Misenum terrace is to the south (+z, sea plane beyond z = 55).
// Oven at (-7, 0, 11); strata cutaway at (0, 0, -14); bread slab at (2, 0, 12).
// P5v4 (2026-12-05): 20 shot pecahan dari 10 baris VO — SHOT_STARTS_S v3 TETAP
// (narasi tidak digeser); tiap shot baru adalah PECAHAN dalam rentang baris VO.
// Kamera: >=2 key/shot, interval key <=2,5 dtk, pushK lantai 0,0025/f.
// whipPan (6f) + orbitPos dari bridge/story.ts; insertCU untuk ECU S11/S13/S17/S19.
// DOF OFF TOTAL (cInf 0 semua — perintah L, blur OFF). Light: day/storm/indoor/
// dusk/golden per Color Script shot list §D (storm/dusk/indoor BARU di lights.ts).
import { orbitPos, whipPan, insertCU } from "../bridge/story";

export const FPS = 30;
export const TOTAL = 2025;
export type V3 = [number, number, number];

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

// ---------------- eruption timeline (tau = story time in seconds) ----------------
// Keyed ke line starts TIGOR: S1 0 / S2 5.567 / S3 13.842 / S4 20.709 / S5 26.865 /
// S6 31.972 / S7 38.885 / S8 44.992 / S9 51.866 / S10 59.742 s.
// eruptionAt: the smoke column over Vesuvius. 0 while the town is at peace,
// ramps up as the sky blackens (shot 2), full through the pumice fall, the
// dilemma and the surge (shots 3-4), thinner seen from Misenum (shot 5-6),
// gone once the town is buried (shots 7+).
export const eruptionAt = (t: number) =>
  lin([[0, 0], [5.567, 0], [9.0, 0.9], [13.842, 1], [26.865, 1], [31.972, 0.55], [38.885, 0], [67.5, 0]], t);
// ashAt: how much of the town is under ash. Builds through shots 2-4, complete
// in shots 5-8 (buried), partly cleared in the ruins shot 10.
export const ashAt = (t: number) =>
  lin([[0, 0], [5.567, 0], [13.842, 0.25], [20.709, 0.7], [26.865, 1], [51.866, 1], [59.742, 0.55], [67.5, 0.4]], t);
// surgeAt: the pyroclastic surge sweeping in during shot 4 only (awan panas).
export const surgeAt = (t: number) =>
  lin([[0, 0], [20.709, 0], [21.7, 0.35], [23.5, 1], [26.865, 1], [27.8, 0], [67.5, 0]], t);
// ashDarkAt: the sky darkening as ash blots out the sun (shots 2-4, peak in 4),
// clear once at Misenum (shot 5, across the bay).
export const ashDarkAt = (t: number) =>
  lin([[0, 0], [5.567, 0], [9.0, 0.35], [13.842, 0.7], [20.709, 0.9], [24.0, 0.9], [26.865, 0], [67.5, 0]], t);
// buriedAt: the smooth ash mounds that hide the town (shots 7-8 only).
export const buriedAt = (t: number) =>
  lin([[0, 0], [38.885, 0], [40.5, 1], [51.866, 1], [53.0, 0], [67.5, 0]], t);
// digAt: the excavation pit is open (shots 8-9 — MUST stay open through S9:
// Fiorelli pours plaster INTO the pit + lifts the cast OUT of it. v3 ronde-1
// BUG: pit closed at 53.0 (early S9) so S9 rendered an empty plaza — GAGAL.
export const digAt = (t: number) =>
  lin([[0, 0], [44.992, 0], [46.5, 1], [59.742, 1], [61.0, 0], [67.5, 0]], t);
// ashFallAt: pumice + ash raining from the sky (shots 2-4, heaviest in shot 3).
export const ashFallAt = (t: number) =>
  lin([[0, 0], [5.567, 0], [7.5, 0.5], [13.842, 1], [20.709, 1], [26.865, 0.6], [31.972, 0], [67.5, 0]], t);

// ---------------- shots (frames = line starts Tigor x 30) ----------------
// SHOT_STARTS_S Tigor: 0 / 5.567 / 13.842 / 20.709 / 26.865 / 31.972 / 38.885 /
// 44.992 / 51.866 / 59.742 / 67.5 — frame starts 0 / 167 / 415 / 621 / 806 / 959 /
// 1167 / 1350 / 1556 / 1792 / 2025 (shot_starts_pompeii_tigor.json, parent 13:21).
export type Light = "day" | "golden" | "storm" | "dusk" | "indoor";
export type ShotDef = { id: number; a: number; b: number; light: Light };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 76, light: "day" },        // S1 hook: kota ramai + gunung KONTRAS (f0-76)
  { id: 2, a: 76, b: 167, light: "day" },      // S2 hook: Titus sodorkan roti (f76-167)
  { id: 3, a: 167, b: 273, light: "storm" },   // S3: 79 M — Titus menunjuk, kolom asap (f167-273)
  { id: 4, a: 273, b: 415, light: "storm" },   // S4: langit menghitam, wide gunung (f273-415)
  { id: 5, a: 415, b: 514, light: "storm" },   // S5: hujan batu apung, Titus berlindung (f415-514)
  { id: 6, a: 514, b: 621, light: "storm" },   // S6: atap runtuh + "3 METER" (f514-621)
  { id: 7, a: 621, b: 710, light: "storm" },   // S7: awan panas mendekat, Titus torn (f621-710)
  { id: 8, a: 710, b: 806, light: "storm" },   // S8: Titus BERLARI + rescue, jalur x=-1,5 bebas kanopi (f710-806)
  { id: 9, a: 806, b: 894, light: "day" },     // S9: Pliny 17 th menunjuk dari teluk (f806-894)
  { id: 10, a: 894, b: 959, light: "day" },    // S10: Pliny melambai — kepala 20-45% H, subtitle bersih (f894-959)
  { id: 11, a: 959, b: 1069, light: "indoor" },// S11: INSERT quill menulis 2 surat (f959-1069)
  { id: 12, a: 1069, b: 1167, light: "storm" },// S12: kapal Plinius Tua + Pliny muram (f1069-1167)
  { id: 13, a: 1167, b: 1270, light: "dusk" }, // S13: arkeolog telusuri strata + "1.000+" (f1167-1270)
  { id: 14, a: 1270, b: 1350, light: "dusk" }, // S14: kota sunyi, arkeolog menyikat abu (f1270-1350)
  { id: 15, a: 1350, b: 1427, light: "day" },  // S15: TIMELAPSE bukit abu — SATU-SATUNYA tanpa karakter (f1350-1427)
  { id: 16, a: 1427, b: 1556, light: "day" },  // S16: galian 1748 + garis waktu 79/1748/1863 (f1427-1556)
  { id: 17, a: 1556, b: 1693, light: "day" },  // S17: Fiorelli MENUANG plester, aliran r 0,20 (f1556-1693)
  { id: 18, a: 1693, b: 1792, light: "day" },  // S18: cetakan DIANGKAT, wajah muncul (f1693-1792)
  { id: 19, a: 1792, b: 1892, light: "golden" },// S19: twist — abu yang mengawetkan (f1792-1892)
  { id: 20, a: 1892, b: TOTAL, light: "golden" },// S20: outro senyap, pull-back + crane-up (f1892-2025)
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
/** R4: punchAt — frame dimulainya punch (zoom burst 0.6%/f, 35f). Bila tidak
 *  diisi, punch dimulai di f0 (perilaku lama). Punch menaikkan zoom secara
 *  permanen ~11% setelah jendela (punch-in) — itu memang tujuannya. */
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35, punchAt?: number) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) {
    const y = Math.max(0, f - (punchAt ?? f0));
    for (let i = 0; i < Math.min(y, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  }
  return Math.exp(-s);
};
/** P5v3 (audit §6.10, aturan C "getaran kamera"): getar kamera — jitter roll
 *  kecil yang deterministik (sin), aktif hanya di jendela [f0, f1] (saat atap
 *  jatuh / surge tiba). Di luar jendela = 0. Dipakai lewat `roll:` di dolly(). */
const shakeK = (f: number, f0: number, f1: number, amp: number, freq: number) =>
  f >= f0 && f <= f1 ? amp * Math.sin((f - f0) * freq) : 0;
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });

// P5v4 S1 (f0-76, hook): R2 RESTAGE — K1 wide kota dari SELATAN menghadap
// UTARA (gunung + kota + gapura "POMPEII" SATU frame) -> K2 CUT f38 ke
// close-up Titus R1 (LOLOS-LEMAH, 55-60% H) -> K3 f62 glide ke R1 S1c.
// NDC-terverifikasi (/tmp/ndc.py): wide (0,5,45) look (-4,9,10) fov 46 —
// puncak Vesuvius 54%W/20%H, gapura 24-95%W (pelat 58%W/63%H), Titus
// 26%W/74-83%H (DI BAWAH zona subtitle 65-72%), warga (0,20)/( -4,24) IN.
// R1 membuktikan close-up + gunung sekaligus mustahil dari kamera dekat
// (geometri 9:16) — wide lalu CUT adalah jawabannya. Orbit +8° R1 dibuang.
const S1a = (f: number) => dolly([0, 5.0, 45], [-4, 9.0, 10], pushK(f, 0, 0.0025), { fov: 46 });
const S1b = (f: number) => dolly([0, 2.0, 15.5], [-7, 1.2, 14], pushK(f, 0, 0.0025), { fov: 46 });
const S1c = (f: number) => dolly([-1, 2.5, 30], [-5, 1.4, 14], pushK(f, 62, 0.0025, 0.006, 35, 62), { fov: 40 }); // R3: creep 0.15%/f (skill: hold statis = freeze)
// P5v4 S2 (f76-167): CU Titus + pelanggan two-shot (v3 S1b) -> K2 f130 reframe
// dolly-in ke tangan + roti (insert roti), fov 36; gunung tetap di bg atas.
const S2a = (f: number) => dolly([-1, 2.2, 23.5], [-1, 1.4, 14.25], pushK(f, 76, 0.002), { fov: 40 }); // R3: mundur (Titus+pelanggan utuh)
const S2b = (f: number) => dolly([-1, 2.2, 21], [-1, 1.4, 14], pushK(f, 130, 0.002, 0.006, 35, 135), { fov: 46 }); // R3c: mundur z19->21 + fov46 (probe: Titus 16%W + pelanggan 81%W keduanya IN)
// P5v4 S3 (f167-273): low street, look naik mengikuti kolom asap -> K2 f220
// WHIP PAN 6f ke kolom asap -> K3 f250 push-in ke kawah + craterGlow, fov 46.
const S3a = (f: number) => dolly([-4, 2.2, 22], [-3, 6, -50], pushK(f, 167, 0.002), { fov: 54 }); // R3: creep 0.15%/f
const S3b = (f: number) => dolly([-2, 2.2, 15.5], [-3, 6 + 4 * smooth((f - 220) / 30), -50], pushK(f, 167, 0.0025), { fov: 50 });
const S3c = (f: number) => dolly([-4.6, 2.5, 20], [-2, 4, -50], pushK(f, 250, 0.002, 0.006, 35, 257), { fov: 50 }); // R3c-fix1: kamera barat 0.6m (R3c Titus terpotong tepi kiri f260)
// P5v4 S4 (f273-415): wide gunung dari jalan (v3 S2b) -> K2 f340 orbit -6° +
// dolly-in ke Titus foreground kanan (>=30% H) -> K3 f390 CU wajah Titus, fov 36.
const S4a = (f: number) => dolly([-2, 3, 24], [-6, 6, -40], pushK(f, 273, 0.002), { fov: 50 }); // R3: look turun (Titus 62%W + gunung + kuil)
const S4b = (f: number) => dolly(orbitPos([-2, 3, 24], [-10, 30, -120], -6 * smooth((f - 340) / 30)), [-2, 1.8, 10], pushK(f, 273, 0.0025), { fov: 44 });
const S4c = (f: number) => dolly([-1, 2.2, 14], [-2, 1.6, 10], pushK(f, 273, 0.001, 0.006, 35, 392), { fov: 36 }); // R3: pushK lembut (f414)
// P5v4 S5 (f415-514): CU Titus + atap (v3 S3a, shake saat balok ke-1 f490-508)
// -> K2 f470 reframe ke tangan + batu apung memantul (insert batu), fov 40.
const S5a = (f: number) => dolly([8, 4, 14], [2, 1.8, 8], pushK(f, 415, 0.002), { fov: 46 }); // R3c: geser timur +2 (ruler/pelat 3 METER menjauh dari kepala Titus)
const S5b = (f: number) => dolly([7, 3.5, 13], [2, 1, 8], pushK(f, 415, 0.001, 0.006, 35, 475), { fov: 40 }); // R3c: geser timur +2 (ikut S5a)
// P5v4 S6 (f514-621): wide jalan + kanopi dari barat (v3 S3b, kamera DI LUAR
// kanopi) -> K2 f570 dolly-in ke tumpukan abu + "3 METER", fov 44 ->
// K3 f600 shake + push-in ke balok ke-3 jatuh, fov 42.
const S6a = (f: number) => dolly([-4, 3.2, 15], [1.2, 1.4, 7], pushK(f, 514, 0.002, 0.006, 35, 542), { fov: 48 }); // R3c: kamera y 3.5->3.2 + look y 1.8->1.4 (atap tidak dominan)
const S6b = (f: number) => dolly([-4, 3.5, 15], [0.8, 1.2, 5.5], pushK(f, 514, 0.001), { fov: 44 }); // R3c: look y 1.5->1.2 (atap tidak dominan)
const S6c = (f: number) => dolly([-4, 3.5, 14.5], [2, 1.0, 10.5], pushK(f, 514, 0.001), { fov: 42 }); // R3b: look ikut lari Titus (f610 Titus 123%W OUT; look z 8->10.5 -> ~43%W)
// P5v4 S7 (f621-710): dilemma — Titus TORN close-up dari selatan (v3 S4a,
// shake kuat saat surge tiba f621-645) -> K2 f680 WHIP PAN 6f dari surge ke
// Titus + dolly-in, fov 40. Surge + Titus DALAM 1 FRAME (QA-P27).
const S7a = (f: number) => dolly([-4, 2.0, 20], [-7, 1.5, 12], pushK(f, 621, 0.0025, 0.006, 35, 646), { fov: 36, roll: shakeK(f, 621, 645, 0.03, 1.1) }); // getar kuat saat surge tiba (surge_hit f621)
const S7b = (f: number) => dolly([-2, 2.5, 26], [-5, 3, -20], pushK(f, 621, 0.001), { fov: 46 }); // R3: Titus 70%W + surge puff0 47%W (P27)
// P5v4 S8 (f710-806): TRACKING SIDE mengikuti Titus BERLARI (jalur x=-1,5,
// BEBAS kanopi (1,10); kamera x=-4,5, y=1,8 — BUKAN top-down ronde-4 yang
// GAGAL) -> K2 f770 reframe ke rescue, dolly-in ke tangan + wanita jatuh, fov 42.
const S8a = (f: number) => {
  const z = 8 + (f / FPS - 22.767) * 1.8;
  const look: V3 = [-1.5, 1.2, z];
  const pos0: V3 = [-4.5, 1.8, z + 2];
  // R4: punch di "membakar" f743 — kamera mendekat ke titik look (dolly-in di tengah tracking).
  const pk = pushK(f, 743, 0, 0.006, 35, 743);
  const pos: V3 = [look[0] + (pos0[0] - look[0]) * pk, look[1] + (pos0[1] - look[1]) * pk, look[2] + (pos0[2] - look[2]) * pk];
  return { pos, look, fov: 46, roll: shakeK(f, 710, 760, 0.015, 1.1) };
};
const S8b = (f: number) => dolly([2, 2.5, 15], [-1.5, 1.8, 10.5], pushK(f, 710, 0.0025), { fov: 42 }); // R3: creep 0.15%/f
// P5v4 S9 (f806-894): medium-wide teras Misenum — Pliny + teluk + kapal +
// gunung SATU frame (v3 S5a, kamera y=3,0 di atas rail) -> K2 f860 push-in
// ke Pliny (dolly +8%), fov 46.
const S9a = (f: number) => dolly([-3, 3.0, 104], [-4, 2.0, 88], pushK(f, 806, 0.0025, 0.006, 35, 830), { fov: 50 }); // R3: creep 0.15%/f
const S9b = (f: number) => dolly([-3, 2.8, 102], [-4, 2.0, 98], pushK(f, 806, 0.002), { fov: 46 }); // R3: look ke Pliny (tengah)
// P5v4 S10 (f894-959): CU wajah Pliny (v3 S5b) — R2: kamera DIDEKATKAN +
// DIRENDAHKAN + look DITURUNKAN (y -0,9/-1,3, sumbu -24°). NDC-terverifikasi:
// f900 kepala 34%W/42%H, dagu 50%H; f930 kepala 29%W/35%H, dagu 45%H —
// kepala MASUK band 20-45% H (R1: 50-60%, GAGAL band). Lencana "PLINIUS MUDA"
// dipindah ke (-3.5,1.0,96.5) (world.ts): 51%W/52%H f900 — tengah frame,
// tidak terpotong. Ujung glide f950 kepala 17%W + kaki OUT — ujung shot,
// diterima (gate di f900/f930). JRENG colorful 61,6-63,7 (bar 70): mangkuk
// buah + kain merah di teras (world.ts) + layar kapal tan/pennant merah.
const S10a = (f: number) => {
  // R4: napas kamera — CU "bernapas" (k 1,00 -> 0,97 -> 1,00 per 33f); di f900 k=0,991 (kepala 35%H -> 35,3%H, gate aman).
  const bk = 1 - 0.03 * (0.5 - 0.5 * Math.cos((f - 894) * 0.19));
  return dolly([-4, 2.4, 99.8], [-4, 2.4, 98], bk, { fov: 50 }); // R3d: CU sejati (opsi a) — Pliny naik ke platform (cast.ts py=1.0 f894-926), torso isi sampai tepi bawah frame, bukan teriris di pinggang + lantai kosong (L 12:22)
};
const S10b = (f: number) => dolly([-3, 3.0, 104], [-3, 1.2, 95], pushK(f, 930, 0.0025, 0.006, 35, 921), { fov: 50 }); // R3c: angka stickman (kepala ~10-11.5%H, lencana penuh, kapal lengkap)
// P5v4 S11 (f959-1069): wajah Pliny menulis (v3 S6a) -> K2 f1030 INSERT
// top-down/45° tangan+quill+kertas (v3 S6b, kamera utara y=3,8) ->
// K3 f1060 ECU ujung quill + garis tinta via insertCU (target tinta 50% H).
const S11a = (f: number) => dolly([2, 2, 103], [-2, 1.2, 98], pushK(f, 959, 0.002, 0.006, 35, 1016), { fov: 40 }); // R3d-fix2: look ke Pliny (-2,98) — R3d look (-4,98) bikin Pliny terpotong tepi kanan f980-1020
const S11b = (f: number) => dolly([-8, 2.4, 98], [-1.5, 2.0, 97.5], pushK(f, 959, 0.002), { fov: 40 }); // R3d: BARAT — profil Pliny menghadap utara (NDC: kepala 69%W/44%H, quill 33%W/48%H, kertas 28%W — semua dalam frame; selatan kehilangan kertas 106%W)
const S11c = insertCU((f: number) => dolly([-8, 2.4, 98], [-1.5, 2.0, 97.5], pushK(f, 959, 0.0025), { fov: 40 }), 0.5, 0.5); // R3d: ECU barat mengikuti S11b
// P5v4 S12 (f1069-1167): K1 wide kapal di laut (berlayar ke bahaya, kamera
// mengikuti kapal) -> K2 f1120 CU wajah Pliny kembali (v3 S6c, sad + shield).
const S12a = (f: number) => dolly([-2, 2.5, 104], [-4, 1.8, 98], pushK(f, 1069, 0.002, 0.006, 35, 1080), { fov: 46 }); // R3 YT8: Pliny masuk frame K1 (R2: f1100 tanpa karakter — Pliny OUT kiri)
const S12b = (f: number) => dolly([-2, 2.5, 101], [-4, 1.8, 98], pushK(f, 1069, 0.002), { fov: 46 }); // R3: Pliny tengah
// P5v4 S13 (f1167-1270): slow dolly di atas strata cutaway (v3 S7a, look
// mengikuti tangan) -> K2 f1220 CU tangan + pelat "1.000+" via insertCU
// (target pelat 40% H, tinggi pelat 0,6 m).
const S13a = (f: number) => dolly([-4, 2.5, -4], [0.8, 1.2, -11], pushK(f, 1167, 0.002, 0.006, 35, 1193), { fov: 40 }); // R3: mundur (arkeolog 50%W + 1.000+ penuh)
const S13b = (f: number) => dolly([2, 2.8, -1], [1.7, 1.2, -11.5], pushK(f, 1167, 0.0025), { fov: 46 }); // R3c: tahan pelat+arkeolog satu frame (arbitrase parent: LEMAH — f1200 keduanya IN)
// P5v4 S14 (f1270-1350): slow dolly kota sunyi terkubur abu (v3 S7b) ->
// K2 f1310 CU arkeolog menyikat abu dari cetakan, fov 38.
const S14a = (f: number) => dolly([4.2, 2.8, -5], [0.8, 1.0, -11], pushK(f, 1270, 0.0015), { fov: 34 }); // R3c: kembalikan framing R2 (kepala ~13%H; R3b mundur = regresi)
const S14b = (f: number) => dolly([4.5, 2.2, -6], [0.8, 0.9, -11], pushK(f, 1270, 0.0025, 0.006, 35, 1318), { fov: 30 }); // R3c: framing R2 + look y 0.9
// P5v4 S15 (f1350-1427): TIMELAPSE — kamera TETAP pada bukit abu (v3 S8a,
// (11,4,0,13)) + pushK (kamera bergerak, bukan diam) -> K2 f1390 orbit +5°
// + dolly-in ke garis waktu (marker bergerak 79->1748).
const S15a = (f: number) => dolly([10, 5, 18], [5.5, 1.0, 5.5], pushK(f, 1350, 0.002, 0.006, 35, 1375), { fov: 46 }); // R3: jauh (penggali 22%W + papan + timeline + foreground)
const S15b = (f: number) => dolly(orbitPos([11, 4.0, 13], [5.5, 0.8, 6.5], 5 * smooth((f - 1390) / 37)), [5.5, 0.8, 6.5], pushK(f, 1350, 0.0025), { fov: 44 }); // R3c: orbit center+look (6.5->5.5) — papan 21-44%W PENUH
// P5v4 S16 (f1427-1556): R2 — DIAGNOSIS R1 (NDC /tmp/ndc.py, 2026-12-05):
// "K3 GAGAL" R1 didasarkan frame SALAH — stills berhenti f1520 (K3 mulai
// f1520, glide 0 = kamera masih S16b penuh); K3 settled f1544+ TIDAK PERNAH
// dirender R1. "Dinding ~3,1 m" = fragmen dinding rumah (6.5,0.8,5.1) yang
// look point S16b-nya BERADA DI DALAM volumenya. "1863" hanya "63" = pelat
// local x 0,07 terbenam di papan belakang (rot y 0,4: tepi barat pelat
// 0,21 m DI DALAM papan). "1.70" = papan situs (5.5,5.0) sebagian tertutup
// fragmen yang sama. R2: fragmen PINDAH ke (9.5,0.8,5.3) (tepi utara pit,
// timur — OUT dari semua frame S16/S17); pelat timeline local x 0,07->0,40
// + lengan pemasang (world.ts); papan situs TETAP (5.5,5.0) — NDC: terbaca
// PENUH di K2 (2-57%W) begitu fragmen pindah. K2 BARU: kamera (12,3.8,14)
// look (6.5,0.7,5.0) fov 44 — bentang sudut 3 pelat ~12° butuh setengah-FOV
// 12,8° + look di tengah timeline; NDC f1500/f1520: TL79 70%W, TL1748 54%W,
// TL1863 32%W — ketiganya IN. K3 BARU dari BARAT (1,3,8) look (5.5,0.8,8)
// fov 36 — dinding jadi LATAR, bukan oklusi; NDC f1544: kepala penggali
// duduk 50%W/42%H, kaki 77%H — pusat frame. Foreground barat pit:
// keranjang + sekop + 2 gundukan (world.ts) — lantai abu R1 kosong 40%.
const S16a = (f: number) => dolly([7, 3, 9.5], [4.0, 1.0, 6.5], pushK(f, 1427, 0.002), { fov: 44 }); // R3c: penggali tengah + papan baru 43-86%W penuh
const S16b = (f: number) => dolly([11.0, 3.6, 13.5], [6.3, 0.8, 6.2], pushK(f, 1427, 0.0025), { fov: 50 }); // R3 BOT TELE: WIDE f1500 penggali 32%W + papan + TL semua IN (butuh pindah brush ke (6.2,7.3))
const S16c = (f: number) => dolly([-0.5, 2.0, 8], [6.2, 0.8, 7.3], pushK(f, 1427, 0.0025, 0.006, 35, 1529), { fov: 36 }); // R3 BOT TELE: penggali 50%W/37%H, sekop IN, look ikut brush (6.2,7.3)
// P5v4 S17 (f1556-1693): R2 — DIAGNOSIS R1 (NDC /tmp/ndc.py, 2026-12-05):
// BUKAN bug dolly()/pushK() — itu bekerja normal. Tanah kosong f1640/f1660
// = gabungan 3 hal: (a) run() memakai glide smootherstep — 60% pergeseran
// kamera terjadi dalam 10 frame terakhir glide (f1630->f1640: glide 0,36->
// 0,96); (b) look S17b (9,1.0,9.5) vs S17a (8,0.6,9) memutar sumbu ~12-14°
// ke timur, sementara frame 9:16 sempit (setengah-FOV horizontal hanya
// ~10,4° pada fov 36); (c) Fiorelli (8,11) + bejana + pourStream (8,1.5,10.3)
// + mulut pit SEMUA jatuh di luar frame. NDC f1640 R1: kepala Fiorelli
// +1,40 (120%W) OUT, stream top +1,22 (111%W) OUT, mulut pit y -1,15
// (108%H) OUT — hanya tanah tersisa. f1630 (tengah glide): kepala +0,69
// (85%W) masih IN — adegan keluar frame antara f1630-f1640. "Hanya 2 m
// dari S17a" adalah intuisi salah: geser look 1 m pada jarak ~7 m ≈ 8°+
// ditambah gerak kamera ≈ 12-14° total, melebihi setengah-FOV.
// R2: S17b/S17c = delta KECIL dari sumbu S17a (bukan lompat posisi+look) —
// S17b dolly (5.9,3.2,2.8) look (8,0.9,9.8) fov 36; S17c dolly (5.6,3.4,2.4)
// look (8,1.4,10.5) fov 40. NDC R2: f1640 semua IN (kepala Fiorelli 64%W/
// 19%H, stream top 56%W/33%H, pit centre 21%W/91%H); f1680 (K3) kepala
// 55%W/35%H, stream 48%W/48%H. Fiorelli PINDAH (8,11)->(8.9,11) (cast.ts,
// seluruh S17+S18 — hindari lompat posisi di f1674): jug tangan kiri jatuh
// ~0,9 m barat badan = tepat di atas stream top (8,1.5,10.3); liftK tuang
// 0,3+0,5·tiltK -> 0,3+0,3·tiltK (jug di tinggi dada ~1,5 m = ujung atas
// stream; liftK 0,8 lama menaruh jug di telinga). Pelat "1863" + peti pindah
// (9.3,4.6) -> (7.6,9.0) di samping bejana (world.ts). Tiang hitam f1620
// (~68%W, 5-28%H) TERIDENTIFIKASI: lantern kota (10,18) tepat di sumbu
// pandang S17 — DIPINDAH ke (14,14) (world.ts).
const S17a = (f: number) => dolly([6.5, 4.5, 3], [8, 0.2, 9], pushK(f, 1556, 0.0015), { fov: 44 }); // R3c: tinggi/curam — lihat KE DALAM pit (R3b: lantai pit di luar fov)
const S17b = (f: number) => dolly([2.5, 3.8, 3.5], [8, 0.3, 9.8], pushK(f, 1556, 0.0005, 0.003, 35, 1631), { fov: 40 }); // R3e-v2: mundur + lihat ke bawah (probe v1: stream 12%W tapi pool hanya selip tepi bawah, cast OUT, tuang tanpa ujung — pilar tetap). Target: pool+cast masuk sepertiga bawah, stream berakhir terlihat di pool
// P5v4 S18 (f1693-1792): CU cetakan terangkat (v3 S9b, look MENGIKUTI cetakan
// naik y 0,8->1,3) -> K2 f1740 medium Fiorelli menatap takjub + cetakan, fov 40.
const S18a = (f: number) => dolly([4.5, 4.0, -0.5], [8, 0.8, 8.5], pushK(f, 1693, 0.002, 0.006, 35, 1700), { fov: 44 }); // R3 YT8/lane7: mundur 1.5m (cetakan + Fiorelli + rongga satu frame)
const S18b = (f: number) => dolly([5, 3.0, 1.5], [8, 1.2, 9], pushK(f, 1693, 0.0025), { fov: 40 }); // R3: creep 0.15%/f
// P5v4 S19 (f1792-1892): wide reruntuhan hari ini (v3 S10a, Vesuvius masuk
// frame) -> K2 f1850 CU detail terawetkan via insertCU (fresko/roti/mosaik
// di tangan pengunjung, fov 36).
const S19a = (f: number) => dolly([0.5, 3.0, 17.5], [0.5, 1.4, 10], pushK(f, 1792, 0.002, 0.006, 35, 1824), { fov: 46 }); // R3c: look +0.5 x (anak 77%W, bukan 91%W di tepi) + panel kanopi jatuh DATAR
const S19b = (f: number) => dolly([2, 2.2, 17], [0.8, 1.4, 10], pushK(f, 1792, 0.0025), { fov: 36 }); // R3: creep 0.15%/f
// P5v4 S20 (f1892-2025): medium pengunjung + anak berjalan (v3 S10b) ->
// K2 f1960 pull-back perlahan (dolly-out, fov 40->46) -> K3 f2000 crane-up
// ringan + orbit +4°.
const S20a = (f: number) => dolly([0.5, 2.2, 15.5], [0, 1.5, 10], pushK(f, 1892, 0.0025), { fov: 40 });
const S20b = (f: number) => dolly([1, 2.6, 19], [0.5, 1.8, 11], pushK(f, 1892, 0.002), { fov: 50 }); // R3: mundur+timur (anak 78%W + visitor 30%W)
const S20c = (f: number) => dolly(orbitPos([1, 3.2, 20], [0.5, 1.8, 11], 2 * smooth((f - 2000) / 25)), [0.5, 1.8, 11], pushK(f, 2000, 0.0025, 0.006, 35, 2000), { fov: 46 }); // R3: creep 0.15%/f

const CAMS: Record<number, Key[]> = {
  // interval key <=2,5 dtk (<=75f); whipPan = glide 6f (S3 K2, S7 K2);
  // cut:true hanya untuk reframe besar; sisanya glide (dur eksplisit).
  1: [
    { f: 0, s: S1a },
    { f: 38, cut: true, s: S1b }, // CUT wide -> close-up Titus (R1 LOLOS-LEMAH)
    { f: 62, dur: 14, s: S1c },   // push-in kerumunan
  ],
  2: [
    { f: 76, s: S2a },
    { f: 130, dur: 24, s: S2b },  // reframe insert roti
  ],
  3: [
    { f: 167, s: S3a },
    whipPan(220, S3b),            // whip pan 6f ke kolom asap
    { f: 250, dur: 6, s: S3c },  // R3c: push-in kawah (R3b dur 23 = kamera z≈9 di DEPAN Titus f260, Titus OUT)
  ],
  4: [
    { f: 273, s: S4a },
    { f: 340, dur: 30, s: S4b },  // orbit -6° + dolly-in ke Titus
    { f: 390, dur: 25, s: S4c },  // CU wajah Titus
  ],
  5: [
    { f: 415, s: S5a },
    { f: 470, dur: 24, s: S5b },  // insert batu apung memantul
  ],
  6: [
    { f: 514, s: S6a },
    { f: 570, dur: 24, s: S6b },  // dolly-in tumpukan abu + "3 METER"
    { f: 600, dur: 21, s: S6c },  // push-in balok ke-3 jatuh
  ],
  7: [
    { f: 621, s: S7a },
    whipPan(680, S7b),            // whip pan 6f surge -> Titus
  ],
  8: [
    { f: 710, s: S8a },           // tracking SIDE lari (x=-1,5)
    { f: 770, cut: true, s: S8b },// reframe rescue
  ],
  9: [
    { f: 806, s: S9a },
    { f: 860, dur: 24, s: S9b },  // push-in ke Pliny
  ],
  10: [
    { f: 894, s: S10a },
    { f: 927, cut: true, s: S10b }, // R3: PECAH — CUT f927 CU -> wide (durasi total tetap f894-959)
  ],
  11: [
    { f: 959, s: S11a },
    { f: 1030, cut: true, s: S11b }, // INSERT tangan+quill
    { f: 1060, dur: 9, s: S11c },     // ECU ujung quill (insertCU)
  ],
  12: [
    { f: 1069, s: S12a },         // wide kapal berlayar
    whipPan(1120, S12b),          // R4: whip (bukan cut) ke CU Pliny muram
  ],
  13: [
    { f: 1167, s: S13a },
    { f: 1220, dur: 24, s: S13b },// CU pelat "1.000+" (insertCU)
  ],
  14: [
    { f: 1270, s: S14a },
    { f: 1310, dur: 24, s: S14b },// CU arkeolog menyikat abu
  ],
  15: [
    { f: 1350, s: S15a },
    { f: 1390, dur: 24, s: S15b },// orbit +5° + dolly-in garis waktu
  ],
  16: [
    { f: 1427, s: S16a },
    { f: 1480, dur: 24, s: S16b },// dolly-in garis waktu + papan situs
    whipPan(1520, S16c),          // R4: whip (bukan glide 24f) ke CU pick
  ],
  17: [
    { f: 1556, s: S17a },
    { f: 1620, dur: 24, s: S17b },// R3c: CU-pour s.d. akhir S17 (S17c DIHAPUS)
  ],
  18: [
    { f: 1693, s: S18a },
    { f: 1740, dur: 24, s: S18b },// medium Fiorelli + cetakan
  ],
  19: [
    { f: 1792, s: S19a },
    { f: 1850, dur: 24, s: S19b },// CU detail terawetkan (insertCU)
  ],
  20: [
    { f: 1892, s: S20a },
    { f: 1960, dur: 24, s: S20b },// pull-back (fov 40->46)
    { f: 2000, dur: 25, s: S20c },// crane-up + orbit +4°
  ],
};
export const camAt = (id: number, f: number): Cam => run(CAMS[id], f);

// ---------------- lens: depth of field ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  // DOF OFF TOTAL — cInf 0 di SEMUA entri (perintah L 2026-12-03 18:27: "Gak usah
  // pake blur aja al kayak di 8 video kan gak ada blur"). Frame key = cut frame
  // v4 (20 shot). focus dipertahankan (dipakai focusAt bila diperlukan) tapi
  // cInf 0 = tajam semua. Diverifikasi ulang R1: 0 entri cInf != 0.
  { f: 0, cInf: 0, focus: () => [-5.5, 2.55, 13.5] },
  { f: 38, cInf: 0 },
  { f: 62, cInf: 0 },
  { f: 76, cInf: 0, focus: () => [0, 4, 0] },
  { f: 130, cInf: 0 },
  { f: 167, cInf: 0, focus: () => [-18, 60, -160] },
  { f: 220, cInf: 0 },
  { f: 250, cInf: 0 },
  { f: 273, cInf: 0 },
  { f: 340, cInf: 0 },
  { f: 390, cInf: 0 },
  { f: 415, cInf: 0, focus: () => [0, 8, -6] },
  { f: 470, cInf: 0 },
  { f: 514, cInf: 0, focus: () => [0, 2, 4] },
  { f: 570, cInf: 0 },
  { f: 600, cInf: 0 },
  { f: 621, cInf: 0, focus: () => [0, 2.55, 14] },
  { f: 680, cInf: 0 },
  { f: 710, cInf: 0, focus: () => [0, 2, 4] },
  { f: 770, cInf: 0, focus: () => [0, 4, -20] },
  { f: 806, cInf: 0, focus: () => [-30, 60, -260] },
  { f: 860, cInf: 0 },
  { f: 894, cInf: 0 },
  { f: 930, cInf: 0 },
  { f: 959, cInf: 0, focus: () => [-2, 2, 97] },
  { f: 1030, cInf: 0, focus: () => [-1.5, 2, 97] },
  { f: 1060, cInf: 0, focus: () => [-1.5, 2, 97] },
  { f: 1069, cInf: 0, focus: () => [1, 1, 70] },
  { f: 1120, cInf: 0, focus: () => [-2, 2, 97] },
  { f: 1167, cInf: 0, focus: () => [0, 2.5, -14] },
  { f: 1220, cInf: 0, focus: () => [0, 2.5, -14] },
  { f: 1270, cInf: 0, focus: () => [0, 2.5, -14] },
  { f: 1310, cInf: 0 },
  { f: 1350, cInf: 0 },
  { f: 1390, cInf: 0 },
  { f: 1427, cInf: 0, focus: () => [8, 0.5, 8] },
  { f: 1480, cInf: 0, focus: () => [6.5, 0.6, 5] },
  { f: 1520, cInf: 0 },
  { f: 1556, cInf: 0, focus: () => [2, 0.9, 12] },
  { f: 1620, cInf: 0, focus: () => [8, 1, 9] },
  { f: 1660, cInf: 0 },
  { f: 1693, cInf: 0, focus: () => [2, 1, 12] },
  { f: 1740, cInf: 0 },
  { f: 1792, cInf: 0, focus: () => [0, 6, -10] },
  { f: 1850, cInf: 0 },
  { f: 1892, cInf: 0, focus: () => [-10, 10, -60] },
  { f: 1960, cInf: 0 },
  { f: 2000, cInf: 0 },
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
