'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function Connexion() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handle(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const { error: signErr } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setLoading(false);

    if (signErr) {
      if (signErr.status === 429) {
        setError('Trop de tentatives. Patientez quelques minutes avant de réessayer.');
      } else {
        // Message volontairement vague : on ne dit pas si c'est l'email ou le mot de passe
        setError('Email ou mot de passe incorrect.');
      }
      return;
    }

    router.replace('/lire');
  }

  return (
    <div className="mx-auto mt-16 max-w-sm rounded-lg border bg-white p-6">
      <h1 className="mb-4 text-center text-2xl font-bold text-[#15803D]">Connexion HEVEL</h1>
      <form onSubmit={handle} className="space-y-3">
        <input
          className="w-full rounded border px-3 py-2"
          type="email"
          placeholder="Adresse email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          className="w-full rounded border px-3 py-2"
          type="password"
          placeholder="Mot de passe"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          disabled={loading}
          className="w-full rounded bg-[#15803D] py-2 font-medium text-white disabled:opacity-50"
        >
          {loading ? 'Connexion…' : 'Se connecter'}
        </button>
      </form>
      <div className="mt-4 flex justify-between text-sm">
        <Link href="/mot-de-passe-oublie" className="text-[#15803D] underline">
          Mot de passe oublié ?
        </Link>
        <Link href="/inscription" className="text-[#15803D] underline">
          Créer un compte
        </Link>
      </div>
    </div>
  );
}
