import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColdStartRecoveryRefresh } from '../hooks/useBackendReadiness';
import { publicService, resetPublicConfigInFlight } from '../services/publicService';

const PublicConfigContext = createContext(null);

export function PublicConfigProvider({ children }) {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadConfig = useCallback(async ({ force = false } = {}) => {
    if (force) {
      resetPublicConfigInFlight();
    }
    try {
      const res = await publicService.getPublicConfig();
      const next = res?.data || null;
      setConfig(next);
      return next;
    } catch {
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let mounted = true;
    publicService
      .getPublicConfig({ signal: controller.signal })
      .then((res) => {
        if (mounted && res?.data) {
          setConfig(res.data);
        }
      })
      .catch(() => null)
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
      controller.abort();
    };
  }, []);

  const refreshConfig = useCallback(() => loadConfig({ force: true }), [loadConfig]);
  useColdStartRecoveryRefresh(refreshConfig);

  const value = useMemo(
    () => ({
      config,
      siteSettings: config?.siteSettings || {},
      notes: config?.notes || {},
      membershipFeeEnabled: Boolean(config?.membershipFeeEnabled),
      loading,
      refreshConfig,
    }),
    [config, loading, refreshConfig],
  );

  return <PublicConfigContext.Provider value={value}>{children}</PublicConfigContext.Provider>;
}

/**
 * Consumes app-wide public configuration when wrapped in PublicConfigProvider,
 * or safely deduplicates per-mount fetches in isolated component unit tests.
 */
export function usePublicConfig() {
  const ctx = useContext(PublicConfigContext);
  const [fallbackConfig, setFallbackConfig] = useState(null);
  const [fallbackLoading, setFallbackLoading] = useState(!ctx);

  useEffect(() => {
    if (ctx) return undefined;
    let mounted = true;
    publicService
      .getPublicConfig()
      .then((res) => {
        if (mounted && res?.data) {
          setFallbackConfig(res.data);
        }
      })
      .catch(() => null)
      .finally(() => {
        if (mounted) setFallbackLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [ctx]);

  const fallbackRefresh = useCallback(async () => {
    resetPublicConfigInFlight();
    try {
      const res = await publicService.getPublicConfig();
      const next = res?.data || null;
      setFallbackConfig(next);
      return next;
    } catch {
      return null;
    }
  }, []);

  if (ctx) {
    return ctx;
  }

  return {
    config: fallbackConfig,
    siteSettings: fallbackConfig?.siteSettings || {},
    notes: fallbackConfig?.notes || {},
    membershipFeeEnabled: Boolean(fallbackConfig?.membershipFeeEnabled),
    loading: fallbackLoading,
    refreshConfig: fallbackRefresh,
  };
}
