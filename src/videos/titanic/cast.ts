// Titanic cast v2 (NASKAH-07-TITANIC-V2.md): flat 2D characters in the 3D
// Atlantic, reusing the bridge drawing kit (toon.ts) and sprite pool
// (bridge cast.ts Pool/Actor/Fx). Characters are front-facing billboards
// (yawed toward the camera). The lookout anchors shots 1 + 4 (close-up hook,
// then pointing at the berg), passengers wave from the Southampton quay,
// the radio operator works the key, survivors stand in the lifeboats and on
// Carpathia's deck. P7 F1: gestures use the kit's K-interpolations
// (pointK/shieldK/reachK/waveK) so arms RISE during the shot (A1) — never a
// static raised arm; expressions change mid-shot (A2, pattern
// `pk > 0.5 ? "shock" : "neutral"` from Pompeii/Majapahit).
import * as THREE from "three";
import { Pen, bodyFront, townsfolk, KID, fxContact, fxSplash, fxBurst, Outfit, Expr, FrontOpts } from "../bridge/toon";
import { Pool, Actor, Fx, type Place, type FxPlace, type Stage, type CamInfo } from "../bridge/cast";
import { FPS, SHOTS, boatDriftAt, listAt, rocketAt } from "./story";

export { Pool, Actor, Fx };
export type { Place, FxPlace, Stage, CamInfo };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
// Carpathia's deck in world coords: the ship (rotation.y 0.5) sails away in
// shot 10 (62.12-67.5 s) — the same position formula as world.ts, so people
// stay ON the deck. (lx, lz) = spot on the deck in the ship's local frame.
const carpathiaAt = (t: number): [number, number] => {
  const u = smooth(Math.max(0, t - 62.12) / 5.38);
  return [-36 - 10 * u, -6 - 4 * u];
};
const onCarpathia = (t: number, lx: number, lz: number): [number, number] => {
  const [cx, cz] = carpathiaAt(t);
  const c = Math.cos(0.5), s = Math.sin(0.5);
  return [cx + lx * c + lz * s, cz - lx * s + lz * c];
};
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const CONTACT: [number, number, number] = [0.2, 0.21, 0.33];

const FOLK = [0, 1, 2, 3, 4, 5].map((v) => (v % 2 ? townsfolk(v) : { ...townsfolk(v), hat: "cap" as const, cap: "#d9a441" }));
const PASSENGER = [FOLK[0], FOLK[1], FOLK[2], FOLK[3]]; // Edwardian passengers, civilian clothes
const OFFICER = { ...townsfolk(1), hat: "cap" as const, cap: "#f5f0e6" }; // white cap
const LOOKOUT = { ...townsfolk(2), hat: "cap" as const, cap: "#3d414c" };
const OPERATOR = { ...townsfolk(3), hat: "cap" as const, cap: "#3d414c" }; // radio operator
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
const blob = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  const cc = hexOf(CONTACT, 1);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p: Pen) => fxContact(p, cc), x, y: y + 0.022, z, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot: 0 });
};

/** everyone with a face in shot `id` at time t (t = seconds within the video) */
export const titanicStage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const f = Math.round(t * FPS);
  const put = (who: Who, x: number, y: number, z: number, fo: FrontOpts, scale = 1) => {
    out.places.push(person(cam, who, x, y, z, fo, scale));
    blob(out, x, y, z, scale);
  };
  // no contact blob: for people standing in a lifeboat or in the crow's nest,
  // a flat ground blob would float in mid-air
  const putAir = (who: Who, x: number, y: number, z: number, fo: FrontOpts, scale = 1) => {
    out.places.push(person(cam, who, x, y, z, fo, scale));
  };
  // the mast-top rides the ship's roll: rotate the nest position by listAt
  const nestPos = (t: number): [number, number, number] => {
    const a = (listAt(t) * Math.PI) / 180;
    return [27, 21.5 * Math.cos(a), 21.5 * Math.sin(a)];
  };
  switch (id) {
    case 1: { // HOOK (BARU v2): the young lookout close-up in the crow's nest,
      // eyes wide (shock) at the black sea + moon; camera pushes in on him.
      // P7 F1 (A1/A2): S1a neutral, staring; S1b the hand RISES to shade his
      // eyes (shieldK 0->1, f76-121) and the expression flips neutral->shock
      // as he spots something. START (arm down, neutral) -> END (arm at
      // forehead, shocked). v2 had shock + headTilt constant = pose frozen.
      const sk = smooth(clamp01((f - 76) / 45));
      const [nx, ny, nz] = nestPos(t);
      putAir({ i: 51, o: LOOKOUT, okey: "look" }, nx, ny, nz, { mode: "stand", expr: sk > 0.5 ? "shock" : "neutral", headTilt: -0.2 + 0.2 * sk, shield: true, shieldK: sk });
      break;
    }
    case 2: { // Southampton: passengers wave from the quay as the ship leaves
      // P7 F1 (A2): passenger-0 grin -> laugh halfway through S2b (departure
      // is joyful — P6 is not violated, no tragedy has happened yet).
      const u2 = clamp01((f - 258) / 50);
      put({ i: 21, o: PASSENGER[0], okey: "p0" }, 2, 1.2, 15, { mode: "stand", expr: u2 > 0.5 ? "laugh" : "grin", wave: 0.5 + 0.5 * Math.sin(t * 8) });
      put({ i: 22, o: PASSENGER[1], okey: "p1" }, 6, 1.2, 16, { mode: "stand", expr: "laugh", wave: 0.5 + 0.5 * Math.sin(t * 8 + 1) });
      put({ i: 23, o: KID, okey: "kid" }, 9, 1.2, 15, { mode: "stand", expr: "laugh", wave: 0.5 + 0.5 * Math.sin(t * 8 + 2) }, 0.72);
      put({ i: 24, o: PASSENGER[3], okey: "p3" }, 12, 1.2, 16, { mode: "stand", expr: "smile", wave: 0.5 + 0.5 * Math.sin(t * 8 + 3) });
      break;
    }
    case 3: { // radio room (first half of the shot only; ice field after):
      // the operator at the key, taking down ice warnings.
      // P7 F1 (H4, A1/A2): the arms PULSE on the telegraph key in sync with
      // the 3 telegraph SFX clicks (12.35/13.15/13.85 s) — reachK 0->1->0 per
      // click (the lever in world.ts taps in sync). Expression stern ->
      // nervous as the warnings pile up. v2: hands totally still, static key.
      if (t < 14.53) {
        let rk = 0;
        for (const tc of [12.35, 13.15, 13.85]) { const d = Math.abs(t - tc); if (d < 0.22) rk = Math.max(rk, 1 - d / 0.22); }
        put({ i: 41, o: OPERATOR, okey: "op" }, -0.5, 0, -1.7, { mode: "stand", expr: t > 13.5 ? "nervous" : "stern", headTilt: -0.15, reach: true, reachK: rk });
      }
      break;
    }
    case 4: { // the lookout in the crow's nest, POINTING at the berg.
      // P7 F1 (H2, A1/A2): `point` + `pointK` 0->1 (arm RISES f524-584) +
      // neutral -> shock halfway up + head tilts back. Pattern from Pompeii
      // v3 S5a. v2 used `wave: 1` (a wave, no pointing finger, arm already
      // raised in frame one — A1 failed); the "no pointing prop" comment was
      // stale — `point` exists in the kit since D8.
      const [nx, ny, nz] = nestPos(t);
      const pk = smooth(clamp01((f - 524) / 60));
      putAir({ i: 51, o: LOOKOUT, okey: "look" }, nx, ny, nz, { mode: "stand", expr: pk > 0.5 ? "shock" : "neutral", headTilt: -0.2 - 0.15 * pk, point: true, pointK: pk });
      // P7 F1 (H3): splash at the bow waterline on impact (t 22.1-23.5)
      const u4 = clamp01((t - 22.1) / 1.4);
      if (u4 > 0 && u4 < 1) {
        out.fx.push({ key: `splash4|${q(u4, 30)}`, cw: 800, ch: 800, draw: (p: Pen) => fxSplash(p, q(u4, 30)), x: 24, y: 2.6, z: -6, w: 7, h: 7 });
      }
      break;
    }
    case 5: break; // cutaway: the compartments alone, no people
    case 6: { // lifeboats: survivors in three of the boats, staring back at
      // the sinking ship (which IS visible in S6 now — world.ts shipVisible
      // includes id 6; v2 hid it, so they stared at nothing — P13a).
      // P7 F1 (A1/A2, H6): the nearest survivor POINTS at the ship (pointK
      // rises f945-1005) + shock -> sad; the others are sad, heads turned to
      // the ship. No cheerful waving here — tragic tone (P6).
      const drift = boatDriftAt(t);
      const u6 = smooth(clamp01((f - 945) / 60));
      putAir({ i: 71, o: FOLK[2], okey: "f2" }, -12 - drift * 0.7, 0.15, 6 + drift * 0.25, { mode: "stand", expr: "sad", headTilt: -0.15 });
      putAir({ i: 72, o: FOLK[5], okey: "f5" }, 4 - drift * 0.7, 0.15, 10 + drift * 0.25, { mode: "stand", expr: u6 > 0.5 ? "sad" : "shock", point: true, pointK: u6, headTilt: -0.1 * u6 });
      putAir({ i: 73, o: KID, okey: "kid" }, -4 - drift * 0.7, 0.15, -2 + drift * 0.25, { mode: "stand", expr: u6 > 0.5 ? "sad" : "nervous" }, 0.72);
      break;
    }
    case 7: { // the sinking: survivors in the foreground boats watch the ship
      // break (H11 — v2 had ZERO people in S7 while the VO counts 1,500 dead
      // + 700 saved). Same three as S6, drifted further out.
      const drift7 = boatDriftAt(t);
      putAir({ i: 71, o: FOLK[2], okey: "f2" }, -12 - drift7 * 0.7, 0.15, 6 + drift7 * 0.25, { mode: "stand", expr: "sad", point: true, pointK: 1 });
      putAir({ i: 72, o: FOLK[5], okey: "f5" }, 4 - drift7 * 0.7, 0.15, 10 + drift7 * 0.25, { mode: "stand", expr: "sad" });
      // P7 F1 (H3): splashes where the bow plunges (t 39.1-40.6)
      const u7 = clamp01((t - 39.1) / 1.5);
      if (u7 > 0 && u7 < 1) {
        for (const [x, z] of [[8, 2], [24, -2]] as const)
          out.fx.push({ key: `splash7|${x}|${q(u7, 30)}`, cw: 800, ch: 800, draw: (p: Pen) => fxSplash(p, q(u7, 30)), x, y: 3, z, w: 8, h: 8 });
      }
      // P7 F1 (H12): burst flash when the distress rocket bursts (t 41.1-42.4)
      const rk7 = rocketAt(t);
      if (rk7.burst > 0.05) {
        const ub = clamp01((t - 41.1) / 1.3);
        out.fx.push({ key: `burst7|${q(ub, 30)}`, cw: 500, ch: 500, draw: (p: Pen) => fxBurst(p, q(ub, 30), "#ff6a3a"), x: 6, y: rk7.y, z: 4, w: 6, h: 6 });
      }
      break;
    }
    case 8: break; // spillover diagram: the cutaway alone, no people
    case 9: break; // the wreck: no people, only the submersible's light
    case 10: { // sunrise close: a waving kid + survivors on Carpathia's deck (CTA, no text)
      // P7 R2: ketiganya PINDAH ke dek haluan (lokal x 18-20) — posisi v2/F1
      // (12,1)/(8,-2)/(-12,1) berada DI DALAM kotak deck2 (y 7,35..9,85),
      // jadi terkubur superstruktur dan TAK PERNAH terlihat di f1870/f1950/
      // f2020. Dek haluan (x 16..22) adalah satu-satunya dek terbuka; look
      // S10 digeser -38→-30 agar mereka masuk frame S10b.
      // P7 F1 (P6): relief, not celebration — the kid waves with `relief`
      // (not `laugh`), the adults are `smile_closed`/`relief` (v2 `smile`/
      // `grin` read as celebrating 1,500 deaths). Silent outro, no CTA.
      const [x1, z1] = onCarpathia(t, 20, 1);
      const [x2, z2] = onCarpathia(t, 18, -2);
      const [x3, z3] = onCarpathia(t, 19, 2.5);
      put({ i: 101, o: KID, okey: "kid" }, x1, 7.45, z1, { mode: "stand", expr: "relief", wave: 0.5 + 0.5 * Math.sin(t * 8) }, 0.72);
      put({ i: 102, o: FOLK[2], okey: "f2" }, x2, 7.45, z2, { mode: "stand", expr: "smile_closed" });
      put({ i: 103, o: OFFICER, okey: "off" }, x3, 7.45, z3, { mode: "stand", expr: "relief" });
      break;
    }
    default: break;
  }
  return out;
};
export { FPS, SHOTS };
