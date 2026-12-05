// r5words.d.ts — types for the word table (r5words.js, dari captions.ass).
// WORDS[shotId][whoI] = [{ w, t0, t1, emph }] — t0/t1 detik relatif awal shot.
// Hanya pembicara (11/21/31/41); S20 diam (tidak ada entri).
export interface R5Word { w: string; t0: number; t1: number; emph: boolean; }
export declare const WORDS: Record<number, Record<number, R5Word[]>>;
