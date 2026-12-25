const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export const READINESS_MAX_WAIT_MS = 240000;
export const COLD_START_RETRY_MAX_WAIT_MS = 180000;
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
  startedAt: 0,
  maxWaitMs: READINESS_MAX_WAIT_MS,
  trigger: 'auth',
  recoveryEpoch: 0,
};

let inFlightPromise = null;
let activeController = null;
let activeRecoveryWaiters = 0;
let recoveryEpochCounter = 0;
const listeners = new Set();

function publish(next) {
  currentSnapshot = next;
  listeners.forEach((listener) => listener(currentSnapshot));
}

function abortIfIdle() {
  queueMicrotask(() => {
    if (listeners.size === 0 && activeRecoveryWaiters === 0 && activeController) {
      activeController.abort();
      activeController = null;
      inFlightPromise = null;
    }
  });
}

function createAbortError(message = 'Aborted') {
  const abortErr = new Error(message);
  abortErr.name = 'AbortError';
  return abortErr;
}

function delayWithSignal(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(createAbortError());
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    function onAbort() {
      clearTimeout(timer);
      reject(createAbortError());
    }
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function probeHealthEndpoint(timeoutMs, externalSignal) {
  const controller = new AbortController();
  let timedOut = false;
  let timeoutId = null;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  if (timeoutMs > 0) {
    timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
  }

  try {
    const response = await fetch(`${API_BASE_URL}/health`, {
      method: 'GET',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
    });

    const contentType = response.headers?.get?.('content-type') || '';
    const payload = contentType.includes('application/json')
      ? await response.json().catch(() => null)
      : await response.text().catch(() => null);

    if (!response.ok) {
      const error = new Error(payload?.message || 'Request failed');
      error.status = response.status;
      error.code = payload?.code || 'REQUEST_ERROR';
      throw error;
    }
    return payload;
  } catch (err) {
    if (timedOut) {
      const timeoutError = new Error('Request timed out while waiting for the server. Please try again.');
      timeoutError.code = 'REQUEST_TIMEOUT';
      timeoutError.isTimeout = true;
      throw timeoutError;
    }
    throw err;
  } finally {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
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
  activeRecoveryWaiters = 0;
  recoveryEpochCounter = 0;
  publish({
    status: 'idle',
    message: '',
    error: '',
    readyAt: 0,
    startedAt: 0,
    maxWaitMs: READINESS_MAX_WAIT_MS,
    trigger: 'auth',
    recoveryEpoch: 0,
  });
}

/**
 * Ensures the Spring Boot backend responds healthy before submitting interactive
 * authentication requests or replaying idempotent reads after cold-start failures.
 * Deduplicates concurrent health checks within the active readiness budget.
 */
export function ensureBackendReady(options = {}) {
  const {
    force = false,
    maxWaitMs = READINESS_MAX_WAIT_MS,
    attemptTimeoutMs = READINESS_ATTEMPT_TIMEOUT_MS,
    pollIntervalMs = READINESS_POLL_INTERVAL_MS,
    wakeupThresholdMs = READINESS_WAKEUP_THRESHOLD_MS,
    freshWindowMs = READINESS_FRESH_WINDOW_MS,
    trigger = 'auth',
    emitRecoveryOnReady = false,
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

  const wasErrored = currentSnapshot.status === 'error';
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
    startedAt,
    maxWaitMs,
    trigger,
    recoveryEpoch: recoveryEpochCounter,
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
              startedAt,
              maxWaitMs,
              trigger,
              recoveryEpoch: recoveryEpochCounter,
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
          const res = await probeHealthEndpoint(sliceTimeout, controller.signal);
          if (res?.success !== false) {
            if (emitRecoveryOnReady || wasErrored || trigger === 'cold_start') {
              recoveryEpochCounter += 1;
            }
            publish({
              status: 'ready',
              message: READINESS_MESSAGES.ready,
              error: '',
              readyAt: Date.now(),
              startedAt,
              maxWaitMs,
              trigger,
              recoveryEpoch: recoveryEpochCounter,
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
            startedAt,
            maxWaitMs,
            trigger,
            recoveryEpoch: recoveryEpochCounter,
          });
        }

        const waitMs = Math.min(pollIntervalMs, Math.max(0, maxWaitMs - (Date.now() - startedAt)));
        if (waitMs > 0) {
          await delayWithSignal(waitMs, controller.signal);
        }
      }

      if (controller.signal.aborted) {
        throw createAbortError('Server readiness check cancelled.');
      }

      const timeoutSeconds = Math.round(maxWaitMs / 1000);
      const timeoutError = new Error(
        lastError?.isTimeout || lastError?.status === 502 || lastError?.status === 503 || lastError?.status === 504
          ? `The QuantaNova server did not finish starting within ${timeoutSeconds} seconds. Please retry.`
          : lastError?.message || READINESS_MESSAGES.error,
      );
      timeoutError.code =
        lastError?.isTimeout ||
        lastError?.status === 502 ||
        lastError?.status === 503 ||
        lastError?.status === 504 ||
        lastError?.name === 'TypeError'
          ? 'SERVER_STARTUP_TIMEOUT'
          : lastError?.code || 'SERVER_UNAVAILABLE';
      publish({
        status: 'error',
        message: timeoutError.message,
        error: timeoutError.message,
        readyAt: 0,
        startedAt,
        maxWaitMs,
        trigger,
        recoveryEpoch: recoveryEpochCounter,
      });
      throw timeoutError;
    } catch (err) {
      if (err?.name === 'AbortError' && controller.signal.aborted) {
        throw err;
      }
      if (currentSnapshot.status !== 'error') {
        const msg = err?.message || READINESS_MESSAGES.error;
        publish({
          status: 'error',
          message: msg,
          error: msg,
          readyAt: 0,
          startedAt,
          maxWaitMs,
          trigger,
          recoveryEpoch: recoveryEpochCounter,
        });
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

/**
 * Awaits the deduplicated backend readiness loop for automatic GET/HEAD
 * cold-start recovery while isolating per-request AbortSignal cancellation.
 */
export async function acquireColdStartWake({
  signal,
  maxWaitMs = COLD_START_RETRY_MAX_WAIT_MS,
  attemptTimeoutMs = READINESS_ATTEMPT_TIMEOUT_MS,
  pollIntervalMs = READINESS_POLL_INTERVAL_MS,
  wakeupThresholdMs = 0,
  force = false,
} = {}) {
  if (signal?.aborted) {
    throw createAbortError();
  }

  activeRecoveryWaiters += 1;
  try {
    const sharedWake = ensureBackendReady({
      force,
      maxWaitMs,
      attemptTimeoutMs,
      pollIntervalMs,
      wakeupThresholdMs,
      freshWindowMs: force ? 0 : READINESS_FRESH_WINDOW_MS,
      trigger: 'cold_start',
    });

    if (!signal) {
      return await sharedWake;
    }

    return await new Promise((resolve, reject) => {
      const onAbort = () => reject(createAbortError());
      signal.addEventListener('abort', onAbort, { once: true });
      sharedWake.then(
        (val) => {
          signal.removeEventListener('abort', onAbort);
          resolve(val);
        },
        (err) => {
          signal.removeEventListener('abort', onAbort);
          reject(err);
        },
      );
    });
  } finally {
    activeRecoveryWaiters = Math.max(0, activeRecoveryWaiters - 1);
    abortIfIdle();
  }
}
