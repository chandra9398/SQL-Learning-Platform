import { useEffect } from 'react';

interface ShortcutHandlers {
  onSearch?: () => void;
  onAutoplay?: () => void;
  onReplay?: () => void;
  onResetView?: () => void;
  onPrevStep?: () => void;
  onNextStep?: () => void;
  onEscape?: () => void;
}

export function useKeyboardShortcuts(handlers: ShortcutHandlers) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        handlers.onSearch?.();
        return;
      }

      if (e.key === 'Escape') {
        handlers.onEscape?.();
        return;
      }

      if (inInput) return;

      const k = e.key.toLowerCase();
      if (k === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        handlers.onSearch?.();
      } else if (k === 'p') {
        handlers.onAutoplay?.();
      } else if (k === 'r' && !e.ctrlKey && !e.metaKey) {
        handlers.onReplay?.();
      } else if (k === 'f' && !e.ctrlKey && !e.metaKey) {
        handlers.onResetView?.();
      } else if (e.key === 'ArrowLeft') {
        handlers.onPrevStep?.();
      } else if (e.key === 'ArrowRight') {
        handlers.onNextStep?.();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlers]);
}
