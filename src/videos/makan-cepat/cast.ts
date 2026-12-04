// Makan-cepat cast: flat 2D characters in the 3D dining room, reusing the bridge
// drawing kit (toon.ts) and sprite pool (bridge cast.ts Pool/Actor/Fx).
// Two-hander: the EATER (protagonist, actor in 6/6 shots) + the HOST (explainer,
// enters S2). Front-facing billboards (yawed toward the camera); the bridge's
// side-view marching machinery is not needed here.
// D9 rules applied: tilt/headTilt in DEGREES (0.55 = ~0, never repeat the D9 bug);
// gesture hands >=60u outside the silhouette + drawn AFTER the head (toon.ts
// already does this for reach/cup/point/palm); explicit physical contact
// (host's reach hand lands ON the padlock in S5 — verified by the NDC probe);
// expression changes land 0-3 f before the word onset (LEAD); blinks 0.5-2.3 s.
// Movements (D9: >=15 distinct across the video): eater — spoon raise, spoon
// lower, chew bob, lean 8 deg, lean 12 deg, reach for more, sheepish head roll,
// shock double-take, slow chew, satisfied nod (10); host — cup ear, point at
// gauge, point at plates, reach onto the lock, wave, lean-in, head rolls (7).
// Total 17. No text anywhere — the story is VO + visuals + karaoke only.
import * as THREE from "three";
import { Pen, bodyFront, fxBurst, fxContact, Outfit, Expr, FrontOpts } from "../bridge/toon";
import { Pool, Actor, Fx, type Place, type FxPlace, type Stage, type CamInfo } from "../bridge/cast";
import { FPS, SHOTS } from "./story";

export { Pool, Actor, Fx };
export type { Place, FxPlace, Stage, CamInfo };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const CONTACT: [number, number, number] = [0.2, 0.21, 0.33];

/** the fast eater: orange hoodie, dark hair, adult build */
const EATER: Outfit = { jacket: "#c96a3b", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#2a201a", skin: "#f5c9a0" };
/** the host/explainer: green jacket, white cap */
const HOST: Outfit = { jacket: "#2f6a43", pants: "#3b3f52", boots: "#4a3426", hat: "cap", cap: "#f5f0e6", skin: "#ffe2c2" };

const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, fo: FrontOpts, scale = 1): Place => {
  const tmp = new THREE.Vector3();
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const f2: FrontOpts = { ...fo, seed: seedOf(who.i) };
  return {
    key: `F|${who.okey}|${fkey(f2)}`, x, y, z, scale,
    yaw: Math.atan2(cam.pos.x - x, cam.pos.z - z),
    draw: (p: Pen) => bodyFront(p, who.o, f2),
    size: [w, h, k],
  };
};

// ---------------- life: blinks (bridge/cast.ts pattern, no per-shot swaps) ----------------
/** reference expression and action changes land 0-3 f before the word onset */
const LEAD = 2 / FPS;
/** eyelid 0 open .. 1 shut. Gaps 0.5-2.3 s, 4-frame blink half / shut / shut / half */
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13)); // next blink 0.5-2.3 s later
  }
  return 0;
};

const blob = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  const cc = hexOf(CONTACT, 1);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p: Pen) => fxContact(p, cc), x, y: y + 0.022, z, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot: 0 });
};

// ---------------- staging ----------------
// Anchors (story.ts): eater seated far side (0.3, 0, -0.95); host S2-S4
// (-1.6, 0, 0.3), S5 (0.57, 0, 0.2) — reach hand lands ON the padlock at
// (0.9, 0.76, 0.2) — S6 (1.2, 0, 0.3).
// Word-onset times (lines_makan_cepat.json + words_est): L1 "otakmu" 2.90 s;
// L2 "sinyal kenyang" 8.2 s; L3 "tambah lagi" 10.6 s, "perutmu" 12.2 s;
// L4 "tiga kali" 15.85 s; L5 "resistensi insulin" 21.4 s; L6 "FAKTA" 26.3 s.

