import { useCallback, useEffect, useRef, useState } from 'react';
import {
  COLD_START_RETRY_MAX_WAIT_MS,
  ensureBackendReady,
  getBackendReadinessSnapshot,
  subscribeBackendReadiness,
} from '../services/backendReadiness';

export function useBackendReadiness({ autoCheck = true, maxWaitMs } = {}) {
  const [readiness, setReadiness] = useState(getBackendReadinessSnapshot);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    const unsubscribe = subscribeBackendReadiness(setReadiness);
    if (autoCheck) {
      ensureBackendReady(maxWaitMs ? { maxWaitMs } : {}).catch(() => null);
    }
    return unsubscribe;
  }, [autoCheck, maxWaitMs]);

  useEffect(() => {
    if ((readiness.status !== 'connecting' && readiness.status !== 'waking') || !readiness.startedAt) {
      setElapsedSeconds(0);
      return undefined;
    }
    const updateElapsed = () => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - readiness.startedAt) / 1000)));
    };
    updateElapsed();
    const timer = setInterval(updateElapsed, 1000);
    return () => clearInterval(timer);
  }, [readiness.status, readiness.startedAt]);

  const checkReady = useCallback(
    (options = {}) => ensureBackendReady({ ...(maxWaitMs ? { maxWaitMs } : {}), ...options }),
    [maxWaitMs],
  );

  const retryReadiness = useCallback(() => {
    const fallbackMax =
      readiness.trigger === 'cold_start' ? COLD_START_RETRY_MAX_WAIT_MS : maxWaitMs;
    return ensureBackendReady({
      force: true,
      emitRecoveryOnReady: true,
      trigger: readiness.trigger || 'auth',
      ...(fallbackMax ? { maxWaitMs: fallbackMax } : {}),
    });
  }, [maxWaitMs, readiness.trigger]);

  const maxWaitSeconds = Math.round((readiness.maxWaitMs || COLD_START_RETRY_MAX_WAIT_MS) / 1000);

  return {
    ...readiness,
    elapsedSeconds,
    maxWaitSeconds,
    isReady: readiness.status === 'ready',
    isChecking: readiness.status === 'connecting' || readiness.status === 'waking',
    checkReady,
    retryReadiness,
  };
}

/**
 * Re-runs a page/context loader when manual cold-start retry recovers after a timeout.
 */
export function useColdStartRecoveryRefresh(onRecover) {
  const { recoveryEpoch } = useBackendReadiness({ autoCheck: false });
  const lastEpochRef = useRef(recoveryEpoch);
  const callbackRef = useRef(onRecover);
  callbackRef.current = onRecover;

  useEffect(() => {
    if (recoveryEpoch > lastEpochRef.current) {
      lastEpochRef.current = recoveryEpoch;
      callbackRef.current?.();
    }
  }, [recoveryEpoch]);
}

/**
 * Loads public catalog resources with automatic cold-start recovery refresh
 * and manual retry support for SampleBanner fallbacks.
 */
export function usePublicCatalogData(loaderFn, sampleItems) {
  const [state, setState] = useState({ items: [], source: 'api', loading: true });
  const mountedRef = useRef(true);
  const loaderRef = useRef(loaderFn);
  loaderRef.current = loaderFn;
  const sampleRef = useRef(sampleItems);
  sampleRef.current = sampleItems;

  const reload = useCallback(() => {
    setState((prev) => ({ ...prev, loading: true }));
    return loaderRef.current(sampleRef.current).then((res) => {
      if (!mountedRef.current) return null;
      setState({ items: res.items, source: res.source, loading: false });
      return res;
    });
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    reload();
    return () => {
      mountedRef.current = false;
    };
  }, [reload]);

  useColdStartRecoveryRefresh(reload);

  return { state, reload };
}
