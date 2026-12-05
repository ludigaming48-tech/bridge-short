// r5driver.ts — R5 driver: character_kit.js (kit baru L) -> rig toon.ts/cast.ts.
// MENGGANTIKAN r4driver.ts untuk karakter (kit lama JANGAN dicampur).
// Pola sama seperti r4driver (fresh Character per frame, simulasi dari awal shot),
// tapi sumber gerak = kit baru: Character + emote/play/say/walkTo/reactTo.
// Pemetaan frame() -> toon (BARU, jangan pakai pemetaan lama):
//   worldX  = fr.x                    (kit x sepanjang arah hadap; put() menambahkannya)
//   tilt    = (lean + chest)          (sudut torso total; dijepit TILT_CAP)
//   headTilt= head                    (pitch kepala; nod = offset wajah, bukan rotasi)
//   lengan  = shL/elL/shR/elR        (kFrom dengan puncak aksi kit)
//   sy      = 1 - crouch*0.12        (jongkok = karakter memendek; kaki TIDAK tenggelam, yOff=0)
//   expr    = tabel EMOTIONS kit -> Expr toon (P31: wajah = tabel emosi)
//   mouthShape = fr.face.shape        ('A'/'O'/'E' -> peta VISEME toon R5: "O"/"o", tanpa lidah)
//   say()   = hanya pembicara (WORDS hanya berisi pembicara 11/21/31/41).
// Deterministik: seed = shot*100+who; tidak ada Math.random. Frame sama = byte-identik.
import { Character, reactTo } from "./character_kit";
import "./r5actions"; // side effect: daftarkan carry/pull/trace/brush/shield + duck/bowDeep/pushHeavy
import { R5SHOT } from "./r5beats";
import { WORDS } from "./r5words";
import { FPS } from "./story";
import { stepPhase } from "./rig";
import type { FrontOpts, SideOpts, Expr } from "../bridge/toon";

