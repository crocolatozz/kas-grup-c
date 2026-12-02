import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Prevent iOS Safari pinch-to-zoom gestures for native PWA feel
const preventGestureZoom = (e: Event) => {
  e.preventDefault();
};
document.addEventListener('gesturestart', preventGestureZoom, { passive: false });
document.addEventListener('gesturechange', preventGestureZoom, { passive: false });

// Register Service Worker with automatic background forced update
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js', { scope: './', updateViaCache: 'none' })
      .catch(() => {
        // Ignore SW registration failure in unsupported environments
      });
  });
}

// Fade out static PNG splash screen cleanly once React mounts
const rootEl = document.getElementById('root')!;
createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>
);

requestAnimationFrame(() => {
  const splash = document.getElementById('app-splash');
  if (splash) {
    splash.style.opacity = '0';
    window.setTimeout(() => {
      splash.remove();
    }, 300);
  }
});
