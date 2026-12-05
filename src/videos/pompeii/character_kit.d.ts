// character_kit.d.ts — type declarations for the new acting library
// (character_kit.js, pure JS, no deps; L 17:07). The .js is the implementation;
// this file only types it so TypeScript (no allowJs) can import it.
// Only the surface the R5 driver / QA scripts use is typed; the rest is `any`.
export interface CharacterOpts {
  name?: string;
  seed?: number;
  x?: number;
  facing?: number;
  style?: string;
  noIdle?: boolean;
}
export interface Face {
  eye: number; brow: number; slope: number; mouth: number; smile: number;
  px: number; py: number; shape: string; turn: number; nod: number;
}
export interface FrameAng {
  lean: number; chest: number; head: number; nod: number; turn: number;
  shL: number; elL: number; shR: number; elR: number; crouch: number;
  rx: number; bodyRot: number;
}
export interface KitFrame {
  t: number; name: string; x: number; facing: number; emotion: string;
  face: Face; pel: any; mid: any; chest: any; neck: any; head: any;
  headRot: number; legs: any[]; arms: any[]; feet: any[];
  ang: FrameAng; act: string; speed: number; scale: number;
}
export interface ReactEvent { t: number; type: string; dir?: number; x?: number; }
export declare class Character {
  constructor(opts?: CharacterOpts);
  name: string; seed: number; x: number; facing: number; t: number;
  act: string | null; loop: string | null; speed: number;
  gait: { mode: string; step: number; phase: number; stepLen: number; stepFreq: number };
  emote(emotion: string, o?: Record<string, any>): this;
  play(name: string, o?: Record<string, any>): this;
  say(words: Array<{ w: string; t0: number; t1: number; emph?: boolean }>, o?: Record<string, any>): this;
  walkTo(x: number, o?: Record<string, any>): this;
  turnTo(dir: number): this;
  lookTo(p: any): this;
  stop(): this;
  update(dt: number): this;
  frame(): KitFrame;
}
export declare function reactTo(ch: Character, ev: ReactEvent, o?: Record<string, any>): number;
export declare function simulate(ch: Character, dur: number, fps?: number): KitFrame[];
export declare function lintBeats(beats: any[]): { ok: boolean; errors: string[]; warnings: string[] };
export declare function analyze(frames: KitFrame[], o?: Record<string, any>): Record<string, any>;
export declare function lintAction(name: string): { ok: boolean; errors: string[]; warnings: string[] };
export declare function defineAction(def: Record<string, any>): any;
export declare function traceAction(name: string, dur?: number): Record<string, any>;
export declare const ACTIONS: Record<string, any>;
export declare const LOOPS: Record<string, any>;
export declare const EMOTIONS: Record<string, any>;
export declare const TRAGIC_SAFE: string[];
export declare const TRAGIC_MAX_SMILE: number;
export declare const REACTIONS: Record<string, any>;
export declare const DIM: Record<string, any>;
export declare function svgChar(fr: KitFrame, o?: Record<string, any>): string;
export declare function svgSheet(frames: KitFrame[], o?: Record<string, any>): string;
