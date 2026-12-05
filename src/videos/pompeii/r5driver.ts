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
    } else if (b.action === "walkPanic" || b.action === "pullCart") {
      // R5fix1: walkPanic = aksi deliberate + walkTo(run) — walkTo dulu (kit
      // walk entry mematikan loop), play sesudahnya (queue stabil, urutan
      // terjaga); deliberate berakhir -> gait mengambil alih.
      // R5fix2 (butir 9): pullCart sama — dorong gerobak sambil jalan.
      ch.emote(b.emotion, { at: b.t });
      kx += b.walk?.dist ?? 0;
      ch.walkTo(kx, { at: b.t, speed: b.walk?.speed ?? 0.9, mode: b.walk?.mode ?? (b.action === "pullCart" ? "walk" : "run") });
      ch.play(b.action, { at: b.t });
    } else {
      ch.emote(b.emotion, { at: b.t });
      ch.play(b.action, { at: b.t });
    }
  }
  // ---- kata (say) — hanya pembicara (WORDS hanya berisi 11/21/31/41) ----
  const words = (WORDS as any)[shotId]?.[whoI];
  if (words && words.length) ch.say(words, { at: 0 });
  // ---- simulasi dari t=0 s.d. lt (langkah 1/30 dtk; 4 substep di dalam update) ----
  // R5fix1: SELALU minimal 1 update — dulu lt=0 tidak menjalankan satu pun
  // update, jadi frame pertama tiap shot = idle netral (mata .85 = "ngantuk",
  // S3 f167) padahal beat t=0 sudah dijadwalkan.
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
  // dibaca sebagai miring menyamping di front view (S6 f540 kepala 22°).
  fo.headTilt = clamp(ang.head * RAD, active === "coverHead" || active === "cower" ? -12 : -35, active === "coverHead" || active === "cower" ? 12 : 35);
  // TILT_CAP per aksi (backstop anti-domino f420/f540): fall 90, getUp 55,
  // stumble 18, flinch 10, coverHead/cower 8 (R5fix1: 12 -> 8, meringkuk
  // bukan jatuh), brushDust 14 + digReveal 16 (R5fix2, butir 6: allowlist
  // lama 35/45 terbaca JATUH menyamping di front view — condong ke depan
  // diwakili mode sit + crouch + reach + touch, bukan lean samping),
  // pourBucket 20, lainnya 12.
  const TILT_CAP =
    active === "fall" ? 90 : active === "getUp" ? 55 : active === "stumble" ? 18 :
    active === "flinch" ? 10 : active === "coverHead" || active === "cower" ? 8 :
    active === "brushDust" ? 14 : active === "digReveal" ? 16 :
    active === "pourBucket" ? 20 : 12;
  fo.tilt = clamp((ang.lean + ang.chest) * RAD, -TILT_CAP, TILT_CAP);
  // R5fix1: blink HANYA dari kedipan nyata (eye < 0.55). Dulu blink = 1-eye
  // mentah: mata REST kit .85 -> blink .15 KONSTAN di semua beat netral,
  // dan toon mengubah mata "lid" -> "slit" (setengah terpejam = "ngantuk")
  // di SEMUA frame netral. Ambang 0.55 (bukan 0.6): loop write eye .6
  // = konsentrasi (mata "lid" fokus, bukan "slit" mengantuk); sad .8 (R5fix2)
  // tetap terbuka; hanya grief/tired (.35) yang mendapat slit tambahan. Emosi muram (grief .35)
  // tetap setengah-terpejam sesuai desain; panik/takut/terkejut (eye 1.0)
  // terbuka penuh.
  fo.blink = face.eye < 0.55 ? clamp01(1 - face.eye) : 0;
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
  // R5fix2 (butir 8): gait aktif selama JENDELA walk beat, bukan hanya saat
  // ch.speed > 0.06 — ease-in/out walkTo menurunkan speed di bawah ambang di
  // awal/akhir jalan sehingga kaki LURUS (berdiri) padahal karakter sedang
  // berjalan/lari (S6 f580 walkPanic 0.4 dtk masuk, S8 f743 run 94% jalan).
  // Jendela = [t, t + dist/speed] (+0.15 dtk toleransi ease-out).
  let walkActive = false;
  for (const b of beats) {
    if (b.walk && (b.action === "walk" || b.action === "run" || b.action === "walkPanic" || b.action === "pullCart")) {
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
    if (mode === "run") so.stomp = 1.2;
    // R5fix2d: front-view run lift. bodyFront march lift = lift*1.25; default lift 60
    // -> up 75u (~4%H) tidak terbaca sebagai lari di front view (kaki tampak lurus,
    // kedua telapak di tanah — f728/f743). Lari butuh angkat lebih tinggi: lift 120
    // -> up 150u, lutut tertekuk + telapak jelas di udara. Walk tetap lift 60.
    if (mode === "run") fo.lift = 120;
  } else if (active === "fall") {
    fo.mode = "fall";
    so.mode = "stand";
  } else if (active === "pushHeavy" || active === "pull" || active === "trace") {
    so.mode = "push";
    so.pose = kFrom(shR, 1.55);
  } else if (active === "row") {
    so.mode = "row";
  } else if (active === "write") {
    // R5: write profil TIDAK PERNAH march — kaki menapak diam (f1040).
    so.mode = "stand";
  } else if (active === "kneel" || active === "kneelPray" || active === "digReveal") {
    // R5fix1: berlutut = mode sit di KEDUA view (cast S16 K3 sudah sit;
    // w32/w33 berdiri di cast tapi beat-nya kneel -> driver yang menurunkan).
    fo.mode = "sit";
    so.mode = "sit";
  }
  // R5fix1: brush/brushDust TIDAK memaksa so.mode="stand" lagi — mode
  // diwarisi staging cast (S14/S16-K3 sit -> bodySide sit; dulu driver
  // memaksa stand sehingga arkeolog BERDIRI di S14 f1290). write tetap stand.

  // --- gestur K (front). R5fix2 — AKAR #1 SIM ≠ RENDER (19:03, dibuktikan
  // kode + angka + frame): JANGAN PERNAH emit K bernilai 0 yang TERDEFINISI.
  // toon.ts menguji cabang lengan dengan `!== undefined`, dan cabang `reach`
  // dicek PERTAMA — jadi reachK: 0 membuat SEMUA aksi digambar sebagai reach
  // k=0 (lengan menggantung di sisi), seberapa pun besar coverK/waveK/
  // pointK/liftK yang dihitung driver (terukur: coverK=1.00, waveK=0.79–1.00,
  // pointK=1.00, liftK=0.75 — tapi frame f490/f940/f1660 lengan menggantung).
  // Hanya gestur AKTIF yang mengisi K-nya; yang lain dibiarkan undefined
  // supaya (a) cabang toon yang benar yang jalan, dan (b) nilai manual
  // cast.ts (kCurve) bertahan sebagai fallback bila driver tidak mengemudi
  // (spread {...fo, ...drv.fo} tidak menimpa kunci yang undefined).
  // Boolean (shield/cover/torn/point/reach) aman di-false — cabang toon
  // memakai `flag || K !== undefined`, false + undefined = tidak cocok.
  // wave JUGA harus undefined saat tidak aktif: `wave !== undefined` saja
  // sudah memicu cabang wave dengan k = waveK ?? 1 = 1 (lengan terangkat
  // penuh untuk SEMUA karakter). sweepK undefined aman (toon default 0).
  fo.shield = false;
  fo.cover = false;
  fo.torn = false;
  fo.point = false;
  fo.reach = false;
  fo.shieldK = undefined;
  fo.coverK = undefined;
  fo.tornK = undefined;
  fo.pointK = undefined;
  fo.reachK = undefined;
  fo.liftK = undefined;
  fo.waveK = undefined;
  fo.wave = undefined;
  fo.sweepK = undefined;
  let pickK: number | undefined;
  switch (active) {
    case "shield":
    case "lookThrough": // teropong = tangan ke mata (shieldK)
      fo.shield = true;
      fo.shieldK = kFrom(maxArm, 2.0);
      break;
    case "coverHead": // tangan di atas kepala + membungkuk — tetap berdiri
    case "cower": // R5fix1: port library (geometri cover yang sama, crouch .55)
    case "shock":
    case "flinch":
      fo.cover = true;
      fo.coverK = kFrom(maxArm, 2.2);
      so.coverK = fo.coverK; // R5fix1: cover juga di profile (bodySide)
      break;
    case "point":
      fo.point = true;
      fo.pointK = kFrom(shR, 1.5);
      so.pointK = fo.pointK; // R5fix1: point juga di profile (bodySide)
      break;
    case "handOver": // R5fix1: port library (sh puncak 1.54)
      fo.reach = true;
      fo.reachK = kFrom(shR, 1.54);
      break;
    case "receiveItem": // R5fix1: port library (sh puncak 1.31)
      fo.reach = true;
      fo.reachK = kFrom(shR, 1.31);
      break;
    case "readScroll": // R5fix1: port library (sh puncak 1.31) — baca surat
      fo.reach = true;
      fo.reachK = kFrom(shR, 1.31);
      fo.prop = "letter";
      break;
    case "pourDown": // R5fix1: port library (shR puncak 2.06) — cap 0.80 sama
      fo.liftK = Math.min(kFrom(shR, 1.5), 0.8);
      break;
    case "pourHold": // R5fix5: loop tuang S17 — kendi terangkat selama tuang penuh (sama seperti pourDown; shR 1.92+-0.10 -> liftK jenuh 0.80)
      fo.liftK = Math.min(kFrom(shR, 1.5), 0.8);
      break;
    case "pourBucket": // R5fix1: port library (sh puncak 2.27)
      fo.liftK = Math.min(kFrom(shR, 2.27), 0.8);
      break;
    case "brushDust": // R5fix1: port library (loop 1.6 dtk, lean .61)
      fo.reach = true;
      fo.reachK = kFrom(shR, 1.22);
      fo.sweepK = clamp((shR - 1.22) / 0.17, -1, 1);
      fo.prop = "brush";
      fo.touch = true; // R5fix2 (butir 15): tangan ke lantai — sikat menyentuh lantai, bukan melayang di dada
      break;
    case "digReveal": // R5fix1: port library — lengan naik membuka temuan
      fo.reach = true;
      fo.reachK = kFrom(shR, 1.57);
      fo.touch = true; // R5fix2 (butir 16): tangan ke tanah — beliung/sikat mencapai tanah saat berlutut
      break;
    case "wave":
      fo.waveK = kFrom(shR, 2.7);
      fo.wave = clamp01(0.5 + (shR - 2.7) / 0.9);
      so.waveK = fo.waveK; // R5fix2 (tambahan): wave juga di profile (bodySide)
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

  // R5fix1: prop yang diset driver (letter/brush) diteruskan ke side view.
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
