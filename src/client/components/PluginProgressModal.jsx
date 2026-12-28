import { Modal } from './Modal.jsx';
import { useT } from '../t-context.js';

/** Blocks the settings page while a plugin install/upgrade runs; installs can be cancelled by requestId. */
export function PluginProgressModal({ action, plugin, cancelling = false, onCancel = null }) {
  const t = useT();
  const isInstall = action === 'install';
  return (
    <Modal
      title={isInstall ? t('installingTitle') : t('upgradingTitle')}
      onClose={() => {}}
      busy
      footer={onCancel ? (
        <button type="button" className="dsh-sync-btn" onClick={onCancel} disabled={cancelling}>
          {cancelling ? <span className="dsh-sync-spinner" aria-hidden="true" /> : null}
          {cancelling ? t('cancellingInstall') : t('cancelInstall')}
        </button>
      ) : null}
    >
      <div className="dsh-sync-loading">
        <span className="dsh-sync-spinner" aria-hidden="true" />
        {isInstall ? t('installingMessage', { name: plugin }) : t('upgradingMessage', { name: plugin })}
      </div>
      <p style={{ margin: '10px 0 0', color: 'var(--dsh-sync-text)' }}>{t('actionWaitHint')}</p>
    </Modal>
  );
}