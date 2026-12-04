// Timeline of the makan-cepat short (#71, pilot 3D INK & ILLUSION):
// "Makan Terlalu Cepat Bikin Gemuk? MITOS atau FAKTA!" — 6 shots timed to the
// ArdiNeural VO lines (work/voice/lines_makan_cepat.json).
// Line starts (s): 0.0 / 4.79 / 9.87 / 14.47 / 18.61 / 22.95. VO ends 27.70 s;
// TOTAL 930 f (31.0 s) = VO + 3.30 s outro visual (verdict hold + disclaimer).
// Lighting marks PARTS, not shots (P8): Part 1 "Masalah" S1-S3 day;
// Part 2 "Penjelasan" S4-S5 golden; Part 3 "Verdict + penutup" S6 day bright.
// Crossfades ONLY at the two part boundaries (S4, S6); all other cuts are hard.
// DOF OFF TOTAL (KOREKSI 1, perintah L 3 Des): cInf 0 in EVERY DOF entry,
// and the .tsx sets lens:false (no LensBlur passes at all).
// Camera grammar (bridge/story.ts): smootherstep glides 18-40 f, push-in
// 0.15-0.35 %/f, punch up to 0.6 %/f ~35 f on key words, 7-frame kicks.
export const FPS = 30;
export const TOTAL = 930;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

// ---------------- shots ----------------
// Shot boundaries = VO line starts (frames): L1 0, L2 144, L3 296, L4 434,
// L5 558, L6 689. S6 runs to TOTAL (verdict + 3.30 s outro, no VO).
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 144, light: "day" },     // hook: eater shovelling, mountain of plates + wall clock
  { id: 2, a: 144, b: 296, light: "day" },   // setting: empty plate, fullness signal not arrived (gauge low)
  { id: 3, a: 296, b: 434, light: "day" },   // escalation: adding more food, gauge FULL, still reaching
  { id: 4, a: 434, b: 558, light: "golden" },// fact pair: THREE plates (same table, new state) + host points
  { id: 5, a: 558, b: 689, light: "golden" },// explanation: padlock + key (insulin resistance), hand ON the lock
  { id: 6, a: 689, b: TOTAL, light: "day" }, // verdict: green check pictogram + host satisfied, crane-out
];
/** crossfades (frames) ONLY at part boundaries (light changes) */
export const XFADE: Record<number, number> = { 4: 8, 6: 8 };
/** white 4-frame flash at the end of the hook (L1 ends 4.34 s = f130) */
export const FLASH_AT = 130;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
/** layers to draw at frame f: base shot, plus the next shot fading in during a crossfade */
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- camera ----------------
// Grammar (bridge/story.ts): symmetric smootherstep glide of 18-40 f; a reframe
// bigger than ~half a frame width or 40 % zoom is a hard cut on its key frame.
// Holds push in (dolly toward the look point): 0.15-0.35 %/f, ~0.6 %/f for
// ~35 f on the punch words. Rolls of 4-8 deg over >= 18 f on emphasis beats.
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
/** push-in factor since f0: the subject grows ~rate per frame; `punch` raises it (with 8 f soft edges) for the first n frames */
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
/** dolly push: camera slides toward the look point by factor k */
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
/** zoom push (camera stays put, for lenses next to walls): tan(fov/2) shrinks by k */
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });

// Set anchors (world.ts): table centre (0, 0.75, 0); eater seated far side
// (0.3, 0, -0.95) facing +z; host S2-S4 (-1.6, 0, 0.3), S5 (0.57, 0, 0.2),
// S6 (1.2, 0, 0.3); eater's plate (0.3, 0.76, -0.35); plate pile
// (-0.6, 0.76, -0.2); gauge (-0.7, 0.76, 0.1); clock (-1.5, 2.2, -3.95);
// padlock (0.9, 0.76, 0.2) + key (1.15, 0.76, 0.35); check (0, 0.76, -0.1).
// shot 1 (hook): wide 3/4 — eater + plate mountain + clock in one frame ->
// closer on the eater shovelling, punch on "otakmu telat sadar" (f~110)
const S1a = (f: number) => dolly([2.6, 1.9, 4.2], [0, 1.0, -0.6], pushK(f, 0, 0.002), { fov: 44 });
const S1b = (f: number) => dolly([1.2, 1.5, 2.6], [0.3, 1.1, -0.9], pushK(f, 72, 0.0025, 0.006, 35), { fov: 40 });
// shot 2 (setting): medium on the empty plate + gauge low -> closer on the gauge
const S2a = (f: number) => dolly([1.8, 1.3, 2.8], [-0.3, 0.9, -0.3], pushK(f, 144, 0.002), { fov: 42 });
const S2b = (f: number) => dolly([0.9, 1.1, 1.9], [-0.7, 0.95, 0.1], pushK(f, 220, 0.002), { fov: 38 });
// shot 3 (escalation): opposite side — eater piling more food -> gauge FULL,
// eater still reaching (roll on the irony beat)
const S3a = (f: number) => dolly([-1.6, 1.4, 2.6], [0.3, 1.0, -0.6], pushK(f, 296, 0.002), { fov: 42 });
const S3b = (f: number) => dolly([-0.8, 1.2, 1.8], [-0.5, 0.95, 0.0], pushK(f, 315, 0.0025), { fov: 36, roll: 0.03 });
// shot 4 (fact pair, golden): SAME camera as S3b (continuity: same framing, new
// state — action + content change, so R1 is met) -> host CU pointing at the
// three plates, punch on "tiga kali" (f~462)
const S4a = (f: number) => dolly([-0.8, 1.2, 1.8], [-0.5, 0.95, 0.0], pushK(f, 315, 0.0025), { fov: 36, roll: 0.03 });
const S4b = (f: number) => dolly([-2.8, 1.5, 2.0], [-0.6, 1.0, -0.1], pushK(f, 459, 0.0025, 0.006, 35), { fov: 36 });
// shot 5 (explanation, golden): padlock + key on the table, host points ->
// host CU, hand ON the lock (explicit contact, D9), punch on "insulin" (f~650)
const S5a = (f: number) => dolly([1.4, 1.2, 2.0], [0.9, 0.9, 0.1], pushK(f, 558, 0.002), { fov: 40 });
const S5b = (f: number) => dolly([0.7, 1.3, 1.3], [0.9, 0.95, 0.1], pushK(f, 624, 0.003, 0.006, 30), { fov: 34 });
// shot 6 (verdict, day): green check + host satisfied, medium -> crane-out
// (curved Bezier pull-back, stays inside the room) to the whole table
const S6a = (f: number) => dolly([1.0, 1.5, 2.8], [0, 1.1, -0.2], pushK(f, 689, 0.002), { fov: 42 });
const CRANE: V3[] = [[0.4, 2.9, 3.4], [0, 2.8, 3.8], [0, 1.0, -0.3]];
const S6b = (f: number): Shot => {
  const a = S6a(801), s = glide((f - 801) / 128), r = 1 - s, [C, B, L] = CRANE;
  return { pos: [0, 1, 2].map((i) => r * r * a.pos[i] + 2 * s * r * C[i] + s * s * B[i]) as V3,
    look: [0, 1, 2].map((i) => a.look[i] + (L[i] - a.look[i]) * s) as V3, fov: (a.fov ?? 40) + (46 - (a.fov ?? 40)) * s, roll: 0 };
};

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: S1a },
    { f: 72, dur: 30, s: S1b }, // glide centred on f87, punch on "otakmu telat sadar"
  ],
  2: [
    { f: 144, s: S2a },
    { f: 220, dur: 24, s: S2b },
  ],
  3: [
    { f: 296, s: S3a },
    { f: 315, cut: true, s: S3b }, // cut on "tambah lagi dan lagi" (word at f318)
  ],
  4: [
    { f: 434, s: S4a }, // same framing as S3b (callback), golden light + new state
    { f: 459, cut: true, s: S4b }, // cut on "tiga kali" (word at f462)
  ],
  5: [
    { f: 558, s: S5a },
    { f: 624, cut: true, s: S5b }, // cut on "resistensi insulin"
  ],
  6: [
    { f: 689, s: S6a },
    { f: 801, cut: true, s: S6b }, // crane-out on the outro (no VO)
  ],
};

// impact kicks (bridge/story.ts): the image offset flips sign every frame,
// decays to 0 in 7 f; they start on the first frame at/after the event.
const KICKS: [number, number][] = [
  [4.34, 0.5],   // hook end: flash + kick as the paradox lands
  [10.5, 0.5],   // S3: plate clatter on "tambah lagi dan lagi"
  [15.35, 0.6],  // S4: "tiga kali" (word at 15.42 s) — the stat lands
  [22.95, 0.7],  // S6: verdict — the green check appears
];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(f / FPS);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
/** frame at which the current key's move has finished (for picking billboard views per key, not per frame) */
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};

// ---------------- lens: depth of field — OFF TOTAL (KOREKSI 1) ----------------
/** cInf = 0 everywhere: all sharp, no LensBlur. The .tsx also sets lens:false,
 *  so the LensBlur passes are not in the effect chain at all. focus is kept
 *  for API compatibility (unused while the lens is off). */
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [{ f: 0, cInf: 0 }];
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

/** near framing objects: visible while a <= f < b; kit = a GLB name accepted by build.ts prop().
 *  They sit at 0.3-0.5 x the focus distance and cover 10-25 % of one frame edge, never a face. */
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [
  // hook: a hanging lantern in the top-left corner, clear of the eater's face
  { a: 0, b: 144, kit: "lantern", pos: [-1.8, 0, 2.2], s: 0.9, yaw: 0.4 },
  // fact pair: a potted plant in the bottom-right corner, below the host
  { a: 434, b: 558, kit: "plant_bushDetailed", pos: [2.6, 0, 2.4], s: 1.1, yaw: 0.4 },
  // verdict: the lantern again, top-right corner (rhyme with the hook)
  { a: 689, b: TOTAL, kit: "lantern", pos: [1.9, 0, 2.2], s: 0.9, yaw: -0.4 },
];
