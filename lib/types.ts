export const VOICE_NAMES = ['Soprano', 'Alto', 'Tenor', 'Bass'] as const;
export type VoiceName = (typeof VOICE_NAMES)[number];

export type NoteEv = { midi: number; beat: number; dur: number };
export type Voices = Record<VoiceName, NoteEv[]>;

export const emptyVoices = (): Voices => ({ Soprano: [], Alto: [], Tenor: [], Bass: [] });
