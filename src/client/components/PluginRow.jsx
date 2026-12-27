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

function stateBadge({ state, labelKey, tone, canOpen, onOpen, busy, title, sub }) {
  const badgeClass = `dsh-sync-badge is-${tone}`;
  return (
    <div className="dsh-sync-cell dsh-sync-state-cell">
      {canOpen ? (
        <button
          type="button"
          className={`${badgeClass} dsh-sync-badge-btn`}
          onClick={onOpen}
          disabled={busy}
          title={title}
        >
          {labelKey}
        </button>
      ) : (
        <span className={badgeClass}>{labelKey}</span>
      )}
      {sub ? <div className="dsh-sync-sub">{sub}</div> : null}
    </div>
  );
}

export function PluginRow({ row, sel, onToggle, busy, onAction, onOpenDiff, onRemoveRequest, remoteLoaded = true }) {
  const t = useT();
  const isLocalPath = !!row.localPathOnly;
  const local = row.local || null;
  const remote = row.remote || null;
  const cfg = row.config || { state: 'none' };
  const data = row.data || { state: 'none' };
  const cfgKey = t(CONFIG_LABEL[cfg.state] || 'stateConfigNone');
  const dataKey = t(DATA_LABEL[data.state] || 'stateDataNone');
  const both = !!local && !!remote && !isLocalPath;
  const checkboxEnabled = remoteLoaded && !isLocalPath && (!!local || !!remote);
  const canOpenCfg = !isLocalPath && !!remote && cfg.state !== 'none';
  const canOpenData = !isLocalPath && !!remote && data.state !== 'none';
  const checkedConfig = !!(sel && sel.config);
  const checkedData = !!(sel && sel.data);
  // Conflicts only count/show once the aspect is checked for sync; unchecked conflicts stay neutral.
  const cfgConflictShown = !!cfg.conflict && checkedConfig;
  const dataConflictShown = !!data.conflict && checkedData;
  const cfgLabel = cfg.conflict && !checkedConfig ? t('stateUncheckedDiff') : cfgKey;
  const dataLabel = data.conflict && !checkedData ? t('stateUncheckedDiff') : dataKey;
  const cfgTone = isLocalPath ? 'muted' : (cfg.conflict && !checkedConfig ? 'muted' : toneForConfigState(cfg.state));
  const dataTone = isLocalPath ? 'muted' : (data.conflict && !checkedData ? 'muted' : toneForDataState(data.state));

  const versionBadges = [];
  if (isLocalPath) versionBadges.push(<span key="lp" className="dsh-sync-badge is-neutral">{t('badgeLocalOnly')}</span>);
  if (!isLocalPath && !local && remote) versionBadges.push(<span key="ro" className="dsh-sync-badge is-info">{t('badgeRemoteOnly')}</span>);
  if (!isLocalPath && local && !remote) versionBadges.push(<span key="lo" className="dsh-sync-badge is-neutral">{t('badgeLocalOnlyNoRemote')}</span>);
  if (both) versionBadges.push(<span key="in" className="dsh-sync-badge is-ok">{t('badgeInstalled')}</span>);
  if (row.versionCompare === 'remote-newer') versionBadges.push(<span key="up" className="dsh-sync-badge is-info">{t('upgrade')}</span>);
  if (row.versionCompare === 'local-newer') versionBadges.push(<span key="ln" className="dsh-sync-badge is-warn">local &gt; remote</span>);
  if (row.versionCompare === 'incomparable') versionBadges.push(<span key="ic" className="dsh-sync-badge is-muted">≠ semver</span>);
  if (row.enabledMismatch) versionBadges.push(<span key="em" className="dsh-sync-badge is-warn">{t('sumEnabledMismatch')}</span>);

  return (
    <tr className={isLocalPath ? 'is-local-path' : undefined}>
      <td data-label={t('colPlugin')}>
        <div className="dsh-sync-cell">
          <div className="dsh-sync-plugin-name" title={row.name}>{row.name}</div>
          <div className="dsh-sync-meta-line dsh-sync-version-line">
            {local ? (
              <span className="dsh-sync-version">{t('localVersion')} {versionText(local.version, t)}</span>
            ) : null}
            {local && remote ? <span className="dsh-sync-arrow">→</span> : null}
            {remote ? (
              <span className="dsh-sync-version">{t('remoteVersion')} {versionText(remote.version, t)}</span>
            ) : null}
            {local && !isLocalPath && !local.enabled ? <span className="dsh-sync-badge is-muted">{t('disabled')}</span> : null}
          </div>
          {versionBadges.length > 0 ? <div className="dsh-sync-meta-line">{versionBadges}</div> : null}
        </div>
      </td>
      <td data-label={t('colConfig')}>
        {stateBadge({
          state: cfg.state,
          labelKey: cfgLabel,
          tone: cfgTone,
          canOpen: canOpenCfg,
          onOpen: () => onOpenDiff(row.name, 'config'),
          busy,
          title: t('viewConfigDiff'),
          sub: cfg.unsyncable ? t('stateConfigUnsyncable') : null,
        })}
      </td>
      <td data-label={t('colData')}>
        {stateBadge({
          state: data.state,
          labelKey: dataLabel,
          tone: dataTone,
          canOpen: canOpenData,
          onOpen: () => onOpenDiff(row.name, 'data'),
          busy,
          title: t('viewDataDiff'),
          sub: data.secretsOmitted > 0 ? t('dataSecretsOmitted', { count: data.secretsOmitted }) : null,
        })}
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
            <button
              type="button"
              className="dsh-sync-btn is-small"
              onClick={() => onAction('set-enabled', row.name)}
              disabled={busy}
              title={remote && remote.enabled ? t('alignEnable') : t('alignDisable')}
            >
              {remote && remote.enabled ? t('enabled') : t('disabled')}
            </button>
          ) : null}
          {row.actions && row.actions.remove ? (
            <button type="button" className="dsh-sync-btn is-danger is-small" onClick={() => onRemoveRequest(row.name)} disabled={busy}>{t('remove')}</button>
          ) : null}
          {cfgConflictShown || dataConflictShown ? (
            <button
              type="button"
              className="dsh-sync-btn is-danger is-small"
              onClick={() => onOpenDiff(row.name, cfgConflictShown ? 'config' : 'data')}
              disabled={busy}
            >
              {cfgConflictShown && cfg.state === 'version-conflict' ? t('resolveVersion') : t('resolveConflict')}
            </button>
          ) : null}
        </div>
      </td>
      <td data-label={t('colSync')}>
        <div className="dsh-sync-cell dsh-sync-checks">
          <label className={`dsh-sync-check${checkboxEnabled ? '' : ' is-disabled'}`}>
            <input
              type="checkbox"
              checked={checkboxEnabled && checkedConfig}
              disabled={!checkboxEnabled || busy}
              onChange={(e) => onToggle(row.name, 'config', e.target.checked)}
              aria-label={`${t('colSyncConfig')} ${row.name}`}
            />
            <span>{t('colConfig')}</span>
          </label>
          <label className={`dsh-sync-check${checkboxEnabled ? '' : ' is-disabled'}`}>
            <input
              type="checkbox"
              checked={checkboxEnabled && checkedData}
              disabled={!checkboxEnabled || busy}
              onChange={(e) => onToggle(row.name, 'data', e.target.checked)}
              aria-label={`${t('colSyncData')} ${row.name}`}
            />
            <span>{t('colData')}</span>
          </label>
        </div>
      </td>
    </tr>
  );
}