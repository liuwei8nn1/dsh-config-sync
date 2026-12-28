import { Modal } from './Modal.jsx';
import { ActionDetails } from './ActionDetails.jsx';
import { useT } from '../t-context.js';

/** Blocks the settings page while a plugin install/upgrade runs; failures stay open with details. */
export function PluginProgressModal({
  action, plugin, cancelling = false, onCancel = null, failure = null, onClose = null, details = null,
}) {
  const t = useT();
  const isInstall = action === 'install';
  const failed = !!(failure && typeof failure === 'object');
  const shownDetails = (failed && failure.details) || details || null;
  return (
    <Modal
      title={failed
        ? (isInstall ? t('installFailedTitle') : t('upgradeFailedTitle'))
        : (isInstall ? t('installingTitle') : t('upgradingTitle'))}
      onClose={failed ? onClose : () => {}}
      busy={!failed}
      footer={failed ? (
        <button type="button" className="dsh-sync-btn is-primary" onClick={onClose}>
          {t('close')}
        </button>
      ) : onCancel ? (
        <button type="button" className="dsh-sync-btn" onClick={onCancel} disabled={cancelling}>
          {cancelling ? <span className="dsh-sync-spinner" aria-hidden="true" /> : null}
          {cancelling ? t('cancellingInstall') : t('cancelInstall')}
        </button>
      ) : null}
    >
      {failed ? (
        <div className="dsh-sync-notice is-danger" role="alert">{failure.message || t('errorGeneric')}</div>
      ) : (
        <>
          <div className="dsh-sync-loading">
            <span className="dsh-sync-spinner" aria-hidden="true" />
            {isInstall ? t('installingMessage', { name: plugin }) : t('upgradingMessage', { name: plugin })}
          </div>
          <p style={{ margin: '10px 0 0', color: 'var(--dsh-sync-text)' }}>{t('actionWaitHint')}</p>
        </>
      )}
      <ActionDetails details={shownDetails} />
    </Modal>
  );
}