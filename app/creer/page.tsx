'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PitchDetector } from 'pitchy';
import { supabase } from '@/lib/supabase';
import { useApp } from '@/components/AppShell';
import { harmonize } from '@/lib/harmonize';
import { noteName } from '@/lib/notation';
import type { NoteEv, Voices } from '@/lib/types';

const FRAME_MS = 50;

// Transforme les hauteurs détectées image par image en notes
function framesToNotes(frames: (number | null)[], bpm: number): NoteEv[] {
  const spb = 60 / bpm;
  const notes: NoteEv[] = [];
  let cur: { midi: number; start: number; count: number } | null = null;

  const close = () => {
    if (cur && (cur.count * FRAME_MS) / 1000 >= 0.15) {
      const sec = (cur.count * FRAME_MS) / 1000;
      notes.push({
        midi: Math.min(84, Math.max(36, cur.midi)),
        beat: Math.round(((cur.start * FRAME_MS) / 1000 / spb) * 2) / 2,
        dur: Math.min(4, Math.max(0.5, Math.round((sec / spb) * 2) / 2)),
      });
    }
    cur = null;
  };

  frames.forEach((m, i) => {
    if (m === null) {
      close();
      return;
    }
    if (cur && cur.midi === m) {
      cur.count++;
    } else {
      close();
      cur = { midi: m, start: i, count: 1 };
    }
  });
  close();
  return notes;
}

export default function Creer() {
  const router = useRouter();
  const { userId, notation } = useApp();
  const [title, setTitle] = useState('Ma chanson');
  const [tempo, setTempo] = useState(100);
  const [recording, setRecording] = useState(false);
  const [melody, setMelody] = useState<NoteEv[]>([]);
  const [msg, setMsg] = useState('');

  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const framesRef = useRef<(number | null)[]>([]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      ctxRef.current?.close();
    };
  }, []);

  async function start() {
    setMsg('');
    setMelody([]);
    try {
      streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setMsg('Accès au microphone refusé. Autorisez le micro dans les réglages du navigateur.');
      return;
    }

    const ctx = new AudioContext();
    ctxRef.current = ctx;
    const source = ctx.createMediaStreamSource(streamRef.current!);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    source.connect(analyser);

    const detector = PitchDetector.forFloat32Array(analyser.fftSize);
    const buf = new Float32Array(analyser.fftSize);
    framesRef.current = [];

    timerRef.current = window.setInterval(() => {
      analyser.getFloatTimeDomainData(buf);
      const [pitch, clarity] = detector.findPitch(buf, ctx.sampleRate);
      const midi =
        clarity > 0.9 && pitch > 80 && pitch < 1000
          ? Math.round(69 + 12 * Math.log2(pitch / 440))
          : null;
      framesRef.current.push(midi);
    }, FRAME_MS);

    setRecording(true);
  }

  function stop() {
    if (timerRef.current) window.clearInterval(timerRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    ctxRef.current?.close();
    setRecording(false);
    setMelody(framesToNotes(framesRef.current, tempo));
  }

  async function saveProject() {
    if (!userId) return;
    if (melody.length === 0) {
      setMsg("Enregistrez d'abord une mélodie.");
      return;
    }
    const voices: Voices = { Soprano: melody, ...harmonize(melody) };
    const { data, error } = await supabase
      .from('projects')
      .insert({ user_id: userId, title, tempo, source_type: 'vocal_recording', voices })
      .select('id')
      .single();
    if (error || !data) {
      setMsg(`Erreur : ${error?.message}`);
      return;
    }
    router.push(`/lire?id=${data.id}`);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Créer une chanson</h1>

      <section className="space-y-4 rounded-lg border bg-white p-4">
        <p className="text-sm text-slate-600">
          Chantez ou fredonnez une mélodie. HEVEL extrait les notes puis propose automatiquement
          les voix Alto, Ténor et Basse en style américain, modifiables note par note.
        </p>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="text-sm">Titre
            <input className="mt-1 w-full rounded border px-2 py-1" value={title}
              onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="text-sm">Tempo (BPM)
            <input type="number" min={40} max={200} className="mt-1 w-full rounded border px-2 py-1"
              value={tempo} onChange={(e) => setTempo(Number(e.target.value) || 100)} />
          </label>
        </div>

        <div className="flex flex-wrap gap-3">
          {!recording ? (
            <button onClick={start} className="rounded bg-red-600 px-4 py-2 text-white">● Enregistrer</button>
          ) : (
            <button onClick={stop} className="rounded bg-slate-800 px-4 py-2 text-white">■ Arrêter et extraire la mélodie</button>
          )}
          <button onClick={() => setMelody([])} disabled={recording}
            className="rounded border px-4 py-2 disabled:opacity-50">Recommencer</button>
        </div>
        {recording && <p className="text-sm text-red-600">Enregistrement en cours…</p>}
      </section>

      {melody.length > 0 && (
        <section className="space-y-3 rounded-lg border bg-white p-4">
          <h2 className="font-semibold">Mélodie extraite (Soprano)</h2>
          <div className="flex flex-wrap gap-2 text-sm">
            {melody.map((n, i) => (
              <span key={i} className="rounded bg-[#DCFCE7] px-2 py-1">
                {noteName(n.midi, notation)} ({n.dur})
              </span>
            ))}
          </div>
          <button onClick={saveProject} className="rounded bg-[#15803D] px-4 py-2 text-white">
            Harmoniser et sauvegarder
          </button>
        </section>
      )}

      {msg && <p className="text-sm text-slate-600">{msg}</p>}
    </div>
  );
}
