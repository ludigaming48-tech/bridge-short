// character_actions.d.ts — type declarations for the character action library
// (character_actions.js, pure JS, no deps; L 14:35). The .js is the implementation;
// this file only types it so TypeScript (no allowJs) can import it.
export type Pose = Record<string, number> & { worldX: number };
export interface CharacterOpts {
  seed?: number;
  legLen?: number;
}
export declare class Character {
  constructor(opts?: CharacterOpts);
  seed: number;
  legLen: number;
  t: number;
  worldX: number;
  onEvent: ((e: any, c: Character) => void) | null;
  lockGround: boolean;
  play(name: string, o?: Record<string, any>): this;
  stopLoops(): this;
  speak(env: number[], fps?: number, t0?: number): this;
  update(dt: number): this;
  pose(raw?: boolean): Pose;
}
export declare const ACTIONS: Record<string, (o?: Record<string, any>) => any>;
export declare const CH: string[];
export declare const REST: Record<string, number>;
export declare const LIMITS: Record<string, [number, number]>;
export declare function limitOf(ch: string): [number, number] | null;
export declare function absv(add: any, ch: any, k: string, v: number, f: number): void;
export declare function addv(add: any, k: string, v: number, f: number): void;
export declare function rest(o?: Record<string, number>): Record<string, number>;
export declare const PRESET: Record<string, any>;
export declare const ease: {
  inOut: (t: number) => number;
  out: (t: number) => number;
  in: (t: number) => number;
};
export declare function noise1(t: number, seed?: number): number;
export declare class Particles {
  constructor(seed?: number);
  emit(kind: string, x: number, y: number, i?: number): void;
  update(dt: number): void;
  list(): Array<{ kind: string; x: number; y: number; size: number; alpha: number }>;
}
export declare class CameraRig {
  trauma: number;
  t: number;
  zoom: number;
  shake(a?: number): void;
  punchIn(z?: number): void;
  whipPan(): void;
  update(dt: number): void;
  offset(): { x: number; y: number; roll: number; zoom: number; blur: number };
}
export declare function wire(
  char: Character,
  particles: Particles,
  camera: CameraRig,
  hooks?: Record<string, any>,
): void;
export declare function analyzeTrack(
  track: Pose[],
  fps?: number,
  eps?: number,
): { maxHoldSec: number; mouthShapes: number };
