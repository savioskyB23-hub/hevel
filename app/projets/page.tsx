'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useApp } from '@/components/AppShell';

type Item = { id: string; title: string; tempo: number; updated_at: string };

export default function Projets() {
  const { userId } = useApp();
  const [items, setItems] = useState<Item[]>([]);

  async function load() {
    const { data } = await supabase
      .from('projects')
      .select('id, title, tempo, updated_at')
      .order('updated_at', { ascending: false });
    setItems((data as Item[]) ?? []);
  }

  useEffect(() => {
    if (userId) load();
  }, [userId]);

  async function remove(id: string) {
    if (!confirm('Supprimer ce projet ?')) return;
    await supabase.from('projects').delete().eq('id', id);
    load();
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Mes projets</h1>
      {items.length === 0 && <p className="text-slate-600">Aucun projet pour l'instant.</p>}
      <ul className="space-y-2">
        {items.map((p) => (
          <li key={p.id} className="flex items-center justify-between rounded-lg border bg-white p-3">
            <div>
              <div className="font-medium">{p.title}</div>
              <div className="text-xs text-slate-500">
                {p.tempo} BPM · modifié le {new Date(p.updated_at).toLocaleDateString('fr-FR')}
              </div>
            </div>
            <div className="flex gap-2">
              <Link href={`/lire?id=${p.id}`} className="rounded bg-[#15803D] px-3 py-1 text-sm text-white">
                Ouvrir
              </Link>
              <button onClick={() => remove(p.id)} className="rounded border px-3 py-1 text-sm text-red-600">
                Supprimer
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
