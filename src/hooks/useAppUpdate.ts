import { useEffect, useRef } from 'react';
import { APP_VERSION } from '../config/version';

const SW_RELOAD_GUARD_KEY = 'kas_grup_c_sw_reloaded_version_v1';

/**
 * Background forced Service Worker auto-update without UI modals or toasts.
 * Guards against reload loops (once per version/session) and defers reload while
 * a transaction or PIN input modal is active.
 */
export function useAppUpdate(suppressReload = false) {
  const suppressReloadRef = useRef(suppressReload);
  suppressReloadRef.current = suppressReload;

  const pendingReloadRef = useRef(false);
  const hasReloadedRef = useRef(false);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

    // Only treat controllerchange as an update when an active controller existed on load
    const hadController = Boolean(navigator.serviceWorker.controller);

    const triggerGuardedReload = () => {
      if (hasReloadedRef.current) return;
      try {
        if (sessionStorage.getItem(SW_RELOAD_GUARD_KEY) === APP_VERSION) {
          return;
        }
        sessionStorage.setItem(SW_RELOAD_GUARD_KEY, APP_VERSION);
      } catch {
        // Fallback to in-memory guard if sessionStorage is unavailable
      }
      hasReloadedRef.current = true;
      window.location.reload();
    };

    const handleControllerChange = () => {
      if (!hadController) return;
      if (suppressReloadRef.current) {
        pendingReloadRef.current = true;
        return;
      }
      triggerGuardedReload();
    };

    const activateWaitingWorker = (reg: ServiceWorkerRegistration) => {
      if (reg.waiting) {
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      }
    };

    const checkWorkerUpdate = () => {
      navigator.serviceWorker
        .getRegistration()
        .then((reg) => {
          if (!reg) return;
          activateWaitingWorker(reg);
          return reg.update().then(() => {
            activateWaitingWorker(reg);
          });
        })
        .catch(() => undefined);
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkWorkerUpdate();
      }
    };

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
    checkWorkerUpdate();

    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  // Apply deferred update reload cleanly once active form/modal finishes closing
  useEffect(() => {
    if (suppressReload || !pendingReloadRef.current || hasReloadedRef.current) return;
    pendingReloadRef.current = false;
    try {
      if (sessionStorage.getItem(SW_RELOAD_GUARD_KEY) === APP_VERSION) {
        return;
      }
      sessionStorage.setItem(SW_RELOAD_GUARD_KEY, APP_VERSION);
    } catch {
      // Ignore storage errors
    }
    hasReloadedRef.current = true;
    window.location.reload();
  }, [suppressReload]);
}
