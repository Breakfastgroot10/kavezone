import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase, DEMO } from './supabase';
import { getProfile, type Profile } from './api';
import { DEMO_USER, demoSession, demoSignIn, demoSignOut } from './demo';

type AuthState = {
  ready: boolean;
  session: Session | null;
  userId: string | null;
  profile: Profile | null;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
  /** csak demó módban: belépés szerver nélkül */
  signInDemo: (name?: string) => Promise<void>;
};

const Ctx = createContext<AuthState>({
  ready: false,
  session: null,
  userId: null,
  profile: null,
  refreshProfile: async () => {},
  signOut: async () => {},
  signInDemo: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [demoUser, setDemoUser] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const userId = DEMO ? demoUser : session?.user.id ?? null;

  useEffect(() => {
    if (DEMO) {
      demoSession().then((u) => { setDemoUser(u); setReady(true); });
      return;
    }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!userId) { setProfile(null); return; }
    try { setProfile(await getProfile(userId)); } catch { /* hálózati hiba: később újra */ }
  }, [userId]);

  useEffect(() => { refreshProfile(); }, [refreshProfile]);

  const signOut = useCallback(async () => {
    if (DEMO) { await demoSignOut(); setDemoUser(null); }
    else await supabase.auth.signOut();
    setProfile(null);
  }, []);

  const signInDemo = useCallback(async (name?: string) => {
    await demoSignIn(name);
    setDemoUser(DEMO_USER);
  }, []);

  return (
    <Ctx.Provider value={{ ready, session, userId, profile, refreshProfile, signOut, signInDemo }}>{children}</Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);
