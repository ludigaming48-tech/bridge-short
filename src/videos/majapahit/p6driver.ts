// p6driver.ts — driver #6 Majapahit v2: character_kit.js (kit baru L) -> rig toon.ts/cast.ts.
// Port r5driver.ts (Pompeii v6, terbukti) + SHOT_END p6 + kasus aksi p6.
// Pemetaan frame() -> toon (sama seperti R5):
//   worldX  = fr.x                    (kit x sepanjang arah hadap; put() menambahkannya)
//   tilt    = (lean + chest)          (sudut torso total; dijepit TILT_CAP)
//   headTilt= head                    (pitch kepala; nod = offset wajah, bukan rotasi)
//   lengan  = shL/elL/shR/elR        (kFrom dengan puncak aksi kit)
//   sy      = 1 - crouch*0.12        (jongkok = karakter memendek; kaki TIDAK tenggelam, yOff=0)
//   expr    = tabel EMOTIONS kit -> Expr toon (P31: wajah = tabel emosi)
//   mouthShape = fr.face.shape        ('A'/'O'/'E' -> peta VISEME toon R5: "O"/"o", tanpa lidah)
//   say()   = TIDAK PERNAH (p6words.js kosong — VO narasi off-screen, tanpa pembicara).
// Deterministik: seed = shot*100+who; tidak ada Math.random. Frame sama = byte-identik.
//
// KOREKSI SPREAD (terbukti Node 2026-12-06, klaim commit 1389355 SALAH):
// `{...{reachK:0.9},...{reachK:undefined}}` MENGHASILKAN kunci reachK dengan
// nilai undefined (spread standar menimpa). Jadi driver ini membangun fo/so
// sebagai objek FRESH dan HANYA mengisi kunci gestur yang AKTIF — tidak pernah
// menulis `= undefined`. cast.ts put() (Commit 4) menggabung {...fo,...drv.fo};
// karena drv.fo tidak mengandung kunci K yang tidak aktif, nilai manual cast
// (kCurve) bertahan sebagai fallback. Aturan yang sama berlaku untuk boolean
// gestur (shield/cover/torn/point/reach): hanya yang aktif yang di-set true,
// yang lain DIBIARKAN ABSEN (bukan false).
import { Character, reactTo } from "./character_kit";
import "./p6actions"; // side effect: daftarkan aksi p6 (R5 verbatim + port library + baru)
import { P6SHOT } from "./p6beats";
import { WORDS } from "./p6words";
import { FPS } from "./story";
import { stepPhase } from "./rig";
import type { FrontOpts, SideOpts, Expr } from "../bridge/toon";

const RAD = 180 / Math.PI;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
// Akhir shot (frame, eksklusif) — SHOT_STARTS_F story.ts (2145 frame total).
const SHOT_END: Record<number, number> = {
  1: 234, 2: 474, 3: 728, 4: 1020, 5: 1232,
  6: 1407, 7: 1627, 8: 1828, 9: 2014, 10: 2145,
};

export interface DriveResult {
  fo: Partial<FrontOpts>;
  so: Partial<SideOpts>;
  /** squash & stretch (crouch -> sy mengecil). */
  sx: number;
  sy: number;
  /** jarak berjalan (m) sepanjang arah hadap — put() menambahkannya ke (x, z). */
  worldX: number;
  /** lompatan ke atas saja (m); tidak pernah menurunkan (kaki tidak tenggelam). */
  yOff: number;
  /** ayunan pick (dig) 0..1 — put() meng-override k prop ["pick", k] manual. */
  pickK?: number;
  activeAction: string;
}

/** K gestur dari sudut lengan kit (radian) -> K toon.ts 0..1.
 *  rest arm = 0.12 rad; `full` = sudut lengan saat gestur penuh (dari ACTIONS kit). */
const kFrom = (arm: number, full: number) => clamp01((arm - 0.12) / (full - 0.12));

