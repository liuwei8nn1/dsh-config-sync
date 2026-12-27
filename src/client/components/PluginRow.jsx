import { toneForConfigState, toneForDataState } from '../helpers.js';
import { useT } from '../t-context.js';

const CONFIG_LABEL = {
  none: 'stateConfigNone',
  equal: 'stateConfigEqual',
  'remote-changed': 'stateConfigRemoteChanged',
  'local-changed': 'stateConfigLocalChanged',
  conflict: 'stateConfigConflict',
  'version-conflict': 'stateConfigVersionConflict',
  unsyncable: 'stateConfigUnsyncable',
  'missing-local-plugin': 'stateConfigMissingLocal',
};

const DATA_LABEL = {
  none: 'stateDataNone',
  equal: 'stateDataEqual',
  'remote-changed': 'stateDataRemoteChanged',
  'local-changed': 'stateDataLocalChanged',
  diverged: 'stateDataDiverged',
  conflict: 'stateDataConflict',
  'needs-passphrase': 'stateDataNeedsPassphrase',
};

function versionText(v, t) {
  return typeof v === 'string' && v !== '' ? v : t('versionUnknown');
}

export function PluginRow({ row, sel, onToggle, busy, onAction, onOpenDiff, onRemoveRequest, remoteLoaded = true }) {
  const t = useT();
  const isLocalPath = !!row.localPathOnly;
  const local = row.local || null;
  const remote = row.remote || null;
  const cfg = row.config || { state: 'none' };
  const data = row.data || { state: 'none' };
  const cfgKey = CONFIG_LABEL[cfg.state] || 'stateConfigNone';
  const dataKey = DATA_LABEL[data.state] || 'stateDataNone';
  const both = !!local && !!remote && !isLocalPath;
  const checkboxEnabled = remoteLoaded && !isLocalPath && (!!local || !!remote);
  const canOpenCfg = !isLocalPath && !!remote && cfg.state !== 'none';
  const canOpenData = !isLocalPath && !!remote && data.state !== 'none';
  const checkedConfig = !!(sel && sel.config);
  const checkedData = !!(sel && sel.data);

  return (
    <tr className={isLocalPath ? 'is-local-path' : undefined}>
      <td data-label={t('colPlugin')}>
        <div className="dsh-sync-cell">
          <div className="dsh-sync-plugin-name">{row.name}</div>
          <div className="dsh-sync-meta-line">
            {isLocalPath ? <span className="dsh-sync-badge is-neutral">{t('badgeLocalOnly')}</span> : null}
            {!isLocalPath && !local && remote ? <span className="dsh-sync-badge is-info">{t('badgeRemoteOnly')}</span> : null}
            {!isLocalPath && local && !remote ? <span className="dsh-sync-badge is-neutral">{t('badgeLocalOnlyNoRemote')}</span> : null}
            {both ? <span className="dsh-sync-badge is-ok">{t('badgeInstalled')}</span> : null}
          </div>
          {local && local.spec ? <div className="dsh-sync-sub dsh-sync-mono" style={{ marginTop: 2, wordBreak: 'break-all' }}>{local.spec}</div> : null}
        </div>
      </td>
      <td data-label={t('colVersionState')}>
        <div className="dsh-sync-cell">
          <div className="dsh-sync-meta-line" style={{ marginTop: 0 }}>
            <span className="dsh-sync-version">{t('localVersion')} {versionText(local && local.version, t)}</span>
            <span className="dsh-sync-arrow">→</span>
            <span className="dsh-sync-version">{t('remoteVersion')} {versionText(remote && remote.version, t)}</span>
            {row.versionCompare === 'remote-newer' ? <span className="dsh-sync-badge is-info">{t('upgrade')}</span> : null}
            {row.versionCompare === 'local-newer' ? <span className="dsh-sync-badge is-warn">local &gt; remote</span> : null}
            {row.versionCompare === 'incomparable' ? <span className="dsh-sync-badge is-muted">≠ semver</span> : null}
          </div>
          <div className="dsh-sync-meta-line">
            {local ? <span>{t('localVersion')} {local.enabled ? t('enabled') : t('disabled')}</span> : null}
            {remote ? <span>{t('remoteVersion')} {remote.enabled ? t('enabled') : t('disabled')}</span> : null}
            {row.enabledMismatch ? <span className="dsh-sync-badge is-warn">{t('sumEnabledMismatch')}</span> : null}
          </div>
        </div>
      </td>
      <td data-label={t('colConfig')}>
        <div className="dsh-sync-cell">
          {canOpenCfg ? (
            <button
              type="button"
              className={`dsh-sync-badge is-${toneForConfigState(cfg.state)}`}
              onClick={() => onOpenDiff(row.name, 'config')}
              disabled={busy}
              title={t('viewConfigDiff')}
            >
              {t(cfgKey)}
            </button>
          ) : (
            <span className={`dsh-sync-badge is-${isLocalPath ? 'muted' : toneForConfigState(cfg.state)}`}>{t(cfgKey)}</span>
          )}
          {cfg.unsyncable ? <div className="dsh-sync-sub" style={{ marginTop: 4 }}>{t('stateConfigUnsyncable')}</div> : null}
        </div>
      </td>
      <td data-label={t('colData')}>
        <div className="dsh-sync-cell">
          {canOpenData ? (
            <button
              type="button"
              className={`dsh-sync-badge is-${toneForDataState(data.state)}`}
              onClick={() => onOpenDiff(row.name, 'data')}
              disabled={busy}
              title={t('viewDataDiff')}
            >
              {t(dataKey)}
            </button>
          ) : (
            <span className={`dsh-sync-badge is-${isLocalPath ? 'muted' : toneForDataState(data.state)}`}>{t(dataKey)}</span>
          )}
          {data.secretsOmitted > 0 ? (
            <div className="dsh-sync-sub" style={{ marginTop: 4 }}>{t('dataSecretsOmitted', { count: data.secretsOmitted })}</div>
          ) : null}
        </div>
      </td>
      <td data-label={t('colActions')}>
        <div className="dsh-sync-cell dsh-sync-row-actions">
          {row.actions && row.actions.install ? (
            <button type="button" className="dsh-sync-btn is-primary is-small" onClick={() => onAction('install', row.name)} disabled={busy}>{t('install')}</button>
          ) : null}
          {row.actions && row.actions.upgrade ? (
            <button type="button" className="dsh-sync-btn is-primary is-small" onClick={() => onAction('upgrade', row.name)} disabled={busy}>{t('upgrade')}</button>
          ) : null}
          {row.actions && row.actions.setEnabled ? (
            <button type="button" className="dsh-sync-btn is-small" onClick={() => onAction('set-enabled', row.name)} disabled={busy}>
              {remote && remote.enabled ? t('alignEnable') : t('alignDisable')}
            </button>
          ) : null}
          {row.actions && row.actions.remove ? (
            <button type="button" className="dsh-sync-btn is-danger is-small" onClick={() => onRemoveRequest(row.name)} disabled={busy}>{t('remove')}</button>
          ) : null}
          {cfg.conflict || data.conflict ? (
            <button
              type="button"
              className="dsh-sync-btn is-danger is-small"
              onClick={() => onOpenDiff(row.name, cfg.conflict ? 'config' : 'data')}
              disabled={busy}
            >
              {cfg.state === 'version-conflict' && cfg.conflict ? t('resolveVersion') : t('resolveConflict')}
            </button>
          ) : null}
          {canOpenCfg && !cfg.conflict ? (
            <button type="button" className="dsh-sync-btn is-ghost is-small" onClick={() => onOpenDiff(row.name, 'config')} disabled={busy}>{t('viewConfigDiff')}</button>
          ) : null}
          {canOpenData && !data.conflict ? (
            <button type="button" className={`dsh-sync-btn is-small${data.state === 'needs-passphrase' ? '' : ' is-ghost'}`} onClick={() => onOpenDiff(row.name, 'data')} disabled={busy}>{t('viewDataDiff')}</button>
          ) : null}
        </div>
      </td>
      <td data-label={t('colSyncConfig')}>
        <label className={`dsh-sync-check${checkboxEnabled ? '' : ' is-disabled'}`}>
          <input
            type="checkbox"
            checked={checkboxEnabled && checkedConfig}
            disabled={!checkboxEnabled || busy}
            onChange={(e) => onToggle(row.name, 'config', e.target.checked)}
            aria-label={`${t('colSyncConfig')} ${row.name}`}
          />
          <span>{t('colSyncConfig')}</span>
        </label>
      </td>
      <td data-label={t('colSyncData')}>
        <label className={`dsh-sync-check${checkboxEnabled ? '' : ' is-disabled'}`}>
          <input
            type="checkbox"
            checked={checkboxEnabled && checkedData}
            disabled={!checkboxEnabled || busy}
            onChange={(e) => onToggle(row.name, 'data', e.target.checked)}
            aria-label={`${t('colSyncData')} ${row.name}`}
          />
          <span>{t('colSyncData')}</span>
        </label>
      </td>
    </tr>
  );
}
