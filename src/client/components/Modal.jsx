import { useEffect, useRef } from 'react';
import { useT } from '../t-context.js';

/** Accessible modal shell: role=dialog, Escape closes, backdrop click closes, focus starts on Close. */
export function Modal({ title, subtitle, onClose, wide = false, children, footer, busy = false }) {
  const t = useT();
  const closeRef = useRef(null);
  useEffect(() => {
    const prev = typeof document !== 'undefined' ? document.activeElement : null;
    try { closeRef.current?.focus?.(); } catch { /* ignore */ }
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) {
        e.stopPropagation();
        try { onClose?.(); } catch { /* ignore */ }
      }
    };
    try { document.addEventListener('keydown', onKey, true); } catch { /* ignore */ }
    return () => {
      try { document.removeEventListener('keydown', onKey, true); } catch { /* ignore */ }
      try { if (prev && typeof prev.focus === 'function') prev.focus(); } catch { /* ignore */ }
    };
  }, [busy, onClose]);
  return (
    <div
      className="dsh-sync-modal-backdrop"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose?.(); }}
    >
      <div
        className={`dsh-sync-modal${wide ? ' is-wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : undefined}
      >
        <div className="dsh-sync-modal-head">
          <div style={{ minWidth: 0 }}>
            <h3 className="dsh-sync-modal-title">{title}</h3>
            {subtitle ? <p className="dsh-sync-modal-sub">{subtitle}</p> : null}
          </div>
          <button ref={closeRef} type="button" className="dsh-sync-btn is-ghost is-icon" aria-label={t('close')} title={t('close')} onClick={onClose} disabled={busy}>✕</button>
        </div>
        <div className="dsh-sync-modal-body">{children}</div>
        {footer ? <div className="dsh-sync-modal-foot">{footer}</div> : null}
      </div>
    </div>
  );
}
