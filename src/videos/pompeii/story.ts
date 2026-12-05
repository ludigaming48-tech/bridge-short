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
/** R5motion1 (Aturan 26 GAGAL 12,6/32%): drift lateral tracking — pos+look
 *  bergeser BERSAMA sebesar amt (m) selama dur frame dari f0 (smootherstep);
 *  subjek yang berada di titik look TETAP di tengah frame, latar (dinding/
 *  lantai) menyapu = gerak besar tanpa mengubah staging. Reset per angle
 *  (offset 0 di awal tiap angle) supaya transisi whip/glide mendapat ayunan
 *  ekstra dari selisih offset. Dipakai di angle statis (S13/S14/S17b). */
const driftX = (f: number, f0: number, dur: number, amt: number) => amt * smooth((f - f0) / dur);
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
const S1a = (f: number) => dolly([0, 5.0, 45], [-4, 10.0, 10], pushK(f, 0, 0.0035), { fov: 46 }); // R5: look y 9->10 (kepala naik, menjauhi band subtitle 65-72%) | R5motion1: pushK 0.0025->0.0035 (S1 12,5/21% — wide push-in lebih cepat)
const S1b = (f: number) => dolly([0, 2.0, 15.5], [-7, 1.2, 14], pushK(f, 0, 0.0035), { fov: 46 }); // R5motion1: pushK 0.0025->0.0035 (CU Titus push-in lebih cepat)
const S1c = (f: number) => dolly([-1, 2.5, 30], [-5, 1.4, 14], pushK(f, 62, 0.0025, 0.006, 35, 62), { fov: 40, roll: 0.07 * (1 - smooth((f - 62) / 12)) }); // R3: creep 0.15%/f (skill: hold statis = freeze) | R5: roll whip f62
// P5v4 S2 (f76-167): CU Titus + pelanggan two-shot (v3 S1b) -> K2 f130 reframe
// dolly-in ke tangan + roti (insert roti), fov 36; gunung tetap di bg atas.
const S2a = (f: number) => dolly([-1.8, 2.2, 23.5], [-1.8, 1.4, 14.25], pushK(f, 76, 0.002), { fov: 40 }); // R3: mundur (Titus+pelanggan utuh) | R5fix3: look/pos x -1->-1.8 (pusat pair -2,0/-1,6 = -1,8; dulu pair 2 m di tepi frame f120)
const S2a2 = (f: number) => dolly([-1.8, 2.0, 20], [-1.8, 1.2, 14], pushK(f, 110, 0.0025), { fov: 38, roll: 0.07 * (1 - smooth((f - 110) / 12)) }); // R5 BARU: dolly-in ke tangan + roti (Titus ~66%H) | R5fix3: re-center -1.8
const S2b = (f: number) => dolly([-1.8, 2.2, 21], [-1.8, 1.4, 14], pushK(f, 130, 0.002, 0.006, 35, 135), { fov: 46, roll: 0.07 * (1 - smooth((f - 130) / 12)) }); // R3c: mundur z19->21 + fov46 (probe: Titus 16%W + pelanggan 81%W keduanya IN) | R5: whip f130 + roll | R5fix1: look x -1 -> -1.7 (f135 wajah baker terpotong tepi kiri ~55%) | R5fix3: look/pos x -> -1.8 (pusat pair baru)
// P5v4 S3 (f167-273): low street, look naik mengikuti kolom asap -> K2 f220
// WHIP PAN 6f ke kolom asap -> K3 f250 push-in ke kawah + craterGlow, fov 46.
const S3a = (f: number) => dolly([-4, 2.2, 22], [-3, 6, -50], pushK(f, 167, 0.001), { fov: 54 }) // R5fix2 (butir 7): pushK 0.002->0.001 — dolly 7,6 m->3,8 m (f220 kamera z~18,2, Titus 3,5° off-axis = di frame); // R3: creep 0.15%/f
const S3b = (f: number) => dolly([-2, 2.2, 15.5], [-3, 3.5 + 2.5 * smooth((f - 220) / 30), -50], pushK(f, 167, 0.0025), { fov: 50, roll: 0.07 * (1 - smooth((f - 220) / 12)) }); // R5: roll whip f220 | R5fix1: look y 6+4s -> 3.5+2.5s (f220 kosong — look y=6 menaruh Titus di bawah frame)
const S3c = (f: number) => dolly([-4.6, 2.5, 20], [-2, 4, -50], pushK(f, 250, 0.002, 0.006, 35, 257), { fov: 50, roll: 0.07 * (1 - smooth((f - 250) / 12)) }); // R3c-fix1: kamera barat 0.6m (R3c Titus terpotong tepi kiri f260) | R5: whip f250 + roll
// P5v4 S4 (f273-415): wide gunung dari jalan (v3 S2b) -> K2 f340 orbit -6° +
// dolly-in ke Titus foreground kanan (>=30% H) -> K3 f390 CU wajah Titus, fov 36.
const S4a = (f: number) => dolly([-2, 2.6, 19], [-4, 2.6, -40], pushK(f, 273, 0.002), { fov: 48 }); // R5: lebih dekat + look turun (kepala ~59%H, dari ~68%H)
const S4b = (f: number) => dolly(orbitPos([-4, 2.6, 18], [-2, 1.8, 10], -6 * smooth((f - 340) / 30)), [-2, 1.5, 10], pushK(f, 273, 0.0035, 0.006, 20, 350), { fov: 40, roll: 0.07 * (1 - smooth((f - 340) / 12)) }); // R5: orbit mengelilingi SUBJEK (bukan gunung) + punch n20 punchAt 350 — Titus ~41%H (dari ~20%H f390)
const S4c = (f: number) => dolly([-1, 2.2, 17.5], [-2, 1.3, 10], pushK(f, 273, 0.001, 0.006, 35, 392), { fov: 40 }); // R3: pushK lembut (f414) | R5fix1: tarik mundur z14->17.5 + look y 1.6->1.3 + fov 36->40 (f392 CU kepala raksasa, 0/3 syarat: Titus >=35%H + kaki menapak + gestur + Vesuvius)
// P5v4 S5 (f415-514): CU Titus + atap (v3 S3a, shake saat balok ke-1 f490-508)
// -> K2 f470 reframe ke tangan + batu apung memantul (insert batu), fov 40.
const S5a = (f: number) => dolly([8, 3.4, 15.5], [2, 1.2, 8], pushK(f, 415, 0.003, 0.006, 35, 415), { fov: 48 }); // R5: turun+maju (f420 kaki utuh, kepala ~35%H) + punch n35 punchAt 415 | R5motion1: pushK 0.002->0.003 (S5 11,7/22%)
const S5a2 = (f: number) => dolly([7, 3.2, 14.5], [2, 0.8, 8], pushK(f, 445, 0.0025), { fov: 44, roll: 0.07 * (1 - smooth((f - 445) / 12)) }); // R5 BARU: dolly-in ke tangan + batu jatuh (Titus ~37%H)
const S5b = (f: number) => dolly([7, 3.5, 13], [2, 1, 8], pushK(f, 415, 0.0025, 0.006, 35, 475), { fov: 44, roll: 0.07 * (1 - smooth((f - 470) / 12)) }); // R3c: geser timur +2 (ikut S5a) | R5: whip f470 + roll | R5fix1: fov 40->44 (tokoh hilang di tepi f475/f490) | R5motion1: pushK 0.001->0.0025 (S5 11,7/22%)
// P5v4 S6 (f514-621): wide jalan + kanopi dari barat (v3 S3b, kamera DI LUAR
// kanopi) -> K2 f570 dolly-in ke tumpukan abu + "3 METER", fov 44 ->
// K3 f600 shake + push-in ke balok ke-3 jatuh, fov 42.
const S6a = (f: number) => dolly([-4, 2.6, 14], [1.2, 0.9, 7], pushK(f, 514, 0.002), { fov: 50 }); // R5: turun+maju, look ke pusat tubuh jongkok, punch DIHAPUS (pindah ke S6b) — f540 kaki utuh, kepala ~36%H
const S6b = (f: number) => dolly([-4, 3.5, 15], [0.5, 1.2, 8.0], pushK(f, 514, 0.0015, 0.006, 35, 575), { fov: 50, roll: 0.07 * (1 - smooth((f - 570) / 12)) }); // R3c: look y 1.5->1.2 (atap tidak dominan) | R5: punch pindah dari S6a (objek: tumpukan abu + "3 METER") + whip f570 + roll | R5fix2 (butir 4): look (0,8,1,2,5,5)->(0,5,1,2,7) + fov 44->48 — look lama 1,5 m di selatan Titus lari: keluar tepi kanan f580/f600 | R5fix2e (probe4 f600): look z 7->8,0 + fov 48->50 — Titus lari ke selatan (z 7->10,1) keluar tepi kanan f600 (~15° off-axis vs half-fov ~14°); look ke tengah lintasan (z 8) + fov lebih lebar membawanya ke ~10° off-axis, pelat "3 METER" (0,8,5,5) tetap di frame (dicek f580/f600) | R5motion1: pushK 0.001->0.0015 (S6 14,9/34% — naik pelan, pelat di tepi)
const S6c = (f: number) => dolly([-4, 3.5, 14.5], [1.0, 1.0, 9.0], pushK(f, 514, 0.002, 0.006, 20, 605), { fov: 52, roll: 0.07 * (1 - smooth((f - 600) / 12)) }); // R3b: look ikut lari Titus (f610 Titus 123%W OUT; look z 8->10.5 -> ~43%W) | R5: punch n20 punchAt 605 + whip f600 + roll | R5fix1: fov 42->48 + look z 10.5->9.8 (f580/f600 tokoh keluar frame saat flinch/lari) | R5fix2 (butir 4): look (2,1,0,9,8)->(1,0,1,0,9,0) + fov 48->52 — look lama 1,5 m timur + 2,8 m utara Titus: keluar tepi kanan f600 | R5motion1: pushK 0.001->0.002 (S6 14,9/34%)
// P5v4 S7 (f621-710): dilemma — Titus TORN close-up dari selatan (v3 S4a,
// shake kuat saat surge tiba f621-645) -> K2 f680 WHIP PAN 6f dari surge ke
// Titus + dolly-in, fov 40. Surge + Titus DALAM 1 FRAME (QA-P27).
const S7a = (f: number) => dolly([-5, 2.2, 21], [-6.5, 1.6, 12.5], pushK(f, 621, 0.0025, 0.006, 20, 646), { fov: 48, roll: shakeK(f, 621, 645, 0.03, 1.1) }); // getar kuat saat surge tiba (surge_hit f621) | R5fix1: pos (-4,2,20)->(-5,2.2,21) + look (-7,1.5,12)->(-6.5,1.6,12.5) + fov 36->42 + punch n35->20 (f646 kepala terpotong tepi kiri ~40%) | R5fix2 (butir 4): fov 42->48 — kepala Titus di tepi kiri x~0% f646 (reactTo surge + shake); margin +6° tiap sisi
const S7a2 = (f: number) => dolly([-3, 2.8, 24], [-4, 0.6, -8], pushK(f, 655, 0.0025), { fov: 44, roll: 0.07 * (1 - smooth((f - 655) / 12)) }); // R5 BARU: pull-back ke surge wide (Titus lari + dinding surge masuk frame) | R5fix1: look y 2.5->2.2 (f665 caption "awan panas" menyentuh dagu tokoh merah) | R5fix2 (butir 5, P29): look y 2.2->1.9 — dagu merah 68%H di band caption 65-72%H (caption menyentuh dagu f665) | R5fix2b (probe B f665): look 1.9 TAK CUKUP — dagu MASIH 68%H; kini look y 1.9->1.2 (dagu ke ~61%H, di atas band 62%H) | R5fix2c (probe2 f665): look 1.2 MASIH KURANG — dagu ~64-65%H (masih di band 62%H, margin 2%H); kini look y 1.2->0.6 (turun 0.6m @12m = ~6.5%H ke atas, dagu ke ~58%H)
const S7b = (f: number) => dolly([-2, 2.5, 26], [-5, 2.6, -20], pushK(f, 621, 0.001, 0.006, 25, 690), { fov: 46, roll: 0.07 * (1 - smooth((f - 680) / 18)) }); // R3: Titus 70%W + surge puff0 47%W (P27) | R5: look y 3->2.6 + punch n25 punchAt 690 + roll whip f680 | R5motion1: whip f680 6f->12f + roll decay 12f->18f (tuas lama — ayunan look 12 m z + 2 m y, ~4 sampel big-change)
// P5v4 S8 (f710-806): TRACKING SIDE mengikuti Titus BERLARI (jalur x=-1,5,
// BEBAS kanopi (1,10); kamera x=-4,5, y=1,8 — BUKAN top-down ronde-4 yang
// GAGAL) -> K2 f770 reframe ke rescue, dolly-in ke tangan + wanita jatuh, fov 42.
const S8a = (f: number) => {
  const z = 8 + (f / FPS - 22.767) * 1.8;
  const look: V3 = [-1.5, 0.8, z]; // R5fix2 (butir 5, P29): look y 1.0->0.8 — dagu r4s8 ~65%H di batas band caption f743
  const pos0: V3 = [-4.8, 2.4, z + 2.5]; // R5fix1: (-6.5,1.8,z+2) -> (-4.8,2.4,z+2.5) — kamera f710 DI DALAM box oven (oven x -8.3..-5.7, z 10.05..11.95) = frame terbelah dua
  // R4: punch di "membakar" f743 — kamera mendekat ke titik look (dolly-in di tengah tracking).
  const pk = pushK(f, 743, 0, 0.006, 35, 743);
  const pos: V3 = [look[0] + (pos0[0] - look[0]) * pk, look[1] + (pos0[1] - look[1]) * pk, look[2] + (pos0[2] - look[2]) * pk];
  return { pos, look, fov: 48, roll: shakeK(f, 710, 760, 0.015, 1.1) }; // R5: mundur 2 m (pos0 x -4.5->-6.5) + look y 1.2->1.0 + fov 46->48 — f720 Titus ~55%H (dari 95%H), kaki utuh
};
const S8b = (f: number) => dolly([2, 2.8, 15], [-1.5, 1.5, 10.5], pushK(f, 710, 0.0025, 0.006, 25, 780), { fov: 42 }); // R3: creep 0.15%/f | R5: pos y 2.5->2.8, look y 1.8->1.5, punch n25 punchAt 780
// P5v4 S9 (f806-894): medium-wide teras Misenum — Pliny + teluk + kapal +
// gunung SATU frame (v3 S5a, kamera y=3,0 di atas rail) -> K2 f860 push-in
// ke Pliny (dolly +8%), fov 46.
const S9a = (f: number) => dolly([-3, 3.0, 104], [-4, 2.0, 88], pushK(f, 806, 0.0025, 0.006, 20, 840), { fov: 50 }); // R3: creep 0.15%/f | R5: punch n 35->20, punchAt 830->840 (kepala tetap <62%H setelah py naik)
const S9b = (f: number) => dolly([-3, 2.8, 102], [-4, 1.8, 98], pushK(f, 806, 0.003, 0.006, 20, 865), { fov: 46, roll: 0.07 * (1 - smooth((f - 860) / 12)) }); // R3: look ke Pliny (tengah) | R5: look y 2.0->1.8 + punch n20 punchAt 865 + whip f860 + roll | R5motion1: pushK 0.002->0.003 (S9 11,8/25% — kepala f840 ~47%H, tetap <62%H)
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
  // R5motion1: amplitudo napas 0.03->0.05 (S10 8,6/5% — zoom berosilasi ±5%/33f, kepala f900/f930 berubah <1%H).
  const bk = 1 - 0.05 * (0.5 - 0.5 * Math.cos((f - 894) * 0.19));
  return dolly([-4, 2.4, 99.8], [-4, 2.4, 98], bk, { fov: 50 }); // R3d: CU sejati (opsi a) — Pliny naik ke platform (cast.ts py=1.0 f894-926), torso isi sampai tepi bawah frame, bukan teriris di pinggang + lantai kosong (L 12:22)
};
const S10b = (f: number) => dolly([-3, 3.0, 104], [-3.5, 1.2, 95], pushK(f, 930, 0.0035, 0.006, 35, 921), { fov: 54 }) // R5fix2 (butir 4/19): look x -3->-3,5 + fov 50->54 — Pliny (-4,98) 1 m barat look: drift S10b mendorongnya ke tepi; // R3c: angka stickman (kepala ~10-11.5%H, lencana penuh, kapal lengkap) | R5motion1: pushK 0.0025->0.0035 (S10 8,6/5%)
// P5v4 S11 (f959-1069): wajah Pliny menulis (v3 S6a) -> K2 f1030 INSERT
// top-down/45° tangan+quill+kertas (v3 S6b, kamera utara y=3,8) ->
// K3 f1060 ECU ujung quill + garis tinta via insertCU (target tinta 50% H).
const S11a = (f: number) => dolly([2, 2, 103], [-2, 1.7, 98], pushK(f, 959, 0.002, 0.006, 25, 1016), { fov: 40 }); // R3d-fix2: look ke Pliny (-2,98) — R3d look (-4,98) bikin Pliny terpotong tepi kanan f980-1020 | R5fix1: look y 1.2->1.7 + punch n35->25 (f1016 kepala Pliny keluar total, hanya dagu di tepi atas)
const S11a2 = (f: number) => dolly([0, 2.4, 102], [-2, 1.7, 98], pushK(f, 995, 0.003), { fov: 38, roll: 0.07 * (1 - smooth((f - 995) / 18)) }) // R5fix2 (butir 4): pos y 2.0->2.4 + z 101->102 + look y 1.4->1.7 — kepala Pliny keluar ATAS frame f1016 (hanya dagu di tepi atas); // R5 BARU: dolly-in ke meja (Pliny ~45%H, meja + peta masuk, jembatan ke insert) — glide f995, bukan whip | R5motion1: pushK 0.0025->0.003 + glide f995 -> whipPan 12f (ayunan pos 2 m lateral; S11a pushK TIDAK disentuh — kepala f1016 di tepi atas)
const S11b = (f: number) => dolly([-8, 2.4, 98], [-1.5, 2.0, 97.5], pushK(f, 959, 0.003), { fov: 40 }); // R3d: BARAT — profil Pliny menghadap utara (NDC: kepala 69%W/44%H, quill 33%W/48%H, kertas 28%W — semua dalam frame; selatan kehilangan kertas 106%W) | R5motion1: pushK 0.002->0.003 (S11 10,9/23% — insert zoom, subjek di titik look)
const S11c = insertCU((f: number) => dolly([-8, 2.4, 98], [-1.5, 2.0, 97.5], pushK(f, 959, 0.0025), { fov: 40 }), 0.5, 0.5); // R3d: ECU barat mengikuti S11b
// P5v4 S12 (f1069-1167): R5 REFRAME — K1 medium Pliny + kapal -> K2 CU Pliny
// pola S10a -> K3 tracking kapal. Pliny DI ATAS platform selama S12 (cast.ts
// py11 f959-1167) — dulu py=0 di S12 -> terpotong pinggang oleh box platform.
const S12a = (f: number) => dolly([-2, 2.2, 102], [-1.4, 2.0, 90], pushK(f, 1069, 0.0025, 0.006, 25, 1075), { fov: 44 }); // R5: medium Pliny ~59%H (dari ~25%H), kepala ~27%H, kapal 30-58%H / ~69%W | R5fix1: look x -2 -> -1.4 (badge "PLINIUS MUDA" terpotong tepi kiri)
const S12b = (f: number) => dolly([-2, 2.4, 100.5], [-2, 2.2, 98], pushK(f, 1105, 0.0025), { fov: 40 }); // R5: CU disengaja pola S10a — Pliny ~97%H, kepala 12-30%H, torso sampai tepi bawah (kaki tidak kelihatan — diizinkan aturan (b))
const S12c = (f: number) => dolly([-1, 3.2, 106], [-1, 1.4, 80], pushK(f, 1140, 0.0025), { fov: 46, roll: 0.07 * (1 - smooth((f - 1140) / 18)) }); // R5 BARU: tracking kapal lateral (mast ~34%H), Pliny keluar frame — object-only 0,9 dtk | R5fix1: CUT f1140 + kamera baru pos (-1,2.6,106) look (-1,1.6,80) — Pliny + kapal + badge SATU frame (dulu hanya rumah/roda/mangkuk, kepala terpotong) | R5fix2 (butir 11): pos y 2.6->3.2 + look y 1.6->1.4 — garis pandang ke lambung melewati y=1,92 < rel 2,25 (lambung tersembunyi); kini ~2,4 > 2,25 | R5motion1: CUT f1140 -> whipPan 12f (tuas lama — ayunan look z 98->80 sangat besar, ~4 sampel big-change; framing pendaratan TIDAK berubah; probe f1146)
// P5v4 S13 (f1167-1270): slow dolly di atas strata cutaway (v3 S7a, look
// mengikuti tangan) -> K2 f1220 CU tangan + pelat "1.000+" via insertCU
// (target pelat 40% H, tinggi pelat 0,6 m).
const S13a = (f: number) => { const d = driftX(f, 1167, 28, 0.5); return dolly([-3 + d, 2.0, -6], [0.8 + d, 1.35, -11], pushK(f, 1167, 0.003, 0.006, 35, 1193), { fov: 36 }); }; // R5fix2 (butir 4): look y 1.0->1.35 — kaki arkeolog harus terlihat di bawah band caption (P29); // R3: mundur (arkeolog 50%W + 1.000+ penuh) | R5fix1: pos (-4,2.5,-4)->(-3,2.0,-6) + look y 1.2->1.0 + fov 40->36 (dinding bata datar + ~40% lantai kosong) | R5motion1: pushK 0.002->0.003 + drift +0,5 m timur (S13 5,8/9% — arkeolog DI titik look, tetap di tengah; pelat geser ~3,5%W relatif, tetap IN; reset per angle)
const S13a2 = (f: number) => { const d = driftX(f, 1195, 25, 0.4); return dolly([-2 + d, 2.4, -2], [1.2 + d, 1.1, -11], pushK(f, 1195, 0.003, 0.006, 25, 1200), { fov: 38, roll: 0.07 * (1 - smooth((f - 1195) / 12)) }); }; // R5 BARU: push ke tangan (tangan + strata ~31%H) | R5motion1: pushK 0.0025->0.003 + drift +0,4 m (tangan DI titik look; arkeolog geser ~12%W, CU tangan tidak kena gate)
const S13b = (f: number) => { const d = driftX(f, 1220, 50, 0.3); return dolly([2 + d, 2.8, -1], [1.7 + d, 1.2, -11.5], pushK(f, 1167, 0.0035), { fov: 46, roll: 0.07 * (1 - smooth((f - 1220) / 18)) }); }; // R3c: tahan pelat+arkeolog satu frame (arbitrase parent: LEMAH — f1200 keduanya IN) | R5: whip f1220 + roll | R5motion1: pushK 0.0025->0.0035 + drift +0,3 m (f1265: arkeolog geser ~8%W, pelat + gerobak tetap IN) + whip f1220 6f->12f + roll decay 12f->18f
// P5v4 S14 (f1270-1350): slow dolly kota sunyi terkubur abu (v3 S7b) ->
// K2 f1310 CU arkeolog menyikat abu dari cetakan, fov 38.
const S14a = (f: number) => { const d = driftX(f, 1270, 40, -0.5); return dolly([3.2 + d, 2.2, -7], [0.8 + d, 0.9, -11], pushK(f, 1270, 0.003, 0.006, 25, 1280), { fov: 32 }); }; // R5: lebih dekat + turun (arch berlutut ~47%H dari ~29%H, kepala ~28%H) + punch n25 punchAt 1280 | R5motion1: pushK 0.0015->0.003 + drift -0,5 m BARAT (S14 4,6/8%, paling statis — rekomendasi demo-motion §6: glide/dolly lambat sepanjang sapuan; arkeolog + sikat + garis lantai DI titik look = tetap di layar, sentuhan TIDAK berubah; arah barat = menjauhi sudut timur x=4,5 yang membuat sikat melayang (fix3d); f1290 offset -0,25 m)
const S14b = (f: number) => { const d = driftX(f, 1310, 20, -0.3); return dolly([3.2 + d, 2.2, -6], [0.8 + d, 0.9, -11], pushK(f, 1270, 0.003, 0.006, 35, 1318), { fov: 30, roll: 0.07 * (1 - smooth((f - 1310) / 12)) }); }; // R3c: framing R2 + look y 0.9 | R5: whip f1310 + roll | R5fix3d: pos x 4.5->3.2 (samakan sudut dgn S14a — sudut timur S14b membuat sikat di utara tampil melayang di atas lantai f1318; dari sudut S14a sikat tampil menyentuh lantai f1290; fov 30 + z -6 tetap CU) | R5motion1: pushK 0.0025->0.003 + drift -0,3 m barat (f1318 offset -0,10 m — sentuhan diverifikasi probe; whip f1310 TETAP 6f — reset drift +0,5 m sudah memberi ayunan)
const S14c = (f: number) => { const d = driftX(f, 1330, 20, -0.3); return dolly([3.6 + d, 1.9, -7.5], [0.8 + d, 0.8, -11], pushK(f, 1330, 0.003, 0.006, 20, 1335), { fov: 30 }); }; // R5 BARU: dolly-in ke tangan menyikat (tangan + sikat ~56%H) — glide f1330, bukan whip (masuk CU tangan) | R5motion1: pushK 0.0025->0.003 + drift -0,3 m barat (f1340 offset -0,15 m, x=3,45 — lebih dekat ke sudut terbukti x=3,2 daripada x=3,6 v5)
// P5v4 S15 (f1350-1427): TIMELAPSE — kamera TETAP pada bukit abu (v3 S8a,
// (11,4,0,13)) + pushK (kamera bergerak, bukan diam) -> K2 f1390 orbit +5°
// + dolly-in ke garis waktu (marker bergerak 79->1748).
const S15a = (f: number) => dolly([10, 5, 18], [5.2, 1.0, 5.5], pushK(f, 1350, 0.002, 0.006, 35, 1375), { fov: 46 }); // R3: jauh (penggali 22%W + papan + timeline + foreground) | R5fix3: look x 5.5->5.2 — di f1395 kamera 94% S15a (glide baru 6%), jadi geser S15b saja TIDAK PERNAH memperbaiki f1395 (pelajaran fix2c); pan 0,3 m ~8%W bawa "1" masuk
const S15b = (f: number) => dolly(orbitPos([11, 4.0, 13], [4.0, 1.1, 6.0], 8 * smooth((f - 1390) / 37)), [4.0, 1.1, 6.0], pushK(f, 1350, 0.0035), { fov: 50 }) // R5fix2 (butir 5, P29): look y 0.8->1.1 — caption menutupi KEDUA mata penggali f1395 (wajah di band 62-75%H); // R3c: orbit center+look (6.5->5.5) — papan 21-44%W PENUH | R5fix1: look (5.5,0.8,6.5)->(5.0,0.8,6.0) (papan kiri "1.700 TAHUN" terpotong jadi "700 TAHUN") | R5fix2b (probe B f1395): "700 TAHUN" MASIH terpotong + wajah kini 52%H (P29 LOLOS); kini look x 5.0->4.7 + fov 44->46 (papan kiri masuk frame) | R5fix2c (probe2 f1395): look 4.7 + fov 46 MASIH KURANG — "700 TAHUN" tetap terpotong di tepi kiri; kini look x 4.7->4.2 + fov 46->50 (lebar + geser barat, papan kiri masuk + pelat 79/1863 kanan tetap dalam frame) | R5fix3: look/orbit x 4.2->4.0 (pan 0,2 m; pelat kanan 79/1748/1863 punya margin 18-28%W) | R5motion1: orbit 5°->8° + pushK 0.0025->0.0035 (S15 9,9/24% — f1395 bobot S15b baru 6% (glide), pelat TIDAK kena; S15a TIDAK disentuh)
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
const S16a = (f: number) => dolly([7, 3, 9.5], [4.0, 1.0, 6.5], pushK(f, 1427, 0.003), { fov: 44 }); // R3c: penggali tengah + papan baru 43-86%W penuh | R5motion1: pushK 0.002->0.003 (S16 10,0/12%)
const S16b = (f: number) => dolly([11.0, 3.6, 13.5], [6.3, 0.8, 6.2], pushK(f, 1427, 0.003), { fov: 50, roll: 0.07 * (1 - smooth((f - 1480) / 12)) }); // R3 BOT TELE: WIDE f1500 penggali 32%W + papan + TL semua IN (butuh pindah brush ke (6.2,7.3)) | R5: whip f1480 + roll | R5motion1: pushK 0.0025->0.003 (S16 10,0/12%)
const S16c = (f: number) => dolly([0, 3.0, 12], [6.0, 0.6, 7.3], pushK(f, 1427, 0.003, 0.006, 35, 1529), { fov: 44, roll: 0.07 * (1 - smooth((f - 1520) / 12)) }); // R3 BOT TELE: penggali 50%W/37%H, sekop IN, look ikut brush (6.2,7.3) | R5: roll whip f1520 | R5fix2 (butir 4/16): pos x -0,5->-1,0 + look x 6,2->6,0 — K3 kepala arkeolog terpotong 40% di kanan | R5fix2b (probe B f1544): K3 CU terlalu dekat — kaki tersembunyi dinding pit, pick + pelat "1748" tak terlihat, lengan digReveal tak terbaca; tarik mundur + naik + lebar (pos -2,3,10, look y 0.6, fov 42) | R5fix2c (probe2 f1544): lutut+kaki kini TERLIHAT + mata terbuka, TAPI kepala d32 (2.5,8.5) memenuhi pojok kanan-bawah (terpotong, 1.5m dari kamera lama) + pelat "1748" tak terlihat; kini kamera geser timur+selatan (pos 0,3,12 — garis pandang ke arkeolog menjauhi d32 ~1.5m, di luar half-fov 12°) + fov 44 | R5motion1: pushK 0.0025->0.003 (f1544 ~6% lebih dekat — lutut/kaki di tengah bawah, kepala ~40%H, tetap IN; probe f1544)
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
const S17a = (f: number) => dolly([6.5, 4.5, 3], [8, 0.2, 9], pushK(f, 1556, 0.003), { fov: 44 }); // R3c: tinggi/curam — lihat KE DALAM pit (R3b: lantai pit di luar fov) | R5motion1: pushK 0.0015->0.003 (S17 8,1/20% — TANPA drift: drift di S17a/a2 akan geser frame gate f1620)
const S17a2 = (f: number) => dolly([4.2, 3.4, 3.0], [8, 0.8, 10.0], pushK(f, 1590, 0.003, 0.006, 20, 1600), { fov: 40, roll: 0.07 * (1 - smooth((f - 1590) / 12)) }); // R5 BARU: dolly-in ke pour (Fiorelli ~32%H, stream di tengah frame; berakhir dekat framing S17b) | R5motion1: pushK 0.0025->0.003 (TANPA drift — f1620 = kamera ini 100% saat glide mulai)
const S17b = (f: number) => { const d = driftX(f, 1620, 73, 0.6); return dolly([2.5 + d, 4.6, 3.5], [8 + d, 0.1, 9.8], pushK(f, 1556, 0.002, 0.003, 35, 1631), { fov: 40 }); }; // R5fix2 (butir 1): pos y 3.8->4.6 + look y 0.3->0.1 — dinding galian mendominasi setengah bawah, kolam/percikan tak terlihat (garis pandang ke kolam hanya lolos 0,24 m di atas dinding utara); // R3e-v2: mundur + lihat ke bawah (probe v1: stream 12%W tapi pool hanya selip tepi bawah, cast OUT, tuang tanpa ujung — pilar tetap). Target: pool+cast masuk sepertiga bawah, stream berakhir terlihat di pool | R5motion1: pushK 0.0005->0.002 + drift +0,6 m timur f1620->1693 (ekor f1665-1692 nyaris statis — drift MULAI di f1620 offset 0, jadi frame gate f1620 IDENTIK v5; kendi+stream di kedalaman sama ~10,5 m = geser bersama, sambungan TIDAK berubah; probe f1680)
// P5v4 S18 (f1693-1792): CU cetakan terangkat (v3 S9b, look MENGIKUTI cetakan
// naik y 0,8->1,3) -> K2 f1740 medium Fiorelli menatap takjub + cetakan, fov 40.
const S18a = (f: number) => dolly([4.5, 4.6, 1.5], [8.5, -1.2, 8.5], pushK(f, 1693, 0.003, 0.006, 25, 1700), { fov: 44 }); // R3 YT8/lane7: mundur 1.5m (cetakan + Fiorelli + rongga satu frame) | R5: pos/look/fov baru — Fiorelli ~30%H (dari 20%H), punchAt 1700 keep | R5fix1: pos (5.5,3.2,2.5)->(4.5,4.6,1.5) + look (8,1.0,9)->(8.5,-1.2,8.5) + fov 40->44 + punch n35->25 (cetakan tersembunyi di balik dinding utara pit f1700) | R5motion1: pushK 0.002->0.003 (S18 13,5/28% — f1700 baru 7f masuk, selisih 0,7%)
const S18b = (f: number) => dolly([5, 3.0, 1.5], [9.0, 1.2, 9], pushK(f, 1693, 0.0025, 0.006, 25, 1750), { fov: 50, roll: 0.07 * (1 - smooth((f - 1740) / 12)) }); // R3: creep 0.15%/f | R5: punch n25 punchAt 1750 + whip f1740 + roll | R5fix2 (butir 4): look x 8->8,5 + fov 40->44 — kepala cetakan (9,45,9,6) keluar kiri S18b | R5fix2b (probe B f1770): kepala MASIH terpotong kiri (look 8.5 + fov 44 tak cukup); kini look x 9.0 + fov 50 (kepala + Fiorelli + kaki cetakan masuk)
const S18c = (f: number) => dolly([6.5, 2.6, 4.5], [8, 0.6, 8.5], pushK(f, 1766, 0.0025, 0.006, 20, 1770), { fov: 36 }); // R5 BARU: dolly-in ke cetakan naik (Fiorelli ~44%H + cetakan naik di tengah bawah frame) — glide f1766, bukan whip
// P5v4 S19 (f1792-1892): wide reruntuhan hari ini (v3 S10a, Vesuvius masuk
// frame) -> K2 f1850 CU detail terawetkan via insertCU (fresko/roti/mosaik
// di tangan pengunjung, fov 36).
const S19a = (f: number) => dolly([0.5, 3.8, 19.5], [0.5, 1.0, 10], pushK(f, 1792, 0.002, 0.006, 35, 1805), { fov: 46 }) // R5fix2 (butir 14): pos z 17,5->19,5 + y 3,0->3,2 + look y 1,4->1,2 — tubuh bawah anak tak terlihat + kaki narator terpotong (kamera terlalu dekat); // R3c: look +0.5 x (anak 77%W, bukan 91%W di tepi) + panel kanopi jatuh DATAR | R5: punchAt 1824->1805 WAJIB (punch lama jatuh di luar K1 setelah split) | R5fix2c (probe2 f1800): kaki narator TERLIHAT, TAPI tubuh bawah anak MASIH tersembunyi di balik tepi atap runtuh (anak di y=0 di belakang platform, kamera y 3.2 terlalu rendah); kini kamera naik y 3.2->3.8 + look y 1.2->1.0 (sudut pandang menukik ~3° — garis pandang ke kaki anak melewati tepi platform; kuil naik ~3.5%H, puncak masih dalam frame)
const S19a2 = (f: number) => dolly([1.2, 2.6, 16.5], [0.6, 1.4, 10], pushK(f, 1822, 0.0035, 0.006, 25, 1830), { fov: 42, roll: 0.07 * (1 - smooth((f - 1822) / 12)) }); // R5 BARU: push ke visitor (visitor ~33%H, kid ~24%H, kepala ~48%H) | R5motion1: pushK 0.0025->0.0035 (S19 7,3/12%)
const S19b = (f: number) => dolly([2, 2.2, 17], [0.8, 1.4, 10], pushK(f, 1792, 0.0035), { fov: 36, roll: 0.07 * (1 - smooth((f - 1850) / 18)) }); // R3: creep 0.15%/f | R5: whip f1850 + roll | R5motion1: pushK 0.0025->0.0035 + whip f1850 6f->12f + roll decay 12f->18f (tuas lama)
// P5v4 S20 (f1892-2025): medium pengunjung + anak berjalan (v3 S10b) ->
// K2 f1960 pull-back perlahan (dolly-out, fov 40->46) -> K3 f2000 crane-up
// ringan + orbit +4°.
const S20a = (f: number) => dolly([0.5, 2.2, 15.5], [0, 1.5, 10], pushK(f, 1892, 0.0025), { fov: 40 });
const S20b = (f: number) => dolly([1, 2.6, 19], [0.5, 1.8, 11], pushK(f, 1892, 0.0035), { fov: 50, roll: 0.07 * (1 - smooth((f - 1960) / 12)) }); // R3: mundur+timur (anak 78%W + visitor 30%W) | R5: whip f1960 + roll | R5motion1: pushK 0.002->0.0035 (S20 6,4/9% — TANPA drift lateral: subjek berjalan mendekat ke kamera, drift akan geser mereka ~16%W)
const S20c = (f: number) => dolly(orbitPos([1, 3.2, 20], [0.5, 1.8, 11], 5 * smooth((f - 2000) / 25)), [0.5, 1.8, 11], pushK(f, 2000, 0.0035, 0.006, 35, 2000), { fov: 46, roll: 0.07 * (1 - smooth((f - 2000) / 18)) }); // R3: creep 0.15%/f | R5motion1: orbit 2°->5° + pushK 0.0025->0.0035 + glide f2000 25f -> whipPan 12f (crane-up penutup lebih cepat; lambaian wave t=2,8 sudah menutup sampai f2024)

