import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../lib/api';

const AuthContext = createContext(null);

/** ارائه‌دهنده احراز هویت — اطلاعات کاربر از کوکی امن خوانده می‌شود */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // در مرورگر ابتدا loading=true و سپس از کوکی خوانده می‌شود؛ در SSR بلافاصله آماده است
  const [loading, setLoading] = useState(() => typeof document !== 'undefined');

  const refresh = useCallback(async () => {
    try {
      const data = await api.get('/auth/me');
      setUser(data.user || null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = useCallback(async (mobile, password) => {
    const data = await api.post('/auth/login', { mobile, password });
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (name, mobile, password) => {
    const data = await api.post('/auth/register', { name, mobile, password });
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout', {});
    } finally {
      setUser(null);
    }
  }, []);

  const value = {
    user,
    loading,
    isAdmin: user?.role === 'ADMIN',
    login,
    register,
    logout,
    refresh,
    setUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
