import type { NoteEv } from './types';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// Suggestion automatique de style américain : alto à la tierce, ténor à la sixte,
// basse à la double octave. Modifiable note par note.
export function harmonize(sop: NoteEv[]) {
  const make = (drop: number, lo: number, hi: number): NoteEv[] =>
    sop.map((n) => ({ midi: clamp(n.midi - drop, lo, hi), beat: n.beat, dur: n.dur }));

  return {
    Alto: make(4, 55, 79),
    Tenor: make(9, 48, 72),
    Bass: make(16, 36, 60),
  };
}
