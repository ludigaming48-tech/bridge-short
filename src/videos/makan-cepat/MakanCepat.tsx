// "Makan Terlalu Cepat Bikin Gemuk? MITOS atau FAKTA!": pilot #71 (INK & ILLUSION
// 3D remake) — flat characters in a 3D dining-room world (same look as PisaShort).
// One three.js world (world.ts) posed per frame from the story timeline (story.ts).
// Post chain (same as BridgeShort, with KOREKSI 1): InkPass -> [NO lens blur:
// DOF OFF TOTAL, cInf 0 everywhere, lens:false] -> [bloom (emissive only) +
// NEUTRAL tone mapping + colour grade] (one merged EffectPass), MSAA 4.
// Grain ON + bloom threshold 0.85 (rulebook B12). No text/caption/label anywhere
// in the video — the story is VO + visuals only (karaoke + disclaimer are
// burned in at mux time, not rendered here). NO fx.ink.dispose() cleanup
// (commit 8140757): primitives use dispose={null} and no useEffect disposes them.
import React, { useEffect, useMemo, useState, type ReactElement } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { MakanCepatWorld, loadKit } from "./world";
import { InkPass, noInkFallback } from "../bridge/ink";
import { LensBlur, GrainEffect } from "../bridge/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "../bridge/grade";
import { Kit } from "../bridge/build";
import { TOTAL, FLASH_AT, SHOTS, layersAt, dofAt } from "./story";

export const MAKAN_CEPAT_FRAMES = TOTAL;

/** KOREKSI 1 (perintah L 3 Des): DOF OFF + BLUR OFF total — lens:false, so no
 *  LensBlur passes are in the effect chain at all (cInf is 0 in every DOF
 *  entry as well). Grain ON per rulebook B12. */
type PostToggles = { ink: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; grain: boolean };
const toggles = (): PostToggles => ({ ink: true, lens: false, pre: true, bloom: true, grade: true, grain: true, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

/** Bloom for emissive sources only. Threshold 0.85 per rulebook B12 (Bridge/Pisa
 *  use 1.0). Its MIP chain always starts at 540x960 (half of 1080x1920),
 *  whatever the output size, so the glow keeps the same size relative to the
 *  frame at 540, 1080 and 1440 widths. */
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 0.85, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("makan-cepat kit"));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

const Inner: React.FC<{ id: number; kit: Kit }> = ({ id, kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new MakanCepatWorld(kit), [kit]);
  const target = useMemo(() => new THREE.Vector3(), []);
  const on = useMemo(toggles, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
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
  // thin-lens focus (unused while the lens is off — cInf is 0 everywhere)
  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus(f)); else fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = d.cInf;
  gradeFor(fx.grade, SHOTS[id - 1].light);
  fx.grain.seed = f; // deterministic per frame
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

export const MakanCepatShort: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  if (!kit) return null;
  const flash = f >= FLASH_AT && f < FLASH_AT + 4 ? [1, 0.75, 0.45, 0.2][f - FLASH_AT] : 0;
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
    </AbsoluteFill>
  );
};
