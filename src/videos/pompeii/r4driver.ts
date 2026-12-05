// r4driver.ts — R4 driver: pustaka aksi (character_actions.js) -> rig toon.ts/cast.ts.
// L 14:35 (pustaka aksi), 14:36 (pola integrasi: char.play per beat; tiap frame
// char.pose() -> rig, fx.list() -> partikel, cam.offset() -> kamera),
// 14:37 (Aturan 30: SEMUA gerak karakter lewat pustaka), 14:38 (aksi baru via
// defineAction + validateAction + selftest).
// Deterministik: simulasi dari awal shot per frame (fresh Character, seed =
// shot*100+who; tidak ada Math.random / ref). Frame yang sama di-render 2x =
// byte-identik.
// Pemisahan: pustaka menggerakkan SENDI (kepala/badan/lengan/mulut/alis/topi,
// squash, langkah + fase). STAGING tetap cast.ts: posisi dasar, arah hadap,
// mode dasar (stand/sit/fall), prop, dan kamera (story.ts pushK/whip) —
// mode dasar TIDAK di-override pustaka (framing S10/S11/S14/S16 terverifikasi).
// Pengecualian: walk/run/fall/push/row memang mode = aksi, jadi di-override.
import { Character } from "./character_actions";
import "./new_actions_examples"; // side effect: daftarkan flinch/stagger/pushHeavy
import "./r4actions"; // side effect: daftarkan shield/brush/trace/pull
import { SHOT } from "./beatSchedule";
import { ENV, VISEME, EMPHASIS } from "./voiceData";
import { FPS } from "./story";
import { stepPhase } from "./rig";
import type { FrontOpts, SideOpts } from "../bridge/toon";

const RAD = 180 / Math.PI;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
// Pembicara (mulut ikut VO Tigor): Titus, Pliny, arkeolog/Fiorelli, visitor.
// Warga/anak/Elder diam (mulut hanya dari kunci aksi: shock, dsb).
const SPEAKERS = new Set([11, 21, 31, 41]);
// Akhir shot (frame, eksklusif) — batas cut v4 (p5v4-r4-plan.md §2).
const SHOT_END: Record<number, number> = {
  1: 76, 2: 167, 3: 273, 4: 415, 5: 514, 6: 621, 7: 710, 8: 806, 9: 894,
  10: 959, 11: 1069, 12: 1167, 13: 1270, 14: 1350, 15: 1427, 16: 1556,
  17: 1693, 18: 1792, 19: 1892, 20: 2025,
};

