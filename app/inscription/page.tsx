'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function Inscription() {
  const router = useRouter();
  const [step, setStep] = useState<'form' | 'code'>('form');
  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function register(e: FormEvent) {
    e.preventDefault();
    setError('');

    if (!firstName.trim()) return setError('Le prénom est obligatoire.');
    if (password.length < 6) return setError('Le mot de passe doit contenir au moins 6 caractères.');

    setLoading(true);
    const { error: signErr } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { first_name: firstName.trim() } },
    });
    setLoading(false);

    if (signErr) {
      if (signErr.status === 429) {
        return setError('Trop de tentatives. Patientez quelques minutes avant de réessayer.');
      }
      if (signErr.message.includes('Database error') || signErr.message.includes('déjà utilisé')) {
        return setError('Ce prénom est peut-être déjà utilisé. Essayez-en un autre.');
      }
      if (signErr.message.includes('already registered')) {
        return setError('Un compte existe déjà avec cet email.');
      }
      return setError('Impossible de créer le compte. Vérifiez vos informations.');
    }

    setStep('code');
  }

  async function verify(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const { error: verErr } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: code.trim(),
      type: 'signup',
    });

    setLoading(false);

    if (verErr) return setError('Code invalide ou expiré.');
    router.replace('/lire');
  }

  return (
    <div className="mx-auto mt-16 max-w-sm rounded-lg border bg-white p-6">
      <h1 className="mb-4 text-center text-2xl font-bold text-[#15803D]">Créer un compte</h1>

      {step === 'form' ? (
        <form onSubmit={register} className="space-y-3">
          <input
            className="w-full rounded border px-3 py-2"
            placeholder="Prénom"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            required
          />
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
            placeholder="Mot de passe (6 caractères minimum)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            disabled={loading}
            className="w-full rounded bg-[#15803D] py-2 font-medium text-white disabled:opacity-50"
          >
            {loading ? 'Envoi…' : 'Recevoir mon code'}
          </button>
        </form>
      ) : (
        <form onSubmit={verify} className="space-y-3">
          <p className="text-sm text-slate-600">Saisissez le code à 6 chiffres reçu par email.</p>
          <input
            className="w-full rounded border px-3 py-2 text-center text-xl tracking-widest"
            inputMode="numeric"
            maxLength={6}
            placeholder="000000"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            disabled={loading}
            className="w-full rounded bg-[#15803D] py-2 font-medium text-white disabled:opacity-50"
          >
            {loading ? 'Vérification…' : 'Valider'}
          </button>
        </form>
      )}

      <p className="mt-4 text-center text-sm">
        <Link href="/connexion" className="text-[#15803D] underline">
          Retour à la connexion
        </Link>
      </p>
    </div>
  );
}
