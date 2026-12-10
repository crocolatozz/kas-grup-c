import { useEffect, useState, type RefObject } from 'react';

let activeLockCount = 0;
let savedHtmlOverflow = '';
let savedHtmlOverscroll = '';
let savedBodyOverflow = '';
let savedBodyOverscroll = '';

function lockDocumentScroll() {
  if (typeof document === 'undefined') return;
  if (activeLockCount === 0) {
    const html = document.documentElement;
    const body = document.body;
    savedHtmlOverflow = html.style.overflow;
    savedHtmlOverscroll = html.style.overscrollBehavior;
    savedBodyOverflow = body.style.overflow;
    savedBodyOverscroll = body.style.overscrollBehavior;

    html.style.overflow = 'hidden';
    html.style.overscrollBehavior = 'none';
    body.style.overflow = 'hidden';
    body.style.overscrollBehavior = 'none';
  }
  activeLockCount += 1;
}

function unlockDocumentScroll() {
  if (typeof document === 'undefined') return;
  activeLockCount = Math.max(0, activeLockCount - 1);
  if (activeLockCount === 0) {
    const html = document.documentElement;
    const body = document.body;
    html.style.overflow = savedHtmlOverflow;
    html.style.overscrollBehavior = savedHtmlOverscroll;
    body.style.overflow = savedBodyOverflow;
    body.style.overscrollBehavior = savedBodyOverscroll;
  }
}

export interface KeyboardInsets {
  top: number;
  bottom: number;
}

interface UseModalLockOptions {
  isOpen: boolean;
  backdropRef: RefObject<HTMLDivElement | null>;
  scrollContainerRef?: RefObject<HTMLDivElement | null>;
  trackKeyboard?: boolean;
}

/**
 * Mengunci scroll latar belakang untuk seluruh pop-up modal tanpa mengubah `body.position`
 * (mencegah balok hitam iOS PWA di safe-area bawah) dan menyesuaikan padding viewport keyboard.
 */
export function useModalLock({
  isOpen,
  backdropRef,
  scrollContainerRef,
  trackKeyboard = false,
}: UseModalLockOptions): KeyboardInsets {
  const [keyboardInsets, setKeyboardInsets] = useState<KeyboardInsets>({ top: 0, bottom: 0 });

  useEffect(() => {
    if (!isOpen) {
      setKeyboardInsets({ top: 0, bottom: 0 });
      return;
    }

    lockDocumentScroll();

    const updateKeyboardInsets = () => {
      if (!trackKeyboard) return;
      const vv = window.visualViewport;
      if (!vv) {
        setKeyboardInsets({ top: 0, bottom: 0 });
        return;
      }

      const layoutHeight = document.documentElement.clientHeight || window.innerHeight;
      const occludedHeight = Math.round(layoutHeight - vv.height);
      if (occludedHeight > 120) {
        const top = Math.max(0, Math.round(vv.offsetTop));
        const bottom = Math.max(0, Math.round(layoutHeight - vv.height - vv.offsetTop));
        setKeyboardInsets({ top, bottom });
      } else {
        setKeyboardInsets({ top: 0, bottom: 0 });
      }
    };

    if (trackKeyboard) {
      updateKeyboardInsets();
      window.visualViewport?.addEventListener('resize', updateKeyboardInsets);
      window.visualViewport?.addEventListener('scroll', updateKeyboardInsets);
    }

    let lastTouchY = 0;
    const backdropEl = backdropRef.current;

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        lastTouchY = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      const contentEl = scrollContainerRef?.current;
      if (contentEl && e.target instanceof Node && contentEl.contains(e.target)) {
        const canScroll = contentEl.scrollHeight > contentEl.clientHeight + 1;
        if (canScroll && e.touches.length === 1) {
          const currentY = e.touches[0].clientY;
          const deltaY = currentY - lastTouchY;
          lastTouchY = currentY;

          const atTop = contentEl.scrollTop <= 0;
          const atBottom =
            contentEl.scrollTop + contentEl.clientHeight >= contentEl.scrollHeight - 1;

          if ((atTop && deltaY > 0) || (atBottom && deltaY < 0)) {
            e.preventDefault();
          }
          return;
        }
      }
      e.preventDefault();
    };

    backdropEl?.addEventListener('touchstart', handleTouchStart, { passive: true });
    backdropEl?.addEventListener('touchmove', handleTouchMove, { passive: false });

    return () => {
      backdropEl?.removeEventListener('touchstart', handleTouchStart);
      backdropEl?.removeEventListener('touchmove', handleTouchMove);
      if (trackKeyboard) {
        window.visualViewport?.removeEventListener('resize', updateKeyboardInsets);
        window.visualViewport?.removeEventListener('scroll', updateKeyboardInsets);
      }
      unlockDocumentScroll();
      setKeyboardInsets({ top: 0, bottom: 0 });
    };
  }, [isOpen, backdropRef, scrollContainerRef, trackKeyboard]);

  return keyboardInsets;
}
