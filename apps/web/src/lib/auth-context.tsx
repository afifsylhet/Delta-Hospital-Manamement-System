'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { AuthUser } from '@delta-hms/shared';
import {
  loginRequest,
  logoutRequest,
  meRequest,
  refreshRequest,
  ApiRequestError,
} from './api';

interface AuthContextValue {
  user: AuthUser | null;
  accessToken: string | null;
  isLoading: boolean;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const tokenRef = useRef<string | null>(null);

  const setSession = useCallback((token: string, authUser: AuthUser) => {
    tokenRef.current = token;
    setAccessToken(token);
    setUser(authUser);
  }, []);

  const clearSession = useCallback(() => {
    tokenRef.current = null;
    setAccessToken(null);
    setUser(null);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const data = await refreshRequest();
      setSession(data.accessToken, data.user);
      return data.accessToken;
    } catch {
      clearSession();
      return null;
    }
  }, [clearSession, setSession]);

  useEffect(() => {
    refresh().finally(() => setIsLoading(false));
  }, [refresh]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (tokenRef.current) {
        void refresh();
      }
    }, 13 * 60 * 1000);
    return () => clearInterval(interval);
  }, [refresh]);

  const login = useCallback(
    async (email: string, password: string, rememberMe = false) => {
      const data = await loginRequest(email, password, rememberMe);
      setSession(data.accessToken, data.user);
    },
    [setSession],
  );

  const logout = useCallback(async () => {
    const token = tokenRef.current;
    if (token) {
      try {
        await logoutRequest(token);
      } catch {
        // clear local session even if API fails
      }
    }
    clearSession();
  }, [clearSession]);

  const value = useMemo(
    () => ({ user, accessToken, isLoading, login, logout, refresh }),
    [user, accessToken, isLoading, login, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function useRequireAuth(redirectTo = '/login') {
  const auth = useAuth();

  useEffect(() => {
    if (!auth.isLoading && !auth.user) {
      window.location.href = redirectTo;
    }
  }, [auth.isLoading, auth.user, redirectTo]);

  return auth;
}

export { ApiRequestError };
