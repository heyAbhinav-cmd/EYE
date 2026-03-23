import { useState, useCallback } from 'react';
import ReactDOM from 'react-dom';
import { Z } from '@/styles/zindex';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'default' | 'warning' | 'destructive';
}

interface DialogState {
  options: ConfirmOptions;
  resolve: (confirmed: boolean) => void;
}

// Module-level singleton — one dialog at a time
let _setDialog: ((state: DialogState | null) => void) | null = null;

export function showConfirmDialog(options: ConfirmOptions): Promise<boolean> {
  return new Promise<boolean>(resolve => {
    if (_setDialog) {
      _setDialog({ options, resolve });
    } else {
      // Fallback if provider not mounted
      resolve(window.confirm(options.message));
    }
  });
}

const VARIANT_STYLES = {
  default:     { confirm: { background: 'rgba(0,229,255,0.15)', color: '#00E5FF',           border: '1px solid rgba(0,229,255,0.3)' } },
  warning:     { confirm: { background: 'rgba(251,191,36,0.15)', color: '#fbbf24',           border: '1px solid rgba(251,191,36,0.3)' } },
  destructive: { confirm: { background: 'rgba(239,68,68,0.2)',   color: 'var(--critical)',   border: '1px solid rgba(239,68,68,0.35)' } },
};

export function ConfirmDialogProvider({ children }: { children?: React.ReactNode }) {
  const [dialog, setDialog] = useState<DialogState | null>(null);
  // Register the setter so showConfirmDialog() can reach it
  _setDialog = setDialog;

  const handleConfirm = useCallback(() => {
    dialog?.resolve(true);
    setDialog(null);
  }, [dialog]);

  const handleCancel = useCallback(() => {
    dialog?.resolve(false);
    setDialog(null);
  }, [dialog]);

  return (
    <>
      {children}
      {dialog && ReactDOM.createPortal(
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: Z.OVERLAY,
            background: 'rgba(0,0,0,0.65)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            backdropFilter: 'blur(4px)',
          }}
          onClick={handleCancel}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: 'rgba(10,14,20,0.97)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 14,
              padding: '24px',
              width: 320,
              boxShadow: '0 24px 48px rgba(0,0,0,0.8)',
            }}
          >
            <p style={{ fontSize: 14, fontWeight: 700, color: '#f1f5f9', marginBottom: 10 }}>
              {dialog.options.title}
            </p>
            <p style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.6, marginBottom: 20 }}>
              {dialog.options.message}
            </p>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={handleCancel}
                style={{
                  flex: 1, padding: '8px 0', borderRadius: 8, fontSize: 12,
                  background: 'rgba(255,255,255,0.06)',
                  color: '#94a3b8',
                  border: '1px solid rgba(255,255,255,0.08)',
                  cursor: 'pointer',
                }}
              >
                {dialog.options.cancelLabel ?? 'Cancel'}
              </button>
              <button
                onClick={handleConfirm}
                style={{
                  flex: 1, padding: '8px 0', borderRadius: 8, fontSize: 12, fontWeight: 600,
                  cursor: 'pointer',
                  ...VARIANT_STYLES[dialog.options.variant ?? 'default'].confirm,
                }}
              >
                {dialog.options.confirmLabel ?? 'Confirm'}
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

/** Hook wrapper — no state needed since dialog is module-level singleton */
export function useConfirmDialog() {
  return { showConfirmDialog };
}
