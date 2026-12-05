// p6words.d.ts — types for the word table (p6words.js).
// WORDS[shotId][whoI] = [{ w, t0, t1, emph }] — t0/t1 detik relatif awal shot.
// Majapahit: SENGAJA KOSONG (tidak ada pembicara di layar).
export interface P6Word { w: string; t0: number; t1: number; emph: boolean; }
export declare const WORDS: Record<number, Record<number, P6Word[]>>;