/** P31: emosi kit -> Expr toon.ts. Tragis hanya memakai baris aman (TRAGIC_SAFE). */
const EMOTION_TO_EXPR: Record<string, Expr> = {
  neutral: "neutral", serious: "stern", sad: "sad", grief: "sad",
  fear: "nervous", panic: "shock", shocked: "shock", awe: "shock",
  determined: "stern", tired: "dazed", happy: "smile_closed", laugh: "laugh",
  smug: "smile", curious: "neutral", thinking: "neutral", surprised: "shock", angry: "stern",
};

/** Drive satu karakter di satu shot pada satu frame (kit baru). */
export function drive(whoI: number, shotId: number, f: number, stride = 1): DriveResult {
  const shot = P6SHOT[shotId];
  const beats = (shot?.chars as any)?.[whoI] ?? [];
  const start = shot?.start ?? 0;
  const end = SHOT_END[shotId] ?? 2145;
  const lt = Math.max(0, (f - start) / FPS); // detik lokal dalam shot
  const ch = new (Character as any)({ name: `s${shotId}w${whoI}`, seed: shotId * 100 + whoI, x: 0, facing: 1 });
  // ---- jadwalkan beat -> kit ----
  let kx = 0; // target walkTo terakumulasi (m sepanjang arah hadap)
  for (const b of beats) {
    const speed = b.speed ?? 1;
    if (b.event) {
      // Kejadian besar: reactTo menjadwalkan reaksi (delay 0,08-0,30 dtk per karakter).
      ch.emote(b.emotion, { at: b.t });
      reactTo(ch, { t: b.t, type: b.event, dir: b.dir ?? 1 });
    } else if (b.action === "walk" || b.action === "run") {
      ch.emote(b.emotion, { at: b.t });
      kx += b.walk?.dist ?? 0;
      ch.walkTo(kx, { at: b.t, speed: b.walk?.speed ?? 0.9, mode: b.walk?.mode ?? "walk" });
    } else if (b.walk) {
      // Aksi deliberate + walkTo bersamaan (generalisasi pola walkPanic/pullCart
      // R5): walkTo dulu (kit walk entry mematikan loop), play sesudahnya
      // (queue stabil, urutan terjaga); deliberate berakhir -> gait mengambil alih.
      // Dipakai: carryLetter+run (S1), receiveItem+walk (S3), carry+walk (S4).
      ch.emote(b.emotion, { at: b.t });
      kx += b.walk?.dist ?? 0;
      ch.walkTo(kx, { at: b.t, speed: b.walk?.speed ?? 0.9, mode: b.walk?.mode ?? "walk" });
      ch.play(b.action, { at: b.t, speed });
    } else {
      ch.emote(b.emotion, { at: b.t });
      ch.play(b.action, { at: b.t, speed });
    }
  }
  // ---- kata (say) — p6words.js KOSONG (tidak ada pembicara di layar) ----
  const words = (WORDS as any)[shotId]?.[whoI];
  if (words && words.length) ch.say(words, { at: 0 });
  // ---- simulasi dari t=0 s.d. lt (langkah 1/30 dtk; 4 substep di dalam update) ----
  // R5fix1: SELALU minimal 1 update — dulu lt=0 tidak menjalankan satu pun
  // update, jadi frame pertama tiap shot = idle netral (mata .85 = "ngantuk")
  // padahal beat t=0 sudah dijadwalkan.
  const dt = 1 / FPS;
  for (let i = 0, steps = Math.max(1, Math.ceil(lt / dt)); i < steps; i++) ch.update(dt);
  const fr = ch.frame();
  const ang = fr.ang, face = fr.face;
  const active: string = fr.act || "idle";
  const shR = ang.shR, shL = ang.shL, elR = ang.elR;
  const maxArm = Math.max(shR, shL);

  const fo: Partial<FrontOpts> = {};
  const so: Partial<SideOpts> = {};

  // --- kepala / badan / mulut / alis / topi (front; side memakai mode/pose) ---
  // R5fix1: headTilt cover/cower dijepit ±12° — head kit .3 rad (17°) + lean
  // dibaca sebagai miring menyamping di front view.
  fo.headTilt = clamp(ang.head * RAD, active === "coverHead" || active === "cower" ? -12 : -35, active === "coverHead" || active === "cower" ? 12 : 35);
  // TILT_CAP per aksi (backstop anti-domino R5): fall 90, getUp 55,
  // stumble 18, flinch 10, coverHead/cower 8, brushDust 14, digReveal 16,
  // pourBucket 20, bow/bowDeep 30 (FIX7: kunci bow menuntut lean 0,73-0,75 rad
  // = 42° — cap 12° mencekiknya jadi anggukan 12°; 30° = backstop di bawah
  // 42° desain, headTilt 35° tetap yang membawa kepala), lainnya 12.
  // p6 tidak memakai brushDust/digReveal/pourBucket (tabel dipertahankan
  // apa adanya dari R5 agar port tetap 1:1).
  const TILT_CAP =
    active === "fall" ? 90 : active === "getUp" ? 55 : active === "stumble" ? 18 :
    active === "flinch" ? 10 : active === "coverHead" || active === "cower" ? 8 :
    active === "brushDust" ? 14 : active === "digReveal" ? 16 :
    active === "pourBucket" ? 20 : active === "bow" || active === "bowDeep" || active === "bowHead" ? 30 : 12;
  fo.tilt = clamp((ang.lean + ang.chest) * RAD, -TILT_CAP, TILT_CAP);
  // R5fix1: blink HANYA dari kedipan nyata (eye < 0.55).
  fo.blink = face.eye < 0.55 ? clamp01(1 - face.eye) : 0;
  so.blink = fo.blink;
  fo.mouthK = face.mouth;
  // Bentuk mulut dari kit (aksi/emosi): 'A'/'O'/'E' -> peta VISEME toon R5
  // ("O"/"o", tanpa lidah/gigi — P6). 'smile' -> "closed" (mulut dari Expr).
  const shape = face.shape;
  fo.mouthShape = shape === "A" || shape === "O" || shape === "E" ? shape : "closed";
  so.mouthShape = fo.mouthShape;
  // Alis: dari wajah kit.
  fo.browLift = clamp(-6 * face.brow, -12, 6);
  so.browLift = fo.browLift;
  fo.hatLag = 0.8; // topi tertinggal dari kepala (secondary motion, L 14:25)
  so.hatLag = 0.8;
  // Arah pandang: pupil dari kit (px); noticeLook menoleh penuh ke counterpart.
  fo.look = active === "noticeLook" ? 7 : clamp(face.px, -1.2, 1.2) * 7;

  // --- ekspresi (P31): wajah = tabel emosi kit; override shock/sad dari wajah ---
  let expr: Expr = EMOTION_TO_EXPR[fr.emotion] || "neutral";
  if (face.mouth > 0.7 && face.brow > 0.5) expr = "shock";
  else if (face.smile < -0.5) expr = "sad";
  fo.expr = expr;
  so.expr = expr;

  // --- mode + fase langkah ---
  // walk/run (gait kit): fase dari JARAK (stepPhase) — kaki menapak, Aturan 28.
  // Gait aktif selama JENDELA walk beat, bukan hanya saat ch.speed > 0.06
  // (R5fix2: ease-in/out walkTo menurunkan speed di bawah ambang di awal/akhir
  // jalan sehingga kaki LURUS padahal karakter sedang berjalan/lari).
  // Jendela = [t, t + dist/speed] (+0.15 dtk toleransi ease-out).
  let walkActive = false;
  for (const b of beats) {
    if (b.walk) {
      const dur = (b.walk.dist ?? 0) / (b.walk.speed ?? 0.9);
      if (lt >= b.t && lt <= b.t + dur + 0.15) { walkActive = true; break; }
    }
  }
  const moving = walkActive || ch.speed > 0.06;
  if (moving) {
    const mode = ch.gait.mode === "run" ? "run" : "march";
    const ph = stepPhase(fr.x, stride, mode);
    fo.mode = "march";
    so.mode = mode;
    fo.phase = ph;
    so.phase = ph;
    // FIX6 (maptest f1518/f60): ayun lengan gait kit (shL/shR ±0.5 jalan /
    // ±1.0 lari) TIDAK PERNAH sampai ke toon — toon march hanya goyang ±6u.
    // swingK = amplitudo gait agar toon mengayunkan lengan secara terlihat.
    fo.swingK = mode === "run" ? 1 : 0.5;
    if (mode === "run") so.stomp = 1.2;
    // R5fix2d: front-view run lift 120 (bukan 60) — lari terbaca di front view.
    if (mode === "run") fo.lift = 120;
    // FIX9a (f120): front-view walkSlow lift 120 (bukan 60) — pola R5fix2d
    // (lari): di front view, lift 60 (75u) terbaca "berdiri" (fix round 2:
    // 6 frame double-support; f132/f138 firsthand: kaki terangkat tapi kecil).
    // SCOPED: hanya w11 (utusan) di S1 — jangan sentuh walk lain (golden
    // f1518 HW walk, f1300 S6a2 walk tetap lift 60). MEKANISME TERBUKTI:
    // lift 300 test -> kaki terangkat sampai pinggang (f132, p6-fix9-lifttest).
    if (mode !== "run" && whoI === 11 && shotId === 1) fo.lift = 120;
  } else if (active === "fall") {
    fo.mode = "fall";
    so.mode = "stand";
  } else if (active === "pushHeavy" || active === "pull" || active === "pullRope" || active === "trace") {
    so.mode = "push";
    so.pose = kFrom(shR, 1.55);
  } else if (active === "row") {
    so.mode = "row";
  } else if (active === "write") {
    // write profil TIDAK PERNAH march — kaki menapak diam.
    so.mode = "stand";
  } else if (active === "kneel" || active === "kneelPray" || active === "digReveal") {
    // Berlutut = mode sit di KEDUA view.
    fo.mode = "sit";
    so.mode = "sit";
  }
  // brush/brushDust TIDAK memaksa so.mode="stand" (R5fix1) — mode diwarisi
  // staging cast; write tetap stand.

  // --- gestur K (front). HANYA gestur AKTIF yang mengisi K-nya (lihat header:
  // koreksi spread). Boolean gestur hanya di-set true bila aktif.
  let pickK: number | undefined;
  switch (active) {
    case "shield":
    case "lookThrough": // teropong = tangan ke mata (shieldK)
    case "shadeEyes": // p6: tangan ke dahi melindungi mata (S9 petani)
      fo.shield = true;
      fo.shieldK = kFrom(maxArm, 2.0);
      break;
    case "coverHead": // tangan di atas kepala + membungkuk — tetap berdiri
    case "cower":
    case "shock":
    case "flinch":
    case "gasp": // p6: tangan ke mulut (S9) — lengan terangkat + wajah shock
      fo.cover = true;
      fo.coverK = kFrom(maxArm, 2.2);
      so.coverK = fo.coverK;
      break;
    case "point":
    case "pointFar": // p6: shR puncak 110 dtk = 1.92 rad
    case "pointUp": // p6: shR puncak 165 dtk = 2.88 rad (jenuh 1.0)
    case "pointDown": // p6: shR puncak 40 dtk = 0.70 rad -> pointK ~0.42 (rendah, ke depan-bawah)
    case "sumpah": // p6: lengan tegak lurus, telapak terbuka (S3 GM) — pointK jenuh 1.0
    case "fistRaise": // p6: cadangan sumpah (kepalan) — pointK jenuh 1.0
    case "shakeFist": // p6: lengan terangkat menantang (S7 Wijaya) — goyangan siku tak terbaca di toon
      fo.point = true;
      fo.pointK = kFrom(shR, active === "pointFar" ? 1.92 : active === "pointUp" || active === "sumpah" ? 2.88 : active === "fistRaise" ? 3.0 : 1.5);
      // FIX8 #6 (f550 sumpah): pointUp/sumpah = lengan TEGAK (toon pointUp);
      // pointFar/pointDown/fistRaise tetap diagonal.
      if (active === "pointUp" || active === "sumpah") fo.pointUp = true;
      // FIX8 #6 (f1585 w72 shakeFist): KEPALAN padat (toon fist), bukan jari.
      // FIX8 #6 (f550 sumpah): sumpah JUGA kepalan — kriteria gate p6_qa.js
      // f550: "Lengan GM LURUS KE ATAS, kepalan di atas kepala; BUKAN wave
      // (telapak terbuka)". Komentar desain lama "telapak terbuka" DICABUT
      // (bertentangan dengan gate); sumpah = kepalan tegak.
      if (active === "fistRaise" || active === "shakeFist" || active === "sumpah") fo.fist = true;
      so.pointK = fo.pointK;
      break;
    case "handOver": // sh puncak 1.54
      fo.reach = true;
      fo.reachK = kFrom(shR, 1.54);
      break;
    case "receiveItem": // sh puncak 1.31
      fo.reach = true;
      fo.reachK = kFrom(shR, 1.31);
      break;
    case "readScroll": // sh puncak 1.31 — baca surat
      fo.reach = true;
      fo.reachK = kFrom(shR, 1.31);
      fo.prop = "letter";
      break;
    case "presentExplain": // p6: shR puncak 95 dtk = 1.66 rad (S4 pedagang menjajakan)
      fo.reach = true;
      fo.reachK = kFrom(shR, 1.66);
      break;
    case "pickUp": // p6: shR puncak 80 dtk = 1.40 rad (S10a ambil surat)
      fo.reach = true;
      fo.reachK = kFrom(shR, 1.40);
      // FIX7 (re-maptest f2083): surat muncul di tangan SETELAH grab (event
      // 0.8 dtk) — sebelum grab tangan kosong (mengambil), sesudah grab surat
      // di tangan. propSide dari staging cast (kid propSide 1 = tangan kanan).
      { const pb = beats.find((b: any) => b.action === "pickUp");
        if (pb && lt - (pb.t ?? 0) >= 0.8) fo.prop = "letter"; }
      break;
    case "lightPoint": // p6: shR puncak 75 dtk = 1.31 rad, quill menyentuh titik peta (S5b)
      fo.reach = true;
      fo.reachK = kFrom(shR, 1.31);
      fo.prop = "quill";
      fo.touch = true; // quill menyentuh lantai peta (verifikasi still Tahap 0.5)
      break;
    case "pourDown":
      fo.liftK = Math.min(kFrom(shR, 1.5), 0.8);
      break;
    case "pourHold":
      fo.liftK = Math.min(kFrom(shR, 1.5), 0.8);
      break;
    case "pourBucket":
      fo.liftK = Math.min(kFrom(shR, 2.27), 0.8);
      break;
    case "brushDust":
      fo.reach = true;
      fo.reachK = kFrom(shR, 1.22);
      fo.sweepK = clamp((shR - 1.22) / 0.17, -1, 1);
      fo.prop = "brush";
      fo.touch = true;
      break;
    case "digReveal":
      fo.reach = true;
      fo.reachK = kFrom(shR, 1.57);
      fo.touch = true;
      break;
    case "wave":
    case "waveBig": // p6: shR puncak 140 dtk = 2.44 rad (S4 menjajakan; toon wave satu lengan)
    case "cheer": // p6: loop sorak (shR 2.79) — toon tanpa cabang cheer; dibaca sebagai lambaian satu lengan + wajah happy
      fo.waveK = kFrom(shR, 2.7);
      fo.wave = clamp01(0.5 + (shR - 2.7) / 0.9);
      so.waveK = fo.waveK;
      break;
    case "lift":
    case "carry":
      fo.liftK = kFrom(shR, 1.5);
      break;
    case "carryLetter": // p6: surat di dada saat lari (S1) — FIX6: JANGAN set liftK
      // (toon kini menghormati liftK; liftK saat lari akan mengangkat surat ke
      // atas kepala — salah. Surat tetap di dada via cabang letter tanpa liftK.)
      fo.prop = "letter";
      break;
    case "handToHilt": // FIX8 #6 (f1585 w74): tangan ke GAGANG — toon cabang
      // hilt (tangan kanan menyilang ke pinggang kiri, tempat sword digambar).
      // liftK 0.2 lama DICABUT (tidak ada cabang yang memakainya; hilt yang
      // membawa tangan ke gagang).
      fo.hilt = true;
      break;
    case "pour":
      fo.liftK = Math.min(kFrom(shR, 1.5), 0.8);
      break;
    case "write":
      fo.reach = true;
      fo.reachK = kFrom(shR, 0.95);
      fo.sweepK = clamp((elR - 1.1) / 0.15, -1, 1);
      // FIX8 #6 (f1080): tangan menulis TURUN ke lontar (reachDrop 0.7*HH) —
      // tanpa ini tangan melayang ~0.3*HH di atas meja.
      fo.reachDrop = 0.7;
      break;
    case "kneelWrite": // FIX8 #6 (f1130): kneel + menulis (bukan kneel murni —
      // tangan tersembunyi di balik meja). shR puncak 1.0 (seperti write).
      fo.reach = true;
      fo.reachK = kFrom(shR, 0.95);
      fo.sweepK = clamp((elR - 1.1) / 0.15, -1, 1);
      fo.prop = "quill";
      fo.reachDrop = 0.7;
      break;
    case "brush":
      fo.reach = true;
      fo.reachK = kFrom(shR, 1.1);
      fo.sweepK = clamp((shR - 1.0) / 0.2, -1, 1);
      break;
    case "trace":
      fo.reach = true;
      fo.reachK = kFrom(shR, 1.55);
      fo.sweepK = clamp((shR - 1.2) / 0.15, -1, 1);
      break;
    case "dig":
      pickK = clamp01((shR - 0.9) / (2.55 - 0.9));
      break;
    case "pushHeavy":
    case "pull":
      fo.reach = true;
      fo.reachK = kFrom(shR, 1.4);
      break;
    case "pullRope": // p6: shR 80 dtk = 1.40 rad (S4 pelaut tarik tali)
      // FIX6 (f780 fix4s): JANGAN isi reach/reachK — cabang reach di toon.ts
      // dicek PERTAMA dan MEMBAYANGI cabang rope (lengan lebar tanpa genggaman,
      // bukan tarikan). Tanpa reach, toon jatuh ke cabang Array prop ["rope",
      // pull] (toon.ts:842): DUA TANGAN di tali vertikal (kanan atas, kiri
      // bawah menyilang) + irama tarikan dari nilai prop staging pull1/pull2
      // (0,5+0,4*sin). Lean badan (tilt) tetap dari kit.
      break;
    case "stumble":
      fo.torn = true;
      fo.tornK = kFrom(maxArm, 1.7);
      break;
    default:
      // bow / bowDeep / bowHead / proudStance / relaxExhale / noticeLook:
      // tanpa kasus K — terbaca lewat tilt + headTilt + expr (+ fo.look).
      break;
  }

  // Prop yang diset driver (letter/quill) diteruskan ke side view.
  if (typeof fo.prop === "string" && so.prop === undefined) so.prop = fo.prop;

  // Jongkok tidak menurunkan (mode yang menangani); sy memendek saat crouch.
  const yOff = 0;
  return {
    fo,
    so,
    sx: 1,
    sy: clamp(1 - ang.crouch * 0.12, 0.85, 1),
    worldX: fr.x,
    yOff,
    pickK,
    activeAction: active,
  };
}
