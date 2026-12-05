// beatSchedule.d.ts — types for the beat->action schedule (beatSchedule.js).
export interface BeatAction {
  at: number;
  name: string;
  opt: Record<string, any>;
}
export interface ShotSchedule {
  start: number;
  chars: Record<number, BeatAction[]>;
}
export declare const SHOT: Record<number, ShotSchedule>;
