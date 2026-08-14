import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiRequest, getToken, setToken, clearToken } from '../lib/api';

export interface AuthUser {
  id: string;
  name: string;
  profession: string;
  email: string;
  onboarded: boolean;
}

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthContextType {
  status: AuthStatus;
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  completeOnboarding: (name: string, profession: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      setStatus('unauthenticated');
      return;
    }
    try {
      const data = await apiRequest('/auth/me');
      setUser(data.user);
      setStatus('authenticated');
    } catch {
      clearToken();
      setUser(null);
      setStatus('unauthenticated');
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = async (email: string, password: string) => {
    const data = await apiRequest('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    setToken(data.token);
    setUser(data.user);
    setStatus('authenticated');
  };

  const register = async (name: string, email: string, password: string) => {
    const data = await apiRequest('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) });
    setToken(data.token);
    setUser(data.user);
    setStatus('authenticated');
  };

  const logout = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // token may already be invalid/expired — clearing it locally is enough
    }
    clearToken();
    setUser(null);
    setStatus('unauthenticated');
  };

  const completeOnboarding = async (name: string, profession: string) => {
    const data = await apiRequest('/auth/profile', { method: 'PATCH', body: JSON.stringify({ name, profession }) });
    setUser(data.user);
  };

  return (
    <AuthContext.Provider value={{ status, user, login, register, logout, completeOnboarding }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
