// p6beats.d.ts — types for the p6 beat table (p6beats.js, kit baru).
// Beat p6: { t, action, emotion, tone, opp, event?, dir?, walk?, speed? }.
// `t` = detik lokal dalam shot (lintBeats memakai `t` langsung).
// `speed` = pengali kecepatan play() (wave speed 0.5 = waveSlow).
export interface P6Walk { dist: number; speed: number; mode: "walk" | "run"; }
export interface P6Beat {
  t: number;
  action: string;
  emotion: string;
  tone: "tragic" | "neutral";
  opp: string;
  event?: string;
  dir?: number;
  walk?: P6Walk;
  speed?: number;
  dur?: number;
  visible?: boolean;
}
export interface P6Shot {
  start: number;
  tone: "tragic" | "neutral";
  opp: string;
  chars: Record<number, P6Beat[]>;
}
export declare const P6SHOT: Record<number, P6Shot>;