const RAD = 180 / Math.PI;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
// Akhir shot (frame, eksklusif) — batas cut v4 (p5v4-r4-plan.md §2).
const SHOT_END: Record<number, number> = {
  1: 76, 2: 167, 3: 273, 4: 415, 5: 514, 6: 621, 7: 710, 8: 806, 9: 894,
  10: 959, 11: 1069, 12: 1167, 13: 1270, 14: 1350, 15: 1427, 16: 1556,
  17: 1693, 18: 1792, 19: 1892, 20: 2025,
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
  const shot = R5SHOT[shotId];
  const beats = (shot?.chars as any)?.[whoI] ?? [];
  const start = shot?.start ?? 0;
  const end = SHOT_END[shotId] ?? 2025;
  const lt = Math.max(0, (f - start) / FPS); // detik lokal dalam shot
  const ch = new (Character as any)({ name: `s${shotId}w${whoI}`, seed: shotId * 100 + whoI, x: 0, facing: 1 });
  // ---- jadwalkan beat -> kit ----
  let kx = 0; // target walkTo terakumulasi (m sepanjang arah hadap)
  for (const b of beats) {
    if (b.event) {
      // Kejadian besar: reactTo menjadwalkan reaksi (delay 0,08-0,30 dtk per karakter).
      ch.emote(b.emotion, { at: b.t });
      reactTo(ch, { t: b.t, type: b.event, dir: b.dir ?? 1 });
    } else if (b.action === "walk" || b.action === "run") {
      ch.emote(b.emotion, { at: b.t });
      kx += b.walk?.dist ?? 0;
      ch.walkTo(kx, { at: b.t, speed: b.walk?.speed ?? 0.9, mode: b.walk?.mode ?? "walk" });
    } else {
      ch.emote(b.emotion, { at: b.t });
      ch.play(b.action, { at: b.t });
    }
  }
  // ---- kata (say) — hanya pembicara (WORDS hanya berisi 11/21/31/41) ----
  const words = (WORDS as any)[shotId]?.[whoI];
  if (words && words.length) ch.say(words, { at: 0 });
  // ---- simulasi dari t=0 s.d. lt (langkah 1/30 dtk; 4 substep di dalam update) ----
  const dt = 1 / FPS;
  for (let t = 0; t < lt; t += dt) ch.update(dt);
  const fr = ch.frame();
  const ang = fr.ang, face = fr.face;
  const active: string = fr.act || "idle";
  const shR = ang.shR, shL = ang.shL, elR = ang.elR;
  const maxArm = Math.max(shR, shL);

  const fo: Partial<FrontOpts> = {};
  const so: Partial<SideOpts> = {};

  // --- kepala / badan / mulut / alis / topi (front; side memakai mode/pose) ---
  fo.headTilt = clamp(ang.head * RAD, -35, 35);
  // TILT_CAP per aksi (backstop anti-domino f420/f540): fall 90, getUp 55,
  // stumble 18, flinch 20, lainnya 12. coverHead kit lean .22-.30 dijepit 12°
  // (crouch .45-.55 dibaca lewat sy, bukan tilt).
  const TILT_CAP = active === "fall" ? 90 : active === "getUp" ? 55 : active === "stumble" ? 18 : active === "flinch" ? 20 : 12;
  fo.tilt = clamp((ang.lean + ang.chest) * RAD, -TILT_CAP, TILT_CAP);
  fo.blink = clamp01(1 - face.eye);
  so.blink = fo.blink;
  fo.mouthK = face.mouth;
  // Bentuk mulut dari kit (say/kata atau aksi): 'A'/'O'/'E' -> peta VISEME toon R5
  // ("O"/"o", tanpa lidah/gigi — P6). 'smile' -> "closed" (mulut dari Expr).
  const shape = face.shape;
  fo.mouthShape = shape === "A" || shape === "O" || shape === "E" ? shape : "closed";
  so.mouthShape = fo.mouthShape;
  // Alis: dari wajah kit (kata emph sudah menaikkan brow +0.4 di pose()).
  fo.browLift = clamp(-6 * face.brow, -12, 6);
  so.browLift = fo.browLift;
  fo.hatLag = 0.8; // topi tertinggal dari kepala (secondary motion, L 14:25)
  so.hatLag = 0.8;
  fo.look = clamp(face.px, -1.2, 1.2) * 7; // pupil +-7.1u

  // --- ekspresi (P31): wajah = tabel emosi kit; override shock/sad dari wajah ---
  let expr: Expr = EMOTION_TO_EXPR[fr.emotion] || "neutral";
  if (face.mouth > 0.7 && face.brow > 0.5) expr = "shock";
  else if (face.smile < -0.5) expr = "sad";
  fo.expr = expr;
  so.expr = expr;

  // --- mode + fase langkah ---
  // walk/run (gait kit): fase dari JARAK (stepPhase) — kaki menapak, Aturan 28.
  // push/trace/pull: mode push (side) + pose = rentangan lengan.
  // fall: mode fall (front). write/brush: kaki menapak diam (stand).
  // Selain itu mode = staging cast.ts (tidak di-override).
  const moving = ch.speed > 0.06;
  if (moving) {
    const mode = ch.gait.mode === "run" ? "run" : "march";
    const ph = stepPhase(fr.x, stride, mode);
    fo.mode = "march";
    so.mode = mode;
    fo.phase = ph;
    so.phase = ph;
    if (mode === "run") so.stomp = 1.2;
  } else if (active === "fall") {
    fo.mode = "fall";
    so.mode = "stand";
  } else if (active === "pushHeavy" || active === "pull" || active === "trace") {
    so.mode = "push";
    so.pose = kFrom(shR, 1.55);
  } else if (active === "row") {
    so.mode = "row";
  } else if (active === "write" || active === "brush") {
    // R5: write/brush profil TIDAK PERNAH march — kaki menapak diam (f1040).
    so.mode = "stand";
  }

  // --- gestur K (front). Semua K di-reset ke 0 — pustaka yang menggerakkan. ---
  fo.shield = false;
  fo.cover = false;
  fo.torn = false;
  fo.point = false;
  fo.reach = false;
  fo.shieldK = 0;
  fo.coverK = 0;
  fo.tornK = 0;
  fo.pointK = 0;
  fo.reachK = 0;
  fo.liftK = 0;
  fo.waveK = 0;
  fo.wave = 0;
  fo.sweepK = 0;
  let pickK: number | undefined;
  switch (active) {
    case "shield":
    case "lookThrough": // teropong = tangan ke mata (shieldK)
      fo.shield = true;
      fo.shieldK = kFrom(maxArm, 2.0);
      break;
    case "coverHead": // tangan di atas kepala + membungkuk — tetap berdiri
    case "shock":
    case "flinch":
      fo.cover = true;
      fo.coverK = kFrom(maxArm, 2.2);
      break;
    case "point":
      fo.point = true;
      fo.pointK = kFrom(shR, 1.5);
      break;
    case "wave":
      fo.waveK = kFrom(shR, 2.7);
      fo.wave = clamp01(0.5 + (shR - 2.7) / 0.9);
      break;
    case "lift":
    case "carry":
      fo.liftK = kFrom(shR, 1.5);
      break;
    case "pour": // kendi miring = lengan naik (stream di world.ts)
      // R5 (P-D2): liftK dicap 0.80 (pa ~116°) — tangan TIDAK di atas kepala.
      fo.liftK = Math.min(kFrom(shR, 1.5), 0.8);
      break;
    case "write":
      fo.reach = true;
      fo.reachK = kFrom(shR, 0.95);
      fo.sweepK = clamp((elR - 1.1) / 0.15, -1, 1);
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
    case "stumble": // terhuyung = lengan merentang (torn)
      fo.torn = true;
      fo.tornK = kFrom(maxArm, 1.7);
      break;
    default:
      break;
  }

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
