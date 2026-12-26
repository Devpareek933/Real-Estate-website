import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  apiFetch,
  auth,
  logOutFirebase,
  signInWithGoogle,
} from '../lib/firebase.ts';
import type { PublicUser } from '../types/property.ts';

interface AuthContextValue {
  user: PublicUser | null;
  loading: boolean;
  savedIds: number[];
  refreshSession: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<PublicUser>;
  registerWithEmail: (data: {
    name: string;
    email: string;
    phone?: string;
    password: string;
  }) => Promise<PublicUser>;
  loginWithGoogle: () => Promise<PublicUser>;
  logout: () => Promise<void>;
  toggleSaved: (propertyId: number) => Promise<boolean>;
  isSaved: (propertyId: number) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [savedIds, setSavedIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const res = await apiFetch('/api/auth/me');
      if (!res.ok) {
        setUser(null);
        setSavedIds([]);
        return;
      }
      const data = await res.json();
      setUser(data.user ?? null);
      setSavedIds(Array.isArray(data.savedIds) ? data.savedIds : []);
    } catch {
      setUser(null);
      setSavedIds([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, () => {
      void refreshSession();
    });
    return () => unsubscribe();
  }, [refreshSession]);

  const loginWithEmail = useCallback(
    async (email: string, password: string): Promise<PublicUser> => {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not sign in.');
      }
      await refreshSession();
      return data.user as PublicUser;
    },
    [refreshSession],
  );

  const registerWithEmail = useCallback(
    async (payload: {
      name: string;
      email: string;
      phone?: string;
      password: string;
    }): Promise<PublicUser> => {
      const res = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not create account.');
      }
      await refreshSession();
      return data.user as PublicUser;
    },
    [refreshSession],
  );

  const loginWithGoogle = useCallback(async (): Promise<PublicUser> => {
    await signInWithGoogle();
    const res = await apiFetch('/api/auth/me');
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.user) {
      throw new Error(data.error || 'Google sign-in could not be completed.');
    }
    setUser(data.user as PublicUser);
    setSavedIds(Array.isArray(data.savedIds) ? data.savedIds : []);
    return data.user as PublicUser;
  }, []);

  const logout = useCallback(async () => {
    await Promise.allSettled([
      apiFetch('/api/auth/logout', { method: 'POST' }),
      logOutFirebase(),
    ]);
    setUser(null);
    setSavedIds([]);
  }, []);

  const toggleSaved = useCallback(
    async (propertyId: number): Promise<boolean> => {
      if (!user) return false;
      const currentlySaved = savedIds.includes(propertyId);
      const res = await apiFetch(`/api/saved/${propertyId}`, {
        method: currentlySaved ? 'DELETE' : 'POST',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Could not update saved list.');
      }
      const data = await res.json();
      setSavedIds(Array.isArray(data.savedIds) ? data.savedIds : []);
      return !currentlySaved;
    },
    [user, savedIds],
  );

  const isSaved = useCallback(
    (propertyId: number) => savedIds.includes(propertyId),
    [savedIds],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        savedIds,
        refreshSession,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        logout,
        toggleSaved,
        isSaved,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
