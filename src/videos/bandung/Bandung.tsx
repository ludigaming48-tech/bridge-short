// "Bandung Lautan Api: Dia Membakar Rumahnya Sendiri?" (video #8 v2,
// NASKAH-08-BANDUNG-V2.md): our original 67 s short in the
// flat-characters-in-a-3D-toon-world style (same look as BridgeShort).
// Story-first: Pak Darma the shopkeeper (TOKOH FIKSI) carries the short —
// close-ups in shots 1/5/6/9, shot 9 a callback to shot 1 (same framing,
// now calm). One three.js world (world.ts) posed per frame from the story
// timeline (story.ts). Shot boundaries are Edge v2 Whisper (terverifikasi
// Fase 1, 5 Des 2026) — retime ke Tigor = edit SHOT_STARTS_S in story.ts
// saat VO Tigor + Whisper datang (fase audio).
// Post chain (same as BridgeShort): InkPass -> lens blur pre + main (thin-lens DOF
// per shot from dofAt) -> [bloom (emissive only) + NEUTRAL tone mapping + colour
// grade] (one merged EffectPass), MSAA 4. No text/caption/label anywhere in the
// 3D world. Watermark "INK THE ARCHIVE" is a DOM overlay (top-right, every
// frame) — captions are burned at mux, not in the composition.
// NO fx.ink.dispose() cleanup (commit 8140757): primitives use dispose={null}
// and no useEffect disposes them — that crashed on crossfade unmount.
import React, { useEffect, useMemo, useState, type ReactElement } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { BandungWorld, loadKit } from "./world";
import { InkPass, noInkFallback } from "../bridge/ink";
import { LensBlur, GrainEffect } from "../bridge/lensblur";
import { GradeEffect, gradeOf, type GradeParams, type GradeLight } from "../bridge/grade";
import { Kit } from "../bridge/build";
import { TOTAL, SHOTS, layersAt, dofAt } from "./story";

export const BANDUNG_FRAMES = TOTAL;

// ---- rev6 GRADE re-fit (LOKAL #8 — shared grade.ts/lights.ts TIDAK disentuh).
// R3 gate: jreng mode GELAP + KONTRAS RENDAH (lum_mean ≥120: 7/25,
// P5–P95 ≥180: 6/25). GRADE_DAY ~0,65 di brief = nilai KOMENTAR lama
// (GRADE_STRENGTH kini 1) — re-fit NYATA: angkat mid-curve (DAY2 0,60→0,68,
// GOLDEN2 0,54→0,62 — bayangan tetap ditekan, tengah naik) + sat tengah
// (DAY2 1,05→1,12, GOLDEN2 1,12→1,18). Target: lum_mean ≥120 & P5–P95 ≥180
// di stills uji. Bila stills uji masih gelap → naikkan lagi (bukan asumsi).
const P8_DAY: GradeParams = {
  ky: [0, 0.08, 0.26, 0.74, 0.9, 0.97, 1], // rev7 (R4: lum_mean macet 7/25 — GRADE rev6 menaikkan colorful tapi tidak menyentuh luminansi; mid 0,68→0,74 + high 0,87→0,90 — angkat luminansi mid/high, bukan saturasi).
  sat: [1.0, 1.12, 1.05],
  tintS: [-0.01, 0.002], tintM: [0, 0], tintH: [0, 0],
  vig: [0.12, 0.45],
};
const P8_GOLDEN: GradeParams = {
  ky: [0, 0.07, 0.24, 0.7, 0.88, 0.96, 1], // rev7: mid 0,62→0,70 + high 0,84→0,88 (dusk/golden juga gelap — f50 76,7, f547 99,2).
  sat: [1.0, 1.18, 1.2],
  tintS: [-0.01, 0.004], tintM: [-0.006, 0.002], tintH: [-0.012, 0.006],
  vig: [0.2, 0.4],
};
const P8_GRADES: Record<"day" | "golden", GradeParams> = { day: P8_DAY, golden: P8_GOLDEN };
/** Lokal #8 — pemetaan light→preset sama seperti gradeOf bersama
 *  (dusk/indoor → golden, night/storm → day), preset + amount lokal. */
const gradeForP8 = (fx: GradeEffect, light: GradeLight) => {
  const g = gradeOf(light);
  const tag = fx as unknown as { _light?: string };
  if (tag._light !== g) { fx.set(P8_GRADES[g]); tag._light = g; }
  fx.amount = 1;
};

type PostToggles = { ink: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; grain: boolean };
const toggles = (): PostToggles => ({ ink: true, lens: true, pre: true, bloom: true, grade: true, grain: false, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("bandung kit"));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

const Inner: React.FC<{ id: number; kit: Kit }> = ({ id, kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new BandungWorld(kit), [kit]);
  const target = useMemo(() => new THREE.Vector3(), []);
  const on = useMemo(toggles, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(P8_DAY, 1),
    grain: new GrainEffect({ amount: 0.025, cellPx: 1.5 }),
  }), [camera, scene]);
  const post = useMemo(() => {
    const effects: ReactElement[] = [];
    if (on.ink) effects.push(<primitive key="ink" object={fx.ink} dispose={null} />);
    if (on.lens && on.pre) effects.push(<primitive key="pre" object={fx.lens.pre} dispose={null} />);
    if (on.lens) effects.push(<primitive key="lens" object={fx.lens.main} dispose={null} />);
    if (on.bloom) effects.push(<primitive key="bloom" object={fx.bloom} dispose={null} />);
    effects.push(<primitive key="tone" object={fx.tone} dispose={null} />);
    if (on.grade) effects.push(<primitive key="grade" object={fx.grade} dispose={null} />);
    if (on.grain) effects.push(<primitive key="grain" object={fx.grain} dispose={null} />);
    return <EffectComposer multisampling={4}>{effects}</EffectComposer>;
  }, [fx, on]);
  const cam = camera as THREE.PerspectiveCamera;
  target.copy(world.update(id, f, cam, scene));
  noInkFallback(world.root);
  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus(f)); else fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = d.cInf;
  gradeForP8(fx.grade, SHOTS[id - 1].light);
  fx.grain.seed = f;
  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
const ShotView: React.FC<{ id: number; kit: Kit; alpha: number }> = ({ id, kit, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.2, far: 1500 }}>
      <Inner id={id} kit={kit} />
    </ThreeCanvas>
  </AbsoluteFill>
);

export const BandungShort: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  if (!kit) return null;
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
      {/* watermark (uji v2): small, white semi-transparent, every frame, top-right */}
      <div style={{
        position: "absolute", top: 44, right: 44, zIndex: 10, pointerEvents: "none",
        color: "rgba(255,255,255,0.55)", fontFamily: "Arial, Helvetica, sans-serif",
        fontSize: 26, fontWeight: 700, letterSpacing: 4,
      }}>INK THE ARCHIVE</div>
    </AbsoluteFill>
  );
};
