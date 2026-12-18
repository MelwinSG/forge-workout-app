import { Session } from "@supabase/supabase-js";
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { Profile } from "../types";
import { supabase } from "./supabase";

type AuthContextType = {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  profileComplete: boolean;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  session: null,
  profile: null,
  loading: true,
  profileComplete: false,
  refreshProfile: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);

  const userId = session?.user.id ?? null;

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setSessionLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const loadProfile = useCallback(async () => {
    if (!userId) {
      setProfile(null);
      setLoadedFor(null);
      return;
    }
    const { data } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
    setProfile((data as Profile) ?? null);
    setLoadedFor(userId);
  }, [userId]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const loading = sessionLoading || (!!userId && loadedFor !== userId);
    const profileComplete = !!(
    profile?.experience_level &&
    profile?.goals?.length &&
    profile?.training_locations?.length
  );
  return (
    <AuthContext.Provider
      value={{ session, profile, loading, profileComplete, refreshProfile: loadProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);