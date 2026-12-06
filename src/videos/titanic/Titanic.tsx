// "Titanic: Kapal yang 'Tidak Bisa Tenggelam'": our original 67 s short in the
// flat-characters-in-a-3D-toon-world style (same look as BridgeShort).
// v2 (NASKAH-07-TITANIC-V2.md): story-first — young lookout in the crow's nest
// (hook close-up), Southampton, radio + ice field, collision, compartment
// cutaway (5 flooded), lifeboats, break + sink, spillover diagram = dunia,
// wreck, sunrise + Carpathia. Shot boundaries ESTIMASI proporsional (see
// story.ts) until words-titanic-v2.json (Whisper atas VO Edge) lands.
// One three.js world (world.ts) posed per frame from the story timeline (story.ts).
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
import { TitanicWorld, loadKit } from "./world";
import { InkPass, noInkFallback } from "../bridge/ink";
import { LensBlur, GrainEffect } from "../bridge/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "../bridge/grade";
import { Kit } from "../bridge/build";
import { TOTAL, SHOTS, layersAt, dofAt, lightAt } from "./story";

export const TITANIC_FRAMES = TOTAL;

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
  const [handle] = useState(() => delayRender("titanic kit"));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

const Inner: React.FC<{ id: number; kit: Kit }> = ({ id, kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new TitanicWorld(kit), [kit]);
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
  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus(f)); else fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = d.cInf;
  gradeFor(fx.grade, lightAt(id, f) === "golden" ? "golden" : "day"); // v3: grade follows the sub-shot preset (night/storm/dusk/indoor all use the day grade — GRADES only has day/golden)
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

export const TitanicShort: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  // v3 overlay labels (P7/P21, kotak krem gaya Katanya): satu label per beat,
  // maks ~4 dtk, hilang saat beat berganti. Jendela frame (Tigor):
  // "02.20" f1310-1417 (S7a, penanda waktu P24) · "1.500 TEWAS" f1481-1560 ·
  // "700 SELAMAT" f1560-1642 (S7c) · "1 DEK TERLALU PENDEK" f2194-2235 (S8b).
  // P7 FIX1 (R1 verdict §8.3): "02.20" LAMA berakhir f1428 — 10f KE DALAM
  // break (BREAK_T f1418). Akhiri f1417 (S3D-3: nothing new sebelum cut).
  const lbl = (() => {
    for (const [a, b, s] of [[1310, 1417, "02.20"], [1481, 1560, "1.500 TEWAS"], [1560, 1642, "700 SELAMAT"], [2194, 2235, "1 DEK TERLALU PENDEK"]] as const)
      if (f >= a && f < b) return s;
    return null;
  })();
  if (!kit) return null;
  return (
    <AbsoluteFill style={{ background: "#0b1a2e" }}>
      {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
      {/* watermark (uji v2): small, white semi-transparent, every frame, top-right */}
      <div style={{
        position: "absolute", top: 44, right: 44, zIndex: 10, pointerEvents: "none",
        color: "rgba(255,255,255,0.55)", fontFamily: "Arial, Helvetica, sans-serif",
        fontSize: 26, fontWeight: 700, letterSpacing: 4,
      }}>INK THE ARCHIVE</div>
      {lbl ? (
        <div style={{
          position: "absolute", left: "50%", bottom: 420, transform: "translateX(-50%)", zIndex: 10, pointerEvents: "none",
          background: "rgba(232,220,192,0.95)", color: "#2a2018", fontFamily: "Arial, Helvetica, sans-serif",
          fontSize: 44, fontWeight: 800, letterSpacing: 2, padding: "14px 28px", borderRadius: 10, whiteSpace: "nowrap",
        }}>{lbl}</div>
      ) : null}
    </AbsoluteFill>
  );
};
