import { useCallback, useEffect, useState } from 'react';
import { APP_VERSION, compareSemver } from '../config/version';
import type { ToastVariant, UpdateMode, VersionManifest } from '../types/kas';

const POST_UPDATE_STORAGE_KEY = 'kas_grup_c_updated_to';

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
  showToast: (variant: ToastVariant, title: string, description?: string) => void
) {
  const [updateState, setUpdateState] = useState<UpdatePromptState>({
    isOpen: false,
    mode: 'optional',
    currentVersion: APP_VERSION,
    latestVersion: APP_VERSION,
    minRequiredVersion: APP_VERSION,
    isApplying: false,
  });

  // Post-update toast confirmation after reload
  useEffect(() => {
    try {
      const updatedVersion = localStorage.getItem(POST_UPDATE_STORAGE_KEY);
      if (updatedVersion) {
        localStorage.removeItem(POST_UPDATE_STORAGE_KEY);
        showToast(
          'success',
          `Berhasil diperbarui ke v${APP_VERSION}`,
          'Semua aset aplikasi terbaru telah dimuat.'
        );
      }
    } catch {
      // Ignore storage read errors
    }
  }, [showToast]);

  const checkForUpdates = useCallback(async (manualCheck = false) => {
    try {
      const res = await fetch(`./version.json?t=${Date.now()}`, {
        cache: 'no-store',
      });
      if (!res.ok) return;

      const manifest = (await res.json()) as Partial<VersionManifest>;
      const latestVersion = manifest.latestVersion || manifest.version || APP_VERSION;
      const minRequiredVersion = manifest.minRequiredVersion || APP_VERSION;

      const belowMinimum = compareSemver(APP_VERSION, minRequiredVersion) < 0;
      const hasNewer = compareSemver(APP_VERSION, latestVersion) < 0;

      if (belowMinimum || hasNewer) {
        const effectiveMode: UpdateMode =
          belowMinimum || manifest.updateMode === 'forced' ? 'forced' : 'optional';

        setUpdateState({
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
  }, [showToast]);

  useEffect(() => {
    // Only check metadata version.json without downloading assets in background
    void checkForUpdates(false);
  }, [checkForUpdates]);

  const dismissOptionalUpdate = useCallback(() => {
    setUpdateState((prev) => {
      if (prev.mode === 'forced') return prev;
      return { ...prev, isOpen: false };
    });
  }, []);

  const applyUpdate = useCallback(async () => {
    setUpdateState((prev) => ({ ...prev, isApplying: true }));
    try {
      localStorage.setItem(POST_UPDATE_STORAGE_KEY, updateState.latestVersion || APP_VERSION);
    } catch {
      // Ignore storage write errors
    }

    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          await reg.update();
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
