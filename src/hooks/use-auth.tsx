import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { authService, type Profile } from "@/lib/services/auth";

type AuthState = { user: User | null; profile: Profile | null; loading: boolean; refreshProfile: () => Promise<void> };
const AuthContext = createContext<AuthState>({ user: null, profile: null, loading: true, refreshProfile: async () => {} });

/** Único listener de sessão do app; a sessão persiste no navegador. */
export function AuthProvider({ children, onIdentityChange }: { children: ReactNode; onIdentityChange: (signedOut: boolean) => void }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (u: User | null) => {
    setUser(u);
    setProfile(u ? await authService.getProfile(u.id) : null);
    setLoading(false);
  }, []);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
        // adia para fora do callback do listener
        setTimeout(() => {
          void load(session?.user ?? null);
          onIdentityChange(event === "SIGNED_OUT");
        }, 0);
      }
    });
    void supabase.auth.getUser().then(({ data }) => load(data.user));
    return () => sub.subscription.unsubscribe();
  }, [load, onIdentityChange]);

  const refreshProfile = useCallback(async () => {
    if (user) setProfile(await authService.getProfile(user.id));
  }, [user]);

  return <AuthContext.Provider value={{ user, profile, loading, refreshProfile }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

export const displayName = (profile: Profile | null, user: User | null) =>
  profile?.full_name?.trim() || user?.email?.split("@")[0] || "Visitante";
