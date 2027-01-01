'use client';

import { Suspense, useEffect, useState, type ChangeEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useApp } from '@/components/AppShell';
import { SatbPlayer, VoiceEditor } from '@/components/Satb';
import { emptyVoices, VOICE_NAMES, type Voices } from '@/lib/types';
import { exportScorePdf } from '@/lib/pdf';

const NUANCES = ['Animé', 'Maestoso con moto', 'Moderato', 'Modéré', 'Andante', 'Allegro', 'Dolce', 'Solennel'];

function LireInner() {
  const params = useSearchParams();
  const router = useRouter();
  const { userId, notation } = useApp();
  const projectId = params.get('id');

  const [title, setTitle] = useState('Sans titre');
  const [tempo, setTempo] = useState(100);
  const [expression, setExpression] = useState('Moderato');
  const [author, setAuthor] = useState('');
  const [voices, setVoices] = useState<Voices>(emptyVoices());
  const [preview, setPreview] = useState<{ url: string; type: string } | null>(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!projectId) return;
    supabase
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .single()
      .then(({ data, error }) => {
        if (error || !data) {
          setMsg('Projet introuvable.');
          return;
        }
        setTitle(data.title);
        setTempo(data.tempo);
        setExpression(data.expression_marking ?? '');
        setAuthor(data.author_name ?? '');
        setVoices({ ...emptyVoices(), ...(data.voices ?? {}) });
      });
  }, [projectId]);

  function onFile(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setPreview({ url: URL.createObjectURL(f), type: f.type });
  }

  async function runOmr() {
    setMsg('Analyse OMR…');
    const res = await fetch('/api/omr', { method: 'POST' });
    const json = await res.json();
    setMsg(json.message);
  }

  async function save() {
    if (!userId) return;
    const row = {
      user_id: userId,
      title,
      tempo,
      expression_marking: expression,
      author_name: author,
      voices,
      updated_at: new Date().toISOString(),
    };

    if (projectId) {
      const { error } = await supabase.from('projects').update(row).eq('id', projectId);
      setMsg(error ? `Erreur : ${error.message}` : 'Projet sauvegardé.');
    } else {
      const { data, error } = await supabase.from('projects').insert(row).select('id').single();
      if (error || !data) {
        setMsg(`Erreur : ${error?.message}`);
        return;
      }
      router.replace(`/lire?id=${data.id}`);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-lg border bg-white p-4">
        <h1 className="mb-4 text-center text-2xl font-bold">{title}</h1>
        <div className="grid gap-3 md:grid-cols-4">
          <label className="text-sm">Titre
            <input className="mt-1 w-full rounded border px-2 py-1" value={title}
              onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="text-sm">Tempo (BPM)
            <input type="number" min={40} max={200} className="mt-1 w-full rounded border px-2 py-1"
              value={tempo} onChange={(e) => setTempo(Number(e.target.value) || 100)} />
          </label>
          <label className="text-sm">Manière de chanter
            <input list="nuances" className="mt-1 w-full rounded border px-2 py-1"
              value={expression} onChange={(e) => setExpression(e.target.value)} />
            <datalist id="nuances">
              {NUANCES.map((n) => <option key={n} value={n} />)}
            </datalist>
          </label>
          <label className="text-sm">Auteur / arrangeur
            <input className="mt-1 w-full rounded border px-2 py-1" value={author}
              onChange={(e) => setAuthor(e.target.value)} />
          </label>
        </div>
      </section>

      <section className="space-y-3 rounded-lg border bg-white p-4">
        <h2 className="font-semibold">Importer une partition (PDF, PNG, JPG)</h2>
        <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={onFile} />
        {preview && (preview.type === 'application/pdf'
          ? <iframe src={preview.url} className="h-96 w-full rounded border" />
          : <img src={preview.url} alt="Aperçu de la partition" className="max-h-96 rounded border" />)}
        <button onClick={runOmr} className="rounded bg-slate-200 px-4 py-2 text-sm">
          Lire la partition automatiquement (OMR)
        </button>
      </section>

      <SatbPlayer voices={voices} tempo={tempo} />

      <section className="space-y-3">
        <h2 className="font-semibold">Édition note par note</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {VOICE_NAMES.map((v) => (
            <VoiceEditor key={v} voice={v} notes={voices[v]} notation={notation}
              onChange={(notes) => setVoices((prev) => ({ ...prev, [v]: notes }))} />
          ))}
        </div>
      </section>

      <div className="flex flex-wrap gap-3">
        <button onClick={save} className="rounded bg-[#15803D] px-4 py-2 text-white">
          Sauvegarder le projet
        </button>
        <button onClick={() => exportScorePdf({ title, tempo, expression, author, voices, notation })}
          className="rounded border px-4 py-2">
          Télécharger en PDF
        </button>
        {msg && <span className="self-center text-sm text-slate-600">{msg}</span>}
      </div>
    </div>
  );
}

export default function LirePage() {
  return (
    <Suspense fallback={<p>Chargement…</p>}>
      <LireInner />
    </Suspense>
  );
}