/** everyone with a face in shot `id` at time t (t = seconds within the video) */
export const makanCepatStage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const put = (who: Who, x: number, y: number, z: number, fo: FrontOpts, scale = 1, yBob = 0) => {
    out.places.push(person(cam, who, x, y + yBob, z, fo, scale));
    blob(out, x, y, z, scale);
  };
  // ---- the eater (protagonist, 6/6 shots) ----
  // Eating cycle: spoon raised (drink) <-> spoon lowered (held out). Period
  // 0.9 s in S1 (fast shovelling), 1.6 s in S6 (slow, satisfied chewing).
  const eatCycle = (period: number) => ((t / period) % 1) < 0.45;
  const chewBob = (period: number, amp: number) => amp * Math.sin((2 * Math.PI * t) / period);
  switch (id) {
    case 1: { // hook: MENYUAP cepat — spoon flying, laughing at the paradox
      const up = eatCycle(0.9);
      const punch = t > 2.9 - LEAD; // "otakmu telat sadar"
      put({ i: 11, o: EATER, okey: "eater" }, 0.3, 0, -0.95,
        { mode: "sit", expr: up ? (punch ? "laugh" : "lick") : (punch ? "laugh" : "grin"),
          prop: "spoon", drink: up, tilt: 8, blink: lidAt(t, 11) },
        1, chewBob(0.9, 0.02));
      break;
    }
    case 2: { // setting: MENUNGGU sinyal — spoon paused mid-air, nervous
      const reveal = t > 8.2 - LEAD; // "sinyal kenyang belum sampai"
      put({ i: 11, o: EATER, okey: "eater" }, 0.3, 0, -0.95,
        { mode: "sit", expr: reveal ? "shock" : "nervous", prop: "spoon",
          tilt: 4, headTilt: 6, look: -1, blink: lidAt(t, 11) });
      // host enters: MENDENGARKAN perut (cup ear toward the eater)
      put({ i: 12, o: HOST, okey: "host" }, -1.6, 0, 0.3,
        { mode: "stand", expr: "neutral", cup: true, headTilt: 10, blink: lidAt(t, 12) });
      break;
    }
    case 3: { // escalation: MENAMBAH — reach for more, then spoon again
      const adding = t < 12.2 - LEAD; // "tambah lagi dan lagi"
      const up = eatCycle(0.9);
      put({ i: 11, o: EATER, okey: "eater" }, 0.3, 0, -0.95,
        adding
          ? { mode: "sit", expr: "grin", reach: true, tilt: 12, headTilt: 4, blink: lidAt(t, 11) }
          : { mode: "sit", expr: "grin", prop: "spoon", drink: up, tilt: 12, blink: lidAt(t, 11) },
        1, adding ? 0 : chewBob(0.9, 0.02));
      // host: MENUNJUK the gauge (still low while the plate refills)
      put({ i: 12, o: HOST, okey: "host" }, -1.6, 0, 0.3,
        { mode: "stand", expr: adding ? "stern" : "smile", point: true, blink: lidAt(t, 12) });
      // plate clatter burst at the "tambah lagi" beat (t ~10.5, kick frame)
      if (t >= 10.5 && t < 10.5 + 5 / FPS) {
        const u = (t - 10.5) / (5 / FPS);
        out.fx.push({ key: `burst${q(u, 30)}`, cw: 500, ch: 500, draw: (p: Pen) => fxBurst(p, q(u, 30)), x: -0.6, y: 0.85, z: -0.2, w: 0.35, h: 0.35 });
      }
      break;
    }
    case 4: { // fact pair: MALU — caught mid-bite, three empty plates
      const caught = t >= 15.85 - LEAD && t < 16.6; // "tiga kali" double-take
      put({ i: 11, o: EATER, okey: "eater" }, 0.3, 0, -0.95,
        { mode: "sit", expr: caught ? "shock" : "nervous", prop: "spoon",
          tilt: 2, headTilt: 12, look: -1, blink: lidAt(t, 11) });
      // host: MENUNJUK the three plates, laughing at the stat
      put({ i: 12, o: HOST, okey: "host" }, -1.6, 0, 0.3,
        { mode: "stand", expr: caught ? "laugh" : "grin", point: true, headTilt: 4, blink: lidAt(t, 12) });
      break;
    }
    case 5: { // explanation: MENDENGARKAN — the scary word lands
      const scary = t > 21.4 - LEAD; // "resistensi insulin"
      put({ i: 11, o: EATER, okey: "eater" }, 0.3, 0, -0.95,
        { mode: "sit", expr: scary ? "shock" : "neutral", tilt: 0, headTilt: -6, blink: lidAt(t, 11) });
      // host: hand ON the padlock (explicit contact, D9) — the key that no
      // longer turns. Reach hand lands at (0.9, ~0.88, 0.2): the lock top.
      put({ i: 12, o: HOST, okey: "host" }, 0.57, 0, 0.2,
        { mode: "stand", expr: scary ? "shock" : "stern", reach: true, tilt: 6, headTilt: 6, blink: lidAt(t, 12) });
      break;
    }
    case 6: { // verdict: PUAS — slow chewing, satisfied, waving goodbye
      const up = eatCycle(1.6);
      const verdict = t > 26.3 - LEAD; // "FAKTA"
      put({ i: 11, o: EATER, okey: "eater" }, 0.3, 0, -0.95,
        { mode: "sit", expr: up ? "lick" : (verdict ? "smile_closed" : "relief"),
          prop: "spoon", drink: up, tilt: 3, headTilt: -4 + 3 * Math.sin(t * Math.PI), blink: lidAt(t, 11) },
        1, chewBob(1.6, 0.012));
      put({ i: 12, o: HOST, okey: "host" }, 1.2, 0, 0.3,
        { mode: "stand", expr: verdict ? "smile_closed" : "relief",
          wave: 0.5 + 0.5 * Math.sin(t * 8), headTilt: -4, blink: lidAt(t, 12) });
      // the green check pops with a soft burst at the verdict (t = 22.95)
      if (t >= 22.95 && t < 22.95 + 5 / FPS) {
        const u = (t - 22.95) / (5 / FPS);
        out.fx.push({ key: `burst${q(u, 30)}`, cw: 500, ch: 500, draw: (p: Pen) => fxBurst(p, q(u, 30)), x: 0, y: 1.15, z: -0.1, w: 0.6, h: 0.6 });
      }
      break;
    }
    default: break;
  }
  return out;
};
export { FPS, SHOTS };
