// r5beats.d.ts — types for the R5 beat table (r5beats.js, kit baru).
// Beat R5: { t, action, emotion, tone, opp, event?, dir?, walk? }.
// `t` = detik lokal dalam shot (lintBeats memakai `t` langsung).
export interface R5Walk { dist: number; speed: number; mode: "walk" | "run"; }
export interface R5Beat {
  t: number;
  action: string;
  emotion: string;
  tone: "tragic" | "neutral";
  opp: string;
  event?: string;
  dir?: number;
  walk?: R5Walk;
  dur?: number;
  visible?: boolean;
}
export interface R5Shot {
  start: number;
  tone: "tragic" | "neutral";
  opp: string;
  chars: Record<number, R5Beat[]>;
}
export declare const R5SHOT: Record<number, R5Shot>;
