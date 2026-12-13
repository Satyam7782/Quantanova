import { apiRequest } from './apiClient';

export const READINESS_MAX_WAIT_MS = 240000;
export const READINESS_ATTEMPT_TIMEOUT_MS = 15000;
export const READINESS_POLL_INTERVAL_MS = 3000;
export const READINESS_WAKEUP_THRESHOLD_MS = 1500;
export const READINESS_FRESH_WINDOW_MS = 15000;

export const READINESS_MESSAGES = {
  connecting: 'Connecting to QuantaNova server...',
  waking: 'Server is waking up. Please wait...',
  ready: 'Server ready. You can now sign in.',
  error: 'Unable to reach the QuantaNova server. Please try again.',
};

let currentSnapshot = {
  status: 'idle',
  message: '',
  error: '',
  readyAt: 0,
};

let inFlightPromise = null;
let activeController = null;
const listeners = new Set();

function publish(next) {
  currentSnapshot = next;
  listeners.forEach((listener) => listener(currentSnapshot));
}

function abortIfIdle() {
  queueMicrotask(() => {
    if (listeners.size === 0 && activeController) {
      activeController.abort();
      activeController = null;
      inFlightPromise = null;
    }
  });
}

function delayWithSignal(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      const abortErr = new Error('Aborted');
      abortErr.name = 'AbortError';
      reject(abortErr);
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    function onAbort() {
      clearTimeout(timer);
      const abortErr = new Error('Aborted');
      abortErr.name = 'AbortError';
      reject(abortErr);
    }
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export function getBackendReadinessSnapshot() {
  return currentSnapshot;
}

export function subscribeBackendReadiness(listener) {
  listeners.add(listener);
  listener(currentSnapshot);
  return () => {
    listeners.delete(listener);
    abortIfIdle();
  };
}

export function resetBackendReadiness() {
  activeController?.abort();
  activeController = null;
  inFlightPromise = null;
  publish({ status: 'idle', message: '', error: '', readyAt: 0 });
}

/**
 * Ensures the Spring Boot backend responds healthy before submitting interactive
 * authentication requests. Deduplicates concurrent health checks and accommodates
 * Render Free cold starts up to 240 seconds.
 */
export function ensureBackendReady(options = {}) {
  const {
    force = false,
    maxWaitMs = READINESS_MAX_WAIT_MS,
    attemptTimeoutMs = READINESS_ATTEMPT_TIMEOUT_MS,
    pollIntervalMs = READINESS_POLL_INTERVAL_MS,
    wakeupThresholdMs = READINESS_WAKEUP_THRESHOLD_MS,
    freshWindowMs = READINESS_FRESH_WINDOW_MS,
  } = options;

  if (
    !force &&
    currentSnapshot.status === 'ready' &&
    Date.now() - currentSnapshot.readyAt < freshWindowMs
  ) {
    return Promise.resolve(true);
  }

  if (inFlightPromise && !force) {
    return inFlightPromise;
  }

  if (force && activeController) {
    activeController.abort();
    activeController = null;
    inFlightPromise = null;
  }

  const controller = new AbortController();
  activeController = controller;

  const startedAt = Date.now();
  publish({
    status: 'connecting',
    message: READINESS_MESSAGES.connecting,
    error: '',
    readyAt: 0,
  });

  const wakeupTimer =
    wakeupThresholdMs > 0
      ? setTimeout(() => {
          if (!controller.signal.aborted && activeController === controller && currentSnapshot.status === 'connecting') {
            publish({
              status: 'waking',
              message: READINESS_MESSAGES.waking,
              error: '',
              readyAt: 0,
            });
          }
        }, wakeupThresholdMs)
      : null;

  const promise = (async () => {
    let lastError = null;
    try {
      while (!controller.signal.aborted) {
        const elapsed = Date.now() - startedAt;
        const remaining = maxWaitMs - elapsed;
        if (remaining <= 0) {
          break;
        }

        const sliceTimeout = Math.min(attemptTimeoutMs, remaining);
        try {
          const res = await apiRequest('/health', {
            method: 'GET',
            skipAuthRetry: true,
            skipAuthHeader: true,
            timeoutMs: sliceTimeout,
            signal: controller.signal,
          });
          if (res?.success !== false) {
            publish({
              status: 'ready',
              message: READINESS_MESSAGES.ready,
              error: '',
              readyAt: Date.now(),
            });
            return true;
          }
          lastError = new Error(res?.message || 'Backend reported an unhealthy status.');
        } catch (err) {
          if (controller.signal.aborted && !err?.isTimeout) {
            throw err;
          }
          lastError = err;
        }

        if (controller.signal.aborted) {
          break;
        }

        if (Date.now() - startedAt >= maxWaitMs) {
          break;
        }

        if (currentSnapshot.status !== 'waking') {
          publish({
            status: 'waking',
            message: READINESS_MESSAGES.waking,
            error: '',
            readyAt: 0,
          });
        }

        const waitMs = Math.min(pollIntervalMs, Math.max(0, maxWaitMs - (Date.now() - startedAt)));
        if (waitMs > 0) {
          await delayWithSignal(waitMs, controller.signal);
        }
      }

      if (controller.signal.aborted) {
        const abortErr = new Error('Server readiness check cancelled.');
        abortErr.name = 'AbortError';
        throw abortErr;
      }

      const timeoutError = new Error(
        lastError?.isTimeout
          ? 'The QuantaNova server did not finish starting within 240 seconds. Please retry.'
          : lastError?.message || READINESS_MESSAGES.error,
      );
      timeoutError.code = lastError?.isTimeout ? 'SERVER_STARTUP_TIMEOUT' : lastError?.code || 'SERVER_UNAVAILABLE';
      publish({
        status: 'error',
        message: timeoutError.message,
        error: timeoutError.message,
        readyAt: 0,
      });
      throw timeoutError;
    } catch (err) {
      if (err?.name === 'AbortError' && controller.signal.aborted) {
        throw err;
      }
      if (currentSnapshot.status !== 'error') {
        const msg = err?.message || READINESS_MESSAGES.error;
        publish({ status: 'error', message: msg, error: msg, readyAt: 0 });
      }
      throw err;
    } finally {
      if (wakeupTimer !== null) {
        clearTimeout(wakeupTimer);
      }
      if (activeController === controller) {
        activeController = null;
        inFlightPromise = null;
      }
    }
  })();

  inFlightPromise = promise;
  return promise;
}