const CAMS: Record<number, Key[]> = {
  // interval key <=2,5 dtk (<=75f); whipPan = glide 6f (S3 K2, S7 K2);
  // cut:true hanya untuk reframe besar; sisanya glide (dur eksplisit).
  1: [
    { f: 0, s: S1a },
    { f: 38, cut: true, s: S1b }, // CUT wide -> close-up Titus (R1 LOLOS-LEMAH)
    whipPan(62, S1c),             // R5: whip ke S1c (dulu glide 14)
  ],
  2: [
    { f: 76, s: S2a },
    whipPan(110, S2a2),          // R5 BARU: dolly-in ke tangan
    whipPan(130, S2b),           // R5: reframe insert roti (dulu glide 24)
  ],
  3: [
    { f: 167, s: S3a },
    whipPan(220, S3b),            // whip pan 6f ke kolom asap
    whipPan(250, S3c),            // R5: whip ke kawah + roll (dulu glide 6)
  ],
  4: [
    { f: 273, s: S4a },
    whipPan(340, S4b),            // R5: whip orbit ke Titus (dulu glide 30)
    { f: 390, cut: true, s: S4c },// R5: CUT masuk CU (tetap)
  ],
  5: [
    { f: 415, s: S5a },
    whipPan(445, S5a2),          // R5 BARU: dolly-in tangan + batu jatuh
    whipPan(470, S5b),           // R5: insert batu apung memantul (dulu glide 24)
  ],
  6: [
    { f: 514, s: S6a },
    whipPan(570, S6b),            // R5: dolly-in tumpukan abu + "3 METER" (dulu glide 24)
    whipPan(600, S6c),            // R5: push-in balok ke-3 jatuh (dulu glide 21)
  ],
  7: [
    { f: 621, s: S7a },
    whipPan(655, S7a2),          // R5 BARU: pull-back ke surge wide
    whipPan(680, S7b, 12),        // whip pan 6f surge -> Titus | R5motion1: 6f->12f (tuas lama)
  ],
  8: [
    { f: 710, s: S8a },           // tracking SIDE lari (x=-1,5)
    { f: 770, cut: true, s: S8b },// reframe rescue
  ],
  9: [
    { f: 806, s: S9a },
    whipPan(860, S9b),            // R5: push-in ke Pliny (dulu glide 24)
  ],
  10: [
    { f: 894, s: S10a },
    { f: 927, cut: true, s: S10b }, // R3: PECAH — CUT f927 CU -> wide (durasi total tetap f894-959)
  ],
  11: [
    { f: 959, s: S11a },
    whipPan(995, S11a2, 12),      // R5 BARU: dolly-in ke meja (glide 12, bukan whip — menuju insert beku) | R5motion1: glide 12 -> whipPan 12f (ayunan pos 2 m lateral)
    { f: 1030, cut: true, s: S11b }, // INSERT tangan+quill
    { f: 1060, dur: 9, s: S11c },     // ECU ujung quill (insertCU)
  ],
  12: [
    { f: 1069, s: S12a },         // R5: medium Pliny + kapal
    { f: 1105, dur: 12, s: S12b },// R5: glide 12 masuk CU Pliny pola S10a (BUKAN whip)
    whipPan(1140, S12c, 12),      // R5fix1: CUT (dulu whipPan) — S12c kamera baru: Pliny + kapal + badge satu frame | R5motion1: CUT -> whipPan 12f (tuas lama; ayunan look z 98->80; probe f1146)
  ],
  13: [
    { f: 1167, s: S13a },
    whipPan(1195, S13a2),        // R5 BARU: push ke tangan
    whipPan(1220, S13b, 12),     // R5: CU pelat "1.000+" (dulu glide 24) | R5motion1: 6f->12f (ayunan pos 4 m lateral)
  ],
  14: [
    { f: 1270, s: S14a },
    whipPan(1310, S14b),          // R5: CU arkeolog menyikat abu (dulu glide 24)
    { f: 1330, dur: 12, s: S14c },// R5 BARU: dolly-in ke tangan menyikat (glide 12, bukan whip — masuk CU tangan)
  ],
  15: [
    { f: 1350, s: S15a },
    { f: 1390, dur: 24, s: S15b },// orbit +5° + dolly-in garis waktu
  ],
  16: [
    { f: 1427, s: S16a },
    whipPan(1480, S16b),          // R5: dolly-in garis waktu + papan situs (dulu glide 24)
    whipPan(1520, S16c),          // R4: whip (bukan glide 24f) ke CU pick
  ],
  17: [
    { f: 1556, s: S17a },
    whipPan(1590, S17a2),        // R5 BARU: dolly-in ke pour
    { f: 1620, dur: 24, s: S17b },// R3c: CU-pour s.d. akhir S17 (S17c DIHAPUS)
  ],
  18: [
    { f: 1693, s: S18a },
    whipPan(1740, S18b),          // R5: medium Fiorelli + cetakan (dulu glide 24)
    { f: 1766, dur: 12, s: S18c },// R5 BARU: dolly-in ke cetakan naik (glide 12, bukan whip — masuk CU cetakan)
  ],
  19: [
    { f: 1792, s: S19a },
    whipPan(1822, S19a2),        // R5 BARU: push ke visitor
    whipPan(1850, S19b, 12),     // R5: CU detail terawetkan (dulu glide 24) | R5motion1: 6f->12f (tuas lama)
  ],
  20: [
    { f: 1892, s: S20a },
    whipPan(1960, S20b),          // R5: pull-back (dulu glide 24)
    whipPan(2000, S20c, 12),      // crane-up + orbit +4° | R5motion1: glide 25f -> whipPan 12f (crane penutup lebih cepat)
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
  { f: 110, cInf: 0 }, // R5: S2a2
  { f: 130, cInf: 0 },
  { f: 167, cInf: 0, focus: () => [-18, 60, -160] },
  { f: 220, cInf: 0 },
  { f: 250, cInf: 0 },
  { f: 273, cInf: 0 },
  { f: 340, cInf: 0 },
  { f: 390, cInf: 0 },
  { f: 415, cInf: 0, focus: () => [0, 8, -6] },
  { f: 445, cInf: 0 }, // R5: S5a2
  { f: 470, cInf: 0 },
  { f: 514, cInf: 0, focus: () => [0, 2, 4] },
  { f: 570, cInf: 0 },
  { f: 600, cInf: 0 },
  { f: 621, cInf: 0, focus: () => [0, 2.55, 14] },
  { f: 655, cInf: 0 }, // R5: S7a2
  { f: 680, cInf: 0 },
  { f: 710, cInf: 0, focus: () => [0, 2, 4] },
  { f: 770, cInf: 0, focus: () => [0, 4, -20] },
  { f: 806, cInf: 0, focus: () => [-30, 60, -260] },
  { f: 860, cInf: 0 },
  { f: 894, cInf: 0 },
  { f: 930, cInf: 0 },
  { f: 959, cInf: 0, focus: () => [-2, 2, 97] },
  { f: 995, cInf: 0 }, // R5: S11a2
  { f: 1030, cInf: 0, focus: () => [-1.5, 2, 97] },
  { f: 1060, cInf: 0, focus: () => [-1.5, 2, 97] },
  { f: 1069, cInf: 0, focus: () => [1, 1, 70] },
  { f: 1105, cInf: 0 }, // R5: S12b (f1120 lama dihapus — angle pindah f1105)
  { f: 1140, cInf: 0 }, // R5: S12c
  { f: 1167, cInf: 0, focus: () => [0, 2.5, -14] },
  { f: 1195, cInf: 0 }, // R5: S13a2
  { f: 1220, cInf: 0, focus: () => [0, 2.5, -14] },
  { f: 1270, cInf: 0, focus: () => [0, 2.5, -14] },
  { f: 1310, cInf: 0 },
  { f: 1330, cInf: 0 }, // R5: S14c
  { f: 1350, cInf: 0 },
  { f: 1390, cInf: 0 },
  { f: 1427, cInf: 0, focus: () => [8, 0.5, 8] },
  { f: 1480, cInf: 0, focus: () => [6.5, 0.6, 5] },
  { f: 1520, cInf: 0 },
  { f: 1556, cInf: 0, focus: () => [2, 0.9, 12] },
  { f: 1590, cInf: 0 }, // R5: S17a2
  { f: 1620, cInf: 0, focus: () => [8, 1, 9] },
  { f: 1660, cInf: 0 },
  { f: 1693, cInf: 0, focus: () => [2, 1, 12] },
  { f: 1740, cInf: 0 },
  { f: 1766, cInf: 0 }, // R5: S18c
  { f: 1792, cInf: 0, focus: () => [0, 6, -10] },
  { f: 1822, cInf: 0 }, // R5: S19a2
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
