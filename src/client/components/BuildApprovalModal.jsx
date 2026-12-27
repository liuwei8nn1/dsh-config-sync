import { Modal } from './Modal.jsx';
import { useT } from '../t-context.js';

export function BuildApprovalModal({ pendingBuilds, busy = false, onApprove, onReject }) {
  const t = useT();
  const list = Array.isArray(pendingBuilds) ? pendingBuilds : [];
  return (
    <Modal
      title={t('buildTitle')}
      onClose={onReject}
      busy={busy}
      footer={(
        <>
          <button type="button" className="dsh-sync-btn" onClick={onReject} disabled={busy}>{t('reject')}</button>
          <button type="button" className="dsh-sync-btn is-primary" onClick={onApprove} disabled={busy}>
            {busy ? <span className="dsh-sync-spinner" aria-hidden="true" /> : null}
            {t('approveAndContinue')}
          </button>
        </>
      )}
    >
      <p style={{ margin: 0 }}>{t('buildWarning')}</p>
      <pre className="dsh-sync-builds">{list.join('\n')}</pre>
    </Modal>
  );
}
