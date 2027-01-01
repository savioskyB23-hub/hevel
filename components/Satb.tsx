'use client';

import { useEffect, useRef, useState } from 'react';
import { noteName, type Notation } from '@/lib/notation';
import { VOICE_NAMES, type NoteEv, type VoiceName, type Voices } from '@/lib/types';

export const PITCHES = Array.from({ length: 49 }, (_, i) => 36 + i); // C2 à C6
const DURS = [0.5, 1, 1.5, 2, 3, 4];

const INSTRUMENTS = [
  { id: 'acoustic_grand_piano', label: 'Grand Piano (Concert)' },
  { id: 'electric_piano_1', label: 'Piano électrique (Stage EP)' },
  { id: 'violin', label: 'Violon solo' },
  { id: 'string_ensemble_1', label: 'Ensemble de cordes' },
  { id: 'church_organ', label: "Orgue d'église" },
  { id: 'choir_aahs', label: 'Voix chorales' },
];

type Flags = Record<VoiceName, boolean>;
type Levels = Record<VoiceName, number>;
const allFalse: Flags = { Soprano: false, Alto: false, Tenor: false, Bass: false };
const allOne: Levels = { Soprano: 1, Alto: 1, Tenor: 1, Bass: 1 };

/* ---------- Éditeur de notes d'une voix ---------- */
export function VoiceEditor({
  voice,
  notes,
  onChange,
  notation,
}: {
  voice: VoiceName;
  notes: NoteEv[];
  onChange: (notes: NoteEv[]) => void;
  notation: Notation;
}) {
  const update = (i: number, patch: Partial<NoteEv>) =>
    onChange(notes.map((n, j) => (j === i ? { ...n, ...patch } : n)));

  const add = () => {
    const last = notes[notes.length - 1];
    const beat = last ? last.beat + last.dur : 0;
    onChange([...notes, { midi: 60, beat, dur: 1 }]);
  };

  const remove = (i: number) => onChange(notes.filter((_, j) => j !== i));

  return (
    <div className="rounded-lg border bg-white p-3">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-semibold">{voice}</h3>
        <button onClick={add} className="rounded bg-slate-100 px-2 py-1 text-sm">+ Note</button>
      </div>
      <div className="max-h-64 space-y-1 overflow-y-auto">
        {notes.map((n, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2 text-sm">
            <span className="w-6 text-slate-400">{i + 1}</span>
            <select value={n.midi} onChange={(e) => update(i, { midi: +e.target.value })}
              className="rounded border px-1 py-0.5">
              {PITCHES.map((p) => (
                <option key={p} value={p}>{noteName(p, notation)}</option>
              ))}
            </select>
            <label className="flex items-center gap-1">
              début
              <input type="number" step="0.5" min={0} value={n.beat}
                onChange={(e) => update(i, { beat: Number(e.target.value) || 0 })}
                className="w-16 rounded border px-1 py-0.5" />
            </label>
            <select value={n.dur} onChange={(e) => update(i, { dur: +e.target.value })}
              className="rounded border px-1 py-0.5">
              {DURS.map((d) => (
                <option key={d} value={d}>{d} temps</option>
              ))}
            </select>
            <button onClick={() => remove(i)} className="text-red-600">×</button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Lecteur SATB ---------- */
export function SatbPlayer({ voices, tempo }: { voices: Voices; tempo: number }) {
  const [bpm, setBpm] = useState(tempo);
  const [instrument, setInstrument] = useState(INSTRUMENTS[0].id);
  const [mute, setMute] = useState<Flags>(allFalse);
  const [solo, setSolo] = useState<Flags>(allFalse);
  const [volume, setVolume] = useState<Levels>(allOne);
  const [status, setStatus] = useState('');

  const ctxRef = useRef<AudioContext | null>(null);
  const playersRef = useRef<any[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setBpm(tempo);
  }, [tempo]);

  useEffect(() => {
    return () => {
      stop();
      ctxRef.current?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function stop() {
    playersRef.current.forEach((p) => p?.stop?.());
    playersRef.current = [];
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setStatus('');
  }

  async function play() {
    try {
      stop();
      setStatus('Chargement des sons…');
      const { default: Soundfont } = await import('soundfont-player');
      if (!ctxRef.current) ctxRef.current = new AudioContext();
      const ac = ctxRef.current;
      await ac.resume();

      const players = await Promise.all(
        VOICE_NAMES.map(() => Soundfont.instrument(ac, instrument, { soundfont: 'MusyngKite' }))
      );
      playersRef.current = players;

      const spb = 60 / bpm;
      const t0 = ac.currentTime + 0.15;
      const anySolo = VOICE_NAMES.some((v) => solo[v]);
      let end = 0;

      VOICE_NAMES.forEach((v, i) => {
        const audible = anySolo ? solo[v] : !mute[v];
        if (!audible) return;
        voices[v].forEach((n) => {
          players[i].play(n.midi, t0 + n.beat * spb, {
            duration: n.dur * spb * 0.95,
            gain: volume[v],
          });
          end = Math.max(end, n.beat + n.dur);
        });
      });

      setStatus('Lecture…');
      timerRef.current = window.setTimeout(() => setStatus(''), (end * spb + 0.5) * 1000);
    } catch {
      setStatus('Impossible de lancer le son. Cliquez à nouveau.');
    }
  }

  return (
    <section className="space-y-4 rounded-lg border bg-white p-4">
      <h2 className="font-semibold">Écoute SATB</h2>

      <div className="flex flex-wrap items-center gap-3">
        <button onClick={play} className="rounded bg-[#15803D] px-4 py-2 text-white">▶ Lire</button>
        <button onClick={stop} className="rounded bg-slate-200 px-4 py-2">■ Arrêter</button>
        <button onClick={() => { setMute(allFalse); setSolo(allFalse); }}
          className="rounded border px-4 py-2">4 voix ensemble (SATB)</button>

        <label className="text-sm">
          Tempo {bpm} BPM{' '}
          <input type="range" min={40} max={200} value={bpm}
            onChange={(e) => setBpm(+e.target.value)} />
        </label>

        <select value={instrument} onChange={(e) => setInstrument(e.target.value)}
          className="rounded border px-2 py-2">
          {INSTRUMENTS.map((i) => (
            <option key={i.id} value={i.id}>{i.label}</option>
          ))}
        </select>

        {status && <span className="text-sm text-slate-600">{status}</span>}
      </div>

      <div className="grid gap-2 md:grid-cols-4">
        {VOICE_NAMES.map((v) => (
          <div key={v} className="rounded border p-2 text-sm">
            <div className="font-medium">{v}</div>
            <div className="mt-1 flex gap-1">
              <button
                onClick={() => setSolo((s) => ({ ...s, [v]: !s[v] }))}
                className={`rounded px-2 py-1 text-xs ${solo[v] ? 'bg-[#DCFCE7]' : 'bg-slate-100'}`}
              >Solo</button>
              <button
                onClick={() => setMute((m) => ({ ...m, [v]: !m[v] }))}
                className={`rounded px-2 py-1 text-xs ${mute[v] ? 'bg-amber-100' : 'bg-slate-100'}`}
              >Muet</button>
            </div>
            <input type="range" min={0} max={1} step={0.05} value={volume[v]}
              onChange={(e) => setVolume((l) => ({ ...l, [v]: +e.target.value }))}
              className="mt-2 w-full" />
          </div>
        ))}
      </div>
    </section>
  );
}
