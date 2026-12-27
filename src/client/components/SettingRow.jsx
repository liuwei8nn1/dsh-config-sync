import { toneForConfigState } from '../helpers.js';
import { useT } from '../t-context.js';
import { HelpTip } from './HelpTip.jsx';

const CONFIG_LABEL = {
  none: 'stateConfigNone',
  equal: 'stateConfigEqual',
  'remote-changed': 'stateConfigRemoteChanged',
  'local-changed': 'stateConfigLocalChanged',
  conflict: 'stateConfigConflict',
  unsyncable: 'stateConfigUnsyncable',
};

export function SettingRow({ source, sel, onToggle, busy, onOpenDiff, remoteLoaded = true }) {
  const t = useT();
  const cfg = source.config || { state: 'none' };
  const checked = !!(sel && sel.config);
  const hasAny = cfg.state !== 'none';
  const checkboxEnabled = remoteLoaded && hasAny;
  const conflictShown = !!cfg.conflict && checked;
  const labelKey = cfg.conflict && !checked ? 'stateUncheckedDiff' : (CONFIG_LABEL[cfg.state] || 'stateConfigNone');
  const tone = cfg.conflict && !checked ? 'muted' : toneForConfigState(cfg.state);
  const title = source.labelKey ? t(source.labelKey) : source.id;
  const help = source.helpKey ? t(source.helpKey) : source.id;
  const canOpen = hasAny;
  const badgeClass = `dsh-sync-badge is-${tone}`;

  return (
    <tr>
      <td data-label={t('colSetting')}>
        <div className="dsh-sync-cell">
          <div className="dsh-sync-plugin-name">
            <span>{title}</span>
            <HelpTip text={help} />
          </div>
          <div className="dsh-sync-meta-line">
            {source.owner ? <span className="dsh-sync-version">{source.owner}</span> : null}
            {source.requiresRestart ? (
              <span className="dsh-sync-badge is-warn" title={t('restartRequiredNotice')}>{t('restartRequiredBadge')}</span>
            ) : null}
          </div>
        </div>
      </td>
      <td data-label={t('colConfig')}>
        <div className="dsh-sync-cell dsh-sync-state-cell">
          {canOpen ? (
            <button
              type="button"
              className={`${badgeClass} dsh-sync-badge-btn`}
              onClick={() => onOpenDiff(source.id)}
              disabled={busy}
              title={t('viewConfigDiff')}
            >
              {t(labelKey)}
            </button>
          ) : (
            <span className={badgeClass}>{t(labelKey)}</span>
          )}
          {cfg.unsyncable ? <div className="dsh-sync-sub">{t('stateConfigUnsyncable')}</div> : null}
        </div>
      </td>
      <td data-label={t('colData')}>
        <div className="dsh-sync-cell dsh-sync-state-cell">
          <span className="dsh-sync-badge is-muted">—</span>
        </div>
      </td>
      <td data-label={t('colActions')}>
        <div className="dsh-sync-cell dsh-sync-row-actions">
          {conflictShown ? (
            <button
              type="button"
              className="dsh-sync-btn is-danger is-small"
              onClick={() => onOpenDiff(source.id)}
              disabled={busy}
            >
              {t('resolveConflict')}
            </button>
          ) : null}
        </div>
      </td>
      <td data-label={t('colSync')}>
        <div className="dsh-sync-cell dsh-sync-checks">
          <label className={`dsh-sync-check${checkboxEnabled ? '' : ' is-disabled'}`}>
            <input
              type="checkbox"
              checked={checkboxEnabled && checked}
              disabled={!checkboxEnabled || busy}
              onChange={(e) => onToggle(source.key, 'config', e.target.checked)}
              aria-label={`${t('colSyncConfig')} ${title}`}
            />
            <span>{t('colConfig')}</span>
          </label>
        </div>
      </td>
    </tr>
  );
}