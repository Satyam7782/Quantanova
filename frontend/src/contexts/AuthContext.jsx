import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { configureAuthTransport } from '../services/apiClient';
import { authService } from '../services/authService';
import { COLD_START_RETRY_MAX_WAIT_MS, ensureBackendReady } from '../services/backendReadiness';

export const AuthContext = createContext(null);

export const SESSION_HINT_KEY = 'qn_session_hint';

const ADMIN_ROLES = new Set([
  'SUPER_ADMIN',
  'PRESIDENT',
  'VICE_PRESIDENT',
  'TECHNICAL_ADMIN',
  'EVENT_ADMIN',
  'MEDIA_ADMIN',
]);

export function hasSessionHint() {
  try {
    if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem(SESSION_HINT_KEY) === '1') {
      return true;
    }
  } catch {
    // Ignore storage restriction errors in sandboxed contexts
  }
  if (typeof document !== 'undefined') {
    return document.cookie.split('; ').some((entry) => entry === `${SESSION_HINT_KEY}=1`);
  }
  return false;
}

export function setSessionHint() {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(SESSION_HINT_KEY, '1');
    }
  } catch {
    // Ignore storage restriction errors
  }
  if (typeof document !== 'undefined') {
    const secureSuffix =
      typeof window !== 'undefined' && window.location?.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${SESSION_HINT_KEY}=1; Path=/; SameSite=Lax; Max-Age=604800${secureSuffix}`;
  }
}

export function clearSessionHint() {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(SESSION_HINT_KEY);
    }
  } catch {
    // Ignore storage restriction errors
  }
  if (typeof document !== 'undefined') {
    document.cookie = `${SESSION_HINT_KEY}=; Path=/; SameSite=Lax; Max-Age=0`;
  }
}

export function AuthProvider({ children }) {
  // Tokens remain strictly in React memory; HttpOnly refresh cookies handle session continuity.
  // A non-sensitive session hint avoids wasted /auth/csrf + /auth/refresh calls for anonymous visitors.
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [initializing, setInitializing] = useState(() => hasSessionHint());
  const [sessionChecked, setSessionChecked] = useState(() => !hasSessionHint());
  const tokenRef = useRef(null);
  const refreshSessionInFlightRef = useRef(null);

  const applySession = useCallback((authData) => {
    const nextToken = authData?.accessToken || null;
    const nextUser = authData?.user || null;
    tokenRef.current = nextToken;
    setAccessToken(nextToken);
    setUser(nextUser);
    if (nextToken && nextUser) {
      setSessionHint();
    }
    setSessionChecked(true);
    return nextToken;
  }, []);

  const clearSession = useCallback(() => {
    tokenRef.current = null;
    setAccessToken(null);
    setUser(null);
    clearSessionHint();
    setSessionChecked(true);
  }, []);

  const refreshSession = useCallback(async () => {
    if (!refreshSessionInFlightRef.current) {
      refreshSessionInFlightRef.current = (async () => {
        const attemptRefresh = async () => {
          const res = await authService.refresh();
          return applySession(res?.data);
        };

        try {
          return await attemptRefresh();
        } catch (err) {
          if (err?.status === 502 || err?.status === 503 || err?.status === 504) {
            try {
              await ensureBackendReady({
                force: true,
                maxWaitMs: COLD_START_RETRY_MAX_WAIT_MS,
                trigger: 'cold_start',
              });
              return await attemptRefresh();
            } catch {
              clearSession();
              return null;
            }
          }
          clearSession();
          return null;
        }
      })().finally(() => {
        refreshSessionInFlightRef.current = null;
      });
    }
    return refreshSessionInFlightRef.current;
  }, [applySession, clearSession]);

  const ensureSession = useCallback(async () => {
    if (tokenRef.current) {
      return tokenRef.current;
    }
    return refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    configureAuthTransport({
      getToken: () => tokenRef.current,
      onRefresh: refreshSession,
    });
  }, [refreshSession]);

  useEffect(() => {
    if (!hasSessionHint()) {
      setInitializing(false);
      return undefined;
    }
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
      sessionChecked,
      isAuthenticated: Boolean(user && accessToken),
      isAdmin: Boolean(user?.role && ADMIN_ROLES.has(user.role)),
      login,
      register,
      logout,
      refreshSession,
      ensureSession,
      refreshProfile,
      setSession: (nextUser, nextToken) => applySession({ user: nextUser, accessToken: nextToken }),
      clearSession,
    }),
    [user, accessToken, initializing, sessionChecked, login, register, logout, refreshSession, ensureSession, refreshProfile, applySession, clearSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
