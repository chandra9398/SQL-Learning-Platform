import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAppStore } from '@/store/useAppStore';

export function ToastHost() {
  const toasts = useAppStore((s) => s.toasts);
  const dismissToast = useAppStore((s) => s.dismissToast);

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 18,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 80,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        pointerEvents: 'none',
        maxWidth: 'calc(100vw - 24px)',
      }}
    >
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            role="status"
            style={{
              pointerEvents: 'auto',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '9px 14px',
              borderRadius: 11,
              border: `1.5px solid ${
                t.tone === 'ok'
                  ? 'var(--ok)'
                  : t.tone === 'warn'
                    ? 'var(--warn)'
                    : 'var(--edge)'
              }`,
              background:
                t.tone === 'ok'
                  ? 'var(--ok-soft)'
                  : t.tone === 'warn'
                    ? 'var(--warn-soft)'
                    : 'var(--surface)',
              color:
                t.tone === 'ok'
                  ? 'var(--ok)'
                  : t.tone === 'warn'
                    ? 'var(--warn)'
                    : 'var(--ink)',
              boxShadow: '3px 3px 0 rgba(31,29,26,0.16)',
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            <span>{t.text}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              style={{
                display: 'inline-flex',
                border: 'none',
                background: 'transparent',
                color: 'inherit',
                cursor: 'pointer',
                padding: 2,
                opacity: 0.7,
              }}
            >
              <X size={14} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
