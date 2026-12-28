import { Modal } from './Modal.jsx';
import { useT } from '../t-context.js';

export function ConfirmModal({ title, message, confirmLabel, cancelLabel, danger = false, busy = false, error = '', onConfirm, onCancel, children }) {
  const t = useT();
  return (
    <Modal
      title={title || t('ok')}
      onClose={onCancel}
      busy={busy}
      footer={(
        <>
          <button type="button" className="dsh-sync-btn" onClick={onCancel} disabled={busy}>{cancelLabel || t('cancel')}</button>
          <button type="button" className={`dsh-sync-btn${danger ? ' is-danger' : ' is-primary'}`} onClick={onConfirm} disabled={busy}>
            {busy ? <span className="dsh-sync-spinner" aria-hidden="true" /> : null}
            {confirmLabel || t('ok')}
          </button>
        </>
      )}
    >
      <p style={{ margin: 0, color: 'var(--dsh-sync-text)' }}>{message}</p>
      {children}
      {error ? <div className="dsh-sync-notice is-danger" role="alert">{error}</div> : null}
    </Modal>
  );
}
