'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import type { Notation } from '@/lib/notation';

type AppCtx = { notation: Notation; setNotation: (n: Notation) => void; userId: string | null };
const Ctx = createContext<AppCtx>({ notation: 'letter', setNotation: () => {}, userId: null });
export const useApp = () => useContext(Ctx);

const PUBLIC_PATHS = ['/connexion', '/inscription', '/mot-de-passe-oublie'];
const TABS = [
  { href: '/lire', label: 'Lire une partition' },
  { href: '/creer', label: 'Créer une chanson' },
  { href: '/projets', label: 'Mes projets' },
];

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));

  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [firstName, setFirstName] = useState('');
  const [notation, setNotationState] = useState<Notation>('letter');

  useEffect(() => {
    let active = true;
    (async () => {
      const { data } = await supabase.auth.getSession();
      const session = data.session;
      if (!active) return;

      if (!session) {
        setUserId(null);
        if (!isPublic) router.replace('/connexion');
        setReady(true);
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('first_name, notation_system')
        .eq('id', session.user.id)
        .single();
      if (!active) return;

      setUserId(session.user.id);
      setFirstName(profile?.first_name ?? '');
      setNotationState((profile?.notation_system as Notation) ?? 'letter');
      setReady(true);
      if (isPublic) router.replace('/lire');
    })();
    return () => {
      active = false;
    };
  }, [pathname, isPublic, router]);

  async function setNotation(n: Notation) {
    setNotationState(n);
    if (userId) {
      await supabase
        .from('profiles')
        .update({ notation_system: n, updated_at: new Date().toISOString() })
        .eq('id', userId);
    }
  }

  async function logout() {
    await supabase.auth.signOut();
    router.replace('/connexion');
  }

  const ctxValue = { notation, setNotation, userId };

  if (!ready) return <div className="p-8 text-center text-slate-500">Chargement…</div>;

  if (!userId) {
    return (
      <Ctx.Provider value={ctxValue}>
        {isPublic ? children : <p className="p-8 text-center">Redirection…</p>}
      </Ctx.Provider>
    );
  }

  return (
    <Ctx.Provider value={ctxValue}>
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-4">
            <span className="text-xl font-bold text-[#15803D]">HEVEL</span>
            {firstName && <span className="text-sm text-slate-600">Bienvenue {firstName}</span>}
          </div>

          <nav className="flex flex-wrap gap-2">
            {TABS.map((t) => (
              <Link
                key={t.href}
                href={t.href}
                className={`rounded px-3 py-2 text-sm ${
                  pathname.startsWith(t.href)
                    ? 'bg-[#15803D] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {t.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <select
              value={notation}
              onChange={(e) => setNotation(e.target.value as Notation)}
              className="rounded border px-2 py-1 text-sm"
            >
              <option value="letter">C D E…</option>
              <option value="solfege">Do Ré Mi…</option>
            </select>
            <button onClick={logout} className="rounded bg-slate-200 px-3 py-1 text-sm">
              Déconnexion
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-4">{children}</main>
    </Ctx.Provider>
  );
}
