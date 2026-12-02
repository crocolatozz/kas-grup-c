import { useCallback, useEffect, useRef, useState } from 'react';
import { APP_VERSION, compareSemver } from '../config/version';
import type { ToastVariant, UpdateMode, VersionManifest } from '../types/kas';

const POST_UPDATE_STORAGE_KEY = 'kas_grup_c_updated_to';
const LAST_SEEN_VERSION_KEY = 'kas_grup_c_last_seen_version_v1';
const SESSION_DEFERRED_VERSION_KEY = 'kas_grup_c_update_deferred_v1';
const SESSION_LAST_CHECK_AT_KEY = 'kas_grup_c_last_update_check_v1';
const UPDATE_CHECK_COOLDOWN_MS = 10 * 60 * 1000;

export interface UpdatePromptState {
  isOpen: boolean;
  mode: UpdateMode;
  currentVersion: string;
  latestVersion: string;
  minRequiredVersion: string;
  notes?: string;
  changes?: string[];
  isApplying: boolean;
}

export function useAppUpdate(
  showToast: (
    variant: ToastVariant,
    title: string,
    description?: string,
    durationMs?: number
  ) => void,
  suppressPrompt = false
) {
  const [updateState, setUpdateState] = useState<UpdatePromptState>({
    isOpen: false,
    mode: 'optional',
    currentVersion: APP_VERSION,
    latestVersion: APP_VERSION,
    minRequiredVersion: APP_VERSION,
    isApplying: false,
  });

  const hasNotifiedVersionToastRef = useRef(false);
  const pendingPromptRef = useRef<UpdatePromptState | null>(null);
  const suppressPromptRef = useRef(suppressPrompt);
  suppressPromptRef.current = suppressPrompt;

  // Cold-start & post-update toast confirmation (hanya muncul sekali per kenaikan versi)
  useEffect(() => {
    if (hasNotifiedVersionToastRef.current) return;

    try {
      const explicitTarget = localStorage.getItem(POST_UPDATE_STORAGE_KEY);
      const lastSeen = localStorage.getItem(LAST_SEEN_VERSION_KEY);
      const versionChanged = Boolean(lastSeen && lastSeen !== APP_VERSION);

      if (explicitTarget || versionChanged) {
        hasNotifiedVersionToastRef.current = true;
        localStorage.removeItem(POST_UPDATE_STORAGE_KEY);
        localStorage.setItem(LAST_SEEN_VERSION_KEY, APP_VERSION);
        sessionStorage.removeItem(SESSION_DEFERRED_VERSION_KEY);
        showToast(
          'success',
          `Diperbarui ke v${APP_VERSION}`,
          'Versi terbaru Kas Grup C telah aktif.',
          3600
        );
      } else if (lastSeen === null) {
        localStorage.setItem(LAST_SEEN_VERSION_KEY, APP_VERSION);
      }
    } catch {
      // Ignore storage read/write errors
    }
  }, [showToast]);

  // Listen once when a new version activates on this client
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

    const handleControllerChange = () => {
      if (hasNotifiedVersionToastRef.current) return;
      try {
        const lastSeen = localStorage.getItem(LAST_SEEN_VERSION_KEY);
        if (lastSeen && lastSeen !== APP_VERSION) {
          hasNotifiedVersionToastRef.current = true;
          localStorage.setItem(LAST_SEEN_VERSION_KEY, APP_VERSION);
          sessionStorage.removeItem(SESSION_DEFERRED_VERSION_KEY);
          showToast(
            'success',
            `Diperbarui ke v${APP_VERSION}`,
            'Versi terbaru aplikasi telah aktif.',
            3600
          );
        }
      } catch {
        // Ignore storage errors
      }
    };

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
    };
  }, [showToast]);

  // Flush pending update modal cleanly once active form/modal finishes closing
  useEffect(() => {
    if (suppressPrompt || !pendingPromptRef.current) return;
    const queued = pendingPromptRef.current;
    pendingPromptRef.current = null;
    setUpdateState(queued);
  }, [suppressPrompt]);

  const presentPromptIfAllowed = useCallback((nextState: UpdatePromptState) => {
    if (nextState.mode === 'optional') {
      try {
        const deferred = sessionStorage.getItem(SESSION_DEFERRED_VERSION_KEY);
        if (deferred && deferred === nextState.latestVersion) {
          return;
        }
      } catch {
        // Ignore sessionStorage errors
      }
    }

    if (suppressPromptRef.current) {
      pendingPromptRef.current = nextState;
      return;
    }

    setUpdateState(nextState);
  }, []);

  const checkForUpdates = useCallback(
    async (manualCheck = false) => {
      if (!manualCheck) {
        try {
          const lastCheckRaw = sessionStorage.getItem(SESSION_LAST_CHECK_AT_KEY);
          const lastCheckAt = lastCheckRaw ? parseInt(lastCheckRaw, 10) : 0;
          if (Number.isFinite(lastCheckAt) && Date.now() - lastCheckAt < UPDATE_CHECK_COOLDOWN_MS) {
            return;
          }
          sessionStorage.setItem(SESSION_LAST_CHECK_AT_KEY, String(Date.now()));
        } catch {
          // Ignore sessionStorage errors
        }
      }

      try {
        let hasWaitingWorker = false;
        if ('serviceWorker' in navigator) {
          try {
            const reg = await navigator.serviceWorker.getRegistration();
            if (reg) {
              await reg.update().catch(() => undefined);
              hasWaitingWorker = Boolean(reg.waiting);
            }
          } catch {
            // Ignore SW registration inspection errors
          }
        }

        const res = await fetch(`./version.json?t=${Date.now()}`, {
          cache: 'no-store',
        });
        if (!res.ok) {
          if (hasWaitingWorker) {
            presentPromptIfAllowed({
              isOpen: true,
              mode: 'optional',
              currentVersion: APP_VERSION,
              latestVersion: `${APP_VERSION}-baru`,
              minRequiredVersion: APP_VERSION,
              changes: [
                'Versi aplikasi terbaru sudah siap dipasang tanpa mengganggu data yang sedang disimpan.',
              ],
              isApplying: false,
            });
          }
          return;
        }

        const manifest = (await res.json()) as Partial<VersionManifest>;
        const latestVersion = manifest.latestVersion || manifest.version || APP_VERSION;
        const minRequiredVersion = manifest.minRequiredVersion || APP_VERSION;

        const belowMinimum = compareSemver(APP_VERSION, minRequiredVersion) < 0;
        const hasNewer = compareSemver(APP_VERSION, latestVersion) < 0;

        if (belowMinimum || hasNewer || hasWaitingWorker) {
          const effectiveMode: UpdateMode =
            belowMinimum || manifest.updateMode === 'forced' ? 'forced' : 'optional';

          presentPromptIfAllowed({
            isOpen: true,
            mode: effectiveMode,
            currentVersion: APP_VERSION,
            latestVersion,
            minRequiredVersion,
            notes: manifest.notes,
            changes: Array.isArray(manifest.changes) ? manifest.changes : undefined,
            isApplying: false,
          });
        } else if (manualCheck) {
          showToast('info', `Aplikasi sudah versi terbaru (v${APP_VERSION})`);
        }
      } catch {
        if (manualCheck) {
          showToast('warning', 'Gagal memeriksa pembaruan', 'Periksa koneksi internet Anda.');
        }
      }
    },
    [presentPromptIfAllowed, showToast]
  );

  useEffect(() => {
    // Only check metadata version.json without forcing reload
    void checkForUpdates(false);
  }, [checkForUpdates]);

  const dismissOptionalUpdate = useCallback(() => {
    setUpdateState((prev) => {
      if (prev.mode === 'forced') return prev;
      try {
        sessionStorage.setItem(SESSION_DEFERRED_VERSION_KEY, prev.latestVersion);
      } catch {
        // Ignore sessionStorage errors
      }
      return { ...prev, isOpen: false };
    });
  }, []);

  const applyUpdate = useCallback(async () => {
    setUpdateState((prev) => ({ ...prev, isApplying: true }));
    try {
      localStorage.setItem(
        POST_UPDATE_STORAGE_KEY,
        updateState.latestVersion || APP_VERSION
      );
      sessionStorage.removeItem(SESSION_DEFERRED_VERSION_KEY);
    } catch {
      // Ignore storage write errors
    }

    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          await reg.update().catch(() => undefined);
          if (reg.waiting) {
            reg.waiting.postMessage({ type: 'APPLY_UPDATE' });
          } else if (reg.active) {
            reg.active.postMessage({ type: 'APPLY_UPDATE' });
          }
        }
      }

      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter((key) => key.startsWith('kas-grup-c-'))
            .map((key) => caches.delete(key))
        );
      }
    } catch {
      // Proceed to reload even if SW cleanup encounters a partial error
    }

    window.location.reload();
  }, [updateState.latestVersion]);

  return {
    updateState,
    checkForUpdates,
    dismissOptionalUpdate,
    applyUpdate,
  };
}