export interface DriveResult {
  fo: Partial<FrontOpts>;
  so: Partial<SideOpts>;
  /** squash & stretch pustaka (torso.sx/sy) — diterapkan ke Place sx/sy. */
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

/** K gestur dari sudut lengan pustaka (radian) -> K toon.ts 0..1.
 *  rest arm = 0.12 rad; `full` = sudut lengan saat gestur penuh (dari ACTIONS). */
const kFrom = (arm: number, full: number) => clamp01((arm - 0.12) / (full - 0.12));

/** Drive satu karakter di satu shot pada satu frame. */
export function drive(whoI: number, shotId: number, f: number, stride = 1): DriveResult {
  const shot = SHOT[shotId];
  const actions = shot?.chars[whoI] ?? [];
  const start = shot?.start ?? 0;
  const end = SHOT_END[shotId] ?? 2025;
  const lt = Math.max(0, (f - start) / FPS); // detik lokal dalam shot
  const ch = new Character({ seed: shotId * 100 + whoI, legLen: 0.45 });
  for (const a of actions) ch.play(a.name, { at: a.at, ...(a.opt || {}) });
  if (SPEAKERS.has(whoI)) ch.speak(ENV.slice(start, end), FPS, 0);
  ch.update(lt); // simulasi dari t=0 (substep 120 Hz di dalam update)
  const p = ch.pose(); // sudah dijepit ke LIMITS (pose(raw=false))
  let active = "";
  for (const a of actions) if (a.at <= lt + 1e-9) active = a.name;

  const armR = p["armR.sh"];
  const armL = p["armL.sh"];
  const maxArm = Math.max(armR, armL);
  const fo: Partial<FrontOpts> = {};
  const so: Partial<SideOpts> = {};

  // --- kepala / badan / mulut / alis / topi (front; side memakai mode/pose) ---
  // head.rot + = menunduk (sama tanda dengan headTilt toon.ts); torso.rot + = condong
  // ke depan (sama tanda dengan tilt). Ambang terlihat toon.ts >= 5 derajat.
  fo.headTilt = p["head.rot"] * RAD;
  fo.tilt = clamp(p["torso.rot"] * RAD, -30, 30);
  fo.blink = clamp01(1 - p["face.eye"]);
  so.blink = fo.blink;
  fo.mouthK = p["face.mouth"];
  // Viseme dari data suara (VISEME), bukan dari kata — hanya bila mulut terbuka.
  const vis = VISEME[f] ?? "closed";
  fo.mouthShape = p["face.mouth"] > 0.15 ? vis : "closed";
  so.mouthShape = fo.mouthShape;
  // Alis: dari pustaka (suara keras -> naik) + kata pukul (EMPHASIS -> -6).
  fo.browLift = clamp(-6 * clamp(p["face.brow"], -1, 1) + (EMPHASIS[f] ? -6 : 0), -12, 6);
  so.browLift = fo.browLift;
  fo.hatLag = 0.8; // topi tertinggal dari kepala (secondary motion, L 14:25)
  so.hatLag = 0.8;
  fo.look = clamp(p["face.lookX"], -1.2, 1.2) * 7; // pupil +-7.1u

  // --- ekspresi dinamis (P6: hanya shock/sad yang di-override; senyum ikut base) ---
  const mouth = p["face.mouth"];
  const browF = p["face.brow"];
  const smile = p["face.smile"];
  if (mouth > 0.7 && browF > 0.5) {
    fo.expr = "shock";
    so.expr = "shock";
  } else if (smile < -0.5) {
    fo.expr = "sad";
    so.expr = "sad";
  }

  // --- mode + fase langkah (hanya bila mode = aksi) ---
  // walk/run: fase dari JARAK (stepPhase) — kaki menapak, Aturan 28.
  // push/trace/pull: mode push (side) + pose = rentangan lengan.
  // fall: mode fall (front). Selain itu mode = staging cast.ts (tidak di-override).
  if (active === "walk" || active === "run") {
    const ph = stepPhase(ch.worldX, stride, active === "run" ? "run" : "march");
    fo.mode = "march";
    so.mode = active === "run" ? "run" : "march";
    fo.phase = ph;
    so.phase = ph;
    if (active === "run") so.stomp = 1.2;
  } else if (active === "fall") {
    fo.mode = "fall";
    so.mode = "stand";
  } else if (active === "pushHeavy" || active === "pull" || active === "trace") {
    so.mode = "push";
    so.pose = kFrom(armR, 1.55);
  } else if (active === "row") {
    so.mode = "row";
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
      fo.shieldK = kFrom(armR, 2.5);
      break;
    case "cower": // tangan di atas kepala + membungkuk (tilt 28 deg) — tetap berdiri
    case "shock":
    case "flinch":
      fo.cover = true;
      fo.coverK = kFrom(maxArm, 2.2);
      break;
    case "point":
      fo.point = true;
      fo.pointK = kFrom(armR, 1.92);
      break;
    case "wave":
      fo.waveK = kFrom(armR, 2.7);
      fo.wave = clamp01(0.5 + (armR - 2.7) / 0.9);
      break;
    case "lift":
    case "carry":
      fo.liftK = kFrom(armR, 1.25);
      break;
    case "pour": // kendi miring = lengan naik (stream di world.ts)
      fo.liftK = kFrom(armR, 1.5);
      break;
    case "write":
      fo.reach = true;
      fo.reachK = kFrom(armR, 0.95);
      fo.sweepK = clamp((p["armR.el"] - 1.65) / 0.14, -1, 1);
      break;
    case "brush":
      fo.reach = true;
      fo.reachK = kFrom(armR, 1.1);
      fo.sweepK = clamp((armR - 1.1) / 0.25, -1, 1);
      break;
    case "trace":
      fo.reach = true;
      fo.reachK = kFrom(armR, 1.55);
      fo.sweepK = clamp((armR - 1.3) / 0.25, -1, 1);
      break;
    case "dig":
      pickK = clamp01((armR - 0.9) / (2.55 - 0.9));
      break;
    case "pushHeavy":
    case "pull":
      fo.reach = true;
      fo.reachK = kFrom(armR, 1.4);
      break;
    case "stagger": // terhuyung = lengan merentang (torn)
      fo.torn = true;
      fo.tornK = kFrom(maxArm, 1.7);
      break;
    case "beat": // gestur penekanan kecil = lengan naik sedikit
      fo.liftK = kFrom(armR, 1.0);
      break;
    default:
      break;
  }

  // Lompatan ke atas saja (shock +0.07); jongkok tidak menurunkan (mode yang menangani).
  const yOff = clamp(Math.max(0, p["root.y"]), 0, 0.15);
  return {
    fo,
    so,
    sx: p["torso.sx"],
    sy: p["torso.sy"],
    worldX: ch.worldX,
    yOff,
    pickK,
    activeAction: active,
  };
}
