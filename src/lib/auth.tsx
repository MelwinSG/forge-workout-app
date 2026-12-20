import { Session } from "@supabase/supabase-js";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { Profile } from "../types";
import { supabase } from "./supabase";

type AuthContextType = {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  profileComplete: boolean;
  profileError: string | null;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  session: null,
  profile: null,
  loading: true,
  profileComplete: false,
  profileError: null,
  refreshProfile: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const userId = session?.user.id ?? null;

  // Handle authentication and session persistence
  useEffect(() => {
    let mounted = true;
    let authEventReceived = false;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      authEventReceived = true;

      if (mounted) {
        setSession(newSession);
        setSessionLoading(false);
      }
    });

    const initializeSession = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();

        if (error) throw error;

        if (mounted && !authEventReceived) {
          setSession(data.session);
        }
      } catch (error) {
        console.error("Session initialization error:", error);

        if (mounted) {
          setSession(null);
        }
      } finally {
        if (mounted) {
          setSessionLoading(false);
        }
      }
    };

    initializeSession();

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Load the authenticated user's profile
  const loadProfile = useCallback(async () => {
    // Defer state updates until after the effect has yielded.
    await Promise.resolve();

    if (!userId) {
      setProfile(null);
      setProfileError(null);
      setProfileLoading(false);
      return;
    }

    setProfileLoading(true);
    setProfileError(null);

    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();

      if (error) {
        throw error;
      }

      setProfile((data as Profile) ?? null);
    } catch (error) {
      console.error("Profile loading error:", error);

      setProfile(null);
      setProfileError(
        error instanceof Error
          ? error.message
          : "Unable to load your profile."
      );
    } finally {
      setProfileLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    // Schedule profile loading after the effect has completed.
    const timeout = setTimeout(() => {
      void loadProfile();
    }, 0);

    return () => clearTimeout(timeout);
  }, [loadProfile]);

  // Check whether onboarding is complete
  const profileComplete = Boolean(
  profile?.display_name?.trim() &&
  profile?.age &&
  profile?.height_cm &&
  profile?.weight_kg &&
  profile?.experience_level &&
  profile?.goals?.length &&
  profile?.training_locations?.length
);

  const loading = sessionLoading || (!!userId && profileLoading);

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        loading,
        profileComplete,
        profileError,
        refreshProfile: loadProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);