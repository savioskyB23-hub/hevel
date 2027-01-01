'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function MotDePasseOublie() {
  const router = useRouter();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  async function sendCode(e: FormEvent) {
    e.preventDefault();
    setError('');
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    if (error) return setError(error.message);
    setInfo('Si ce compte existe, un code a été envoyé par email.');
    setStep('code');
  }

  async function reset(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (password.length < 6) return setError('6 caractères minimum.');

    const { error: vErr } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: code.trim(),
      type: 'recovery',
    });
    if (vErr) return setError('Code invalide ou expiré.');

    const { error: uErr } = await supabase.auth.updateUser({ password });
    if (uErr) return setError(uErr.message);

    await supabase.auth.signOut();
    router.replace('/connexion');
  }

  return (
    <div className="mx-auto mt-16 max-w-sm rounded-lg border bg-white p-6">
      <h1 className="mb-4 text-center text-2xl font-bold text-[#15803D]">Mot de passe oublié</h1>

      {step === 'email' ? (
        <form onSubmit={sendCode} className="space-y-3">
          <input className="w-full rounded border px-3 py-2" type="email" placeholder="Adresse email"
            value={email} onChange={(e) => setEmail(e.target.value)} required />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button className="w-full rounded bg-[#15803D] py-2 font-medium text-white">
            Envoyer le code
          </button>
        </form>
      ) : (
        <form onSubmit={reset} className="space-y-3">
          {info && <p className="text-sm text-slate-600">{info}</p>}
          <input className="w-full rounded border px-3 py-2 text-center tracking-widest"
            inputMode="numeric" maxLength={6} placeholder="Code à 6 chiffres"
            value={code} onChange={(e) => setCode(e.target.value)} required />
          <input className="w-full rounded border px-3 py-2" type="password"
            placeholder="Nouveau mot de passe"
            value={password} onChange={(e) => setPassword(e.target.value)} required />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button className="w-full rounded bg-[#15803D] py-2 font-medium text-white">
            Changer le mot de passe
          </button>
        </form>
      )}

      <p className="mt-4 text-center text-sm">
        <Link href="/connexion" className="text-[#15803D] underline">Retour à la connexion</Link>
      </p>
    </div>
  );
}
