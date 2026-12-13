import { useCallback, useEffect, useState } from 'react';
import {
  ensureBackendReady,
  getBackendReadinessSnapshot,
  subscribeBackendReadiness,
} from '../services/backendReadiness';

export function useBackendReadiness({ autoCheck = true } = {}) {
  const [readiness, setReadiness] = useState(getBackendReadinessSnapshot);

  useEffect(() => {
    const unsubscribe = subscribeBackendReadiness(setReadiness);
    if (autoCheck) {
      ensureBackendReady().catch(() => null);
    }
    return unsubscribe;
  }, [autoCheck]);

  const checkReady = useCallback((options) => ensureBackendReady(options), []);
  const retryReadiness = useCallback(() => ensureBackendReady({ force: true }), []);

  return {
    ...readiness,
    isReady: readiness.status === 'ready',
    isChecking: readiness.status === 'connecting' || readiness.status === 'waking',
    checkReady,
    retryReadiness,
  };
}
