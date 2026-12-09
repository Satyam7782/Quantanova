import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { configureAuthTransport } from '../services/apiClient';
import { authService } from '../services/authService';

export const AuthContext = createContext(null);

const ADMIN_ROLES = new Set([
  'SUPER_ADMIN',
  'PRESIDENT',
  'VICE_PRESIDENT',
  'TECHNICAL_ADMIN',
  'EVENT_ADMIN',
  'MEDIA_ADMIN',
]);

export function AuthProvider({ children }) {
  // Tokens remain strictly in React memory; HttpOnly refresh cookies handle session continuity.
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const tokenRef = useRef(null);

  const applySession = useCallback((authData) => {
    const nextToken = authData?.accessToken || null;
    const nextUser = authData?.user || null;
    tokenRef.current = nextToken;
    setAccessToken(nextToken);
    setUser(nextUser);
    return nextToken;
  }, []);

  const clearSession = useCallback(() => {
    tokenRef.current = null;
    setAccessToken(null);
    setUser(null);
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await authService.refresh();
      return applySession(res?.data);
    } catch {
      clearSession();
      return null;
    }
  }, [applySession, clearSession]);

  useEffect(() => {
    configureAuthTransport({
      getToken: () => tokenRef.current,
      onRefresh: refreshSession,
    });
  }, [refreshSession]);

  useEffect(() => {
    let mounted = true;
    refreshSession().finally(() => {
      if (mounted) setInitializing(false);
    });
    return () => {
      mounted = false;
    };
  }, [refreshSession]);

  const login = useCallback(
    async (credentials) => {
      const res = await authService.login(credentials);
      applySession(res?.data);
      return res?.data?.user;
    },
    [applySession],
  );

  const register = useCallback(
    async (payload) => {
      const res = await authService.register(payload);
      applySession(res?.data);
      return res?.data?.user;
    },
    [applySession],
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Clear client state even if server session already expired
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const refreshProfile = useCallback(async () => {
    const res = await authService.me();
    if (res?.data) {
      setUser(res.data);
    }
    return res?.data;
  }, []);

  const value = useMemo(
    () => ({
      user,
      accessToken,
      initializing,
      isAuthenticated: Boolean(user && accessToken),
      isAdmin: Boolean(user?.role && ADMIN_ROLES.has(user.role)),
      login,
      register,
      logout,
      refreshSession,
      refreshProfile,
      setSession: (nextUser, nextToken) => applySession({ user: nextUser, accessToken: nextToken }),
      clearSession,
    }),
    [user, accessToken, initializing, login, register, logout, refreshSession, refreshProfile, applySession, clearSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
