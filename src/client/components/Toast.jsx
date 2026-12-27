import { useT } from '../t-context.js';

export function ToastStack({ toasts, onDismiss }) {
  const t = useT();
  if (!Array.isArray(toasts) || toasts.length === 0) return null;
  return (
    <div className="dsh-sync-toasts" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`dsh-sync-toast is-${toast.kind || 'info'}`}>
          <div className="dsh-sync-toast-text">{toast.text}</div>
          <button type="button" className="dsh-sync-toast-close" aria-label={t('dismiss')} title={t('dismiss')} onClick={() => onDismiss?.(toast.id)}>✕</button>
        </div>
      ))}
    </div>
  );
}
