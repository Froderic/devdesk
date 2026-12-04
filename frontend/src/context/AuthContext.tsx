import { createContext, useContext, useState, type ReactNode } from 'react';
import { login as apiLogin, apiFetch, ApiError } from '../api/client';
import type { LoginResponse } from '../types/auth';

type AuthContextValue = {
  user: LoginResponse | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  authFetch: <T>(path: string, init?: RequestInit) => Promise<T>;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const STORAGE_KEY = 'devdesk.auth';


function loadStoredUser(): LoginResponse | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as LoginResponse) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<LoginResponse | null>(loadStoredUser);

  async function login(email: string, password: string) {
    const result = await apiLogin(email, password);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(result));
    setUser(result);
  }

  function logout() {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
  }

  async function authFetch<T>(path: string, init?: RequestInit): Promise<T> {
    try {
      return await apiFetch<T>(path, user?.token ?? null, init);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) logout();   // expired or invalid token
      throw err;                                                      // still let the page show an error
    }
  }

  return <AuthContext value={{ user, login, logout, authFetch }}>{children}</AuthContext>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
