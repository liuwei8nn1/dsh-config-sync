import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal } from './Modal.jsx';
import { DataDiff } from './DataDiff.jsx';
import { HelpTip } from './HelpTip.jsx';
import { useT } from '../t-context.js';
import { api } from '../api.js';
import {
  errorText, formatValue, prettyJson, sideBySideRows, settingEntryDescription,
} from '../helpers.js';

function mergeKey(rowId, path) {
  return `${rowId}\u0000${path}`;
}

function ConfigTab({ plugin, source, list, cfg, stamp, passphrase, busy, runAction, reload }) {
  const t = useT();
  const isSettingSource = !!source;
  const entries = Array.isArray(cfg.entries) ? cfg.entries : [];
  const versionMismatch = !source && (!!(cfg.versionMismatch)
    || cfg.state === 'version-conflict'
    || cfg.forcedByVersion === true);
  const canUpgrade = !source && !!(list && list.versionCompare === 'remote-newer' && list.actions && list.actions.upgrade);
  const [choices, setChoices] = useState({});

  useEffect(() => {
    setChoices({});
  }, [plugin, source, cfg.localHash, cfg.remoteHash]);

  const fieldChoices = useMemo(() => {
    const out = {};
    for (const entry of entries) {
      const rowId = entry.rowId;
      const map = {};
      for (const d of entry.diffs || []) {
        if (choices[mergeKey(rowId, d.path)] === 'local') map[d.path] = 'local';
      }
      if (Object.keys(map).length > 0) out[rowId] = map;
    }
    return out;
  }, [choices, entries]);

  const setChoice = (rowId, path, value) => {
    setChoices((prev) => ({ ...prev, [mergeKey(rowId, path)]: value }));
  };
  const setAllLocal = () => {
    const next = {};
    for (const entry of entries) {
      for (const d of entry.diffs || []) next[mergeKey(entry.rowId, d.path)] = 'local';
    }
    setChoices(next);
  };
  const setAllRemote = () => setChoices({});

  const run = (payload) => {
    if (busy) return;
    const target = source ? { source } : { plugin };
    runAction(
      { ...payload, ...target, passphrase: passphrase || '', ...(stamp ? { expectedStamp: stamp } : {}) },
      { onSuccess: () => reload() },
    );
  };

  const runMerge = () => {
    if (versionMismatch) run({ action: 'resolve-version', decision: 'merge', fieldChoices });
    else run({ action: 'resolve-config', decision: 'merge', fieldChoices });
  };

  const runWhole = (decision) => {
    if (versionMismatch) {
      if (decision === 'local') run({ action: 'resolve-version', decision: 'keep-local' });
      else if (decision === 'merge') run({ action: 'resolve-version', decision: 'merge', fieldChoices });
      else run({ action: 'resolve-version', decision: 'use-remote' });
    } else {
      run({ action: 'resolve-config', decision, ...(decision === 'merge' ? { fieldChoices } : {}) });
    }
  };

  const secretList = [];
  const sp = cfg.secretPaths || {};
  for (const side of ['local', 'remote']) {
    const map = sp[side] || {};
    for (const rowId of Object.keys(map)) {
      for (const p of map[rowId] || []) secretList.push(`${rowId}:${p}`);
    }
  }
  const unsyncable = Array.isArray(cfg.unsyncable) ? cfg.unsyncable : [];
  const canMerge = unsyncable.length === 0;
  const remoteMissing = cfg.presentRemote === false;
  const sc = cfg.secretsCompare || {};
  const fpText = (fp) => {
    if (!fp) return '';
    if (sc.fingerprintMatchesBase === true) return `${t('cipherSameAsBase')}`;
    if (sc.fingerprintMatchesBase === false) return `${t('cipherDiffersFromBase')}`;
    return `${t('cipherNoBase')}`;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {isSettingSource && (cfg.requiresRestart || (list && list.requiresRestart)) ? (
        <div className="dsh-sync-notice is-warn">
          <div>{t('restartRequiredNotice')}</div>
        </div>
      ) : null}
      {cfg.helpKey ? (
        <div className="dsh-sync-notice is-info">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
            <HelpTip text={t(cfg.helpKey)} />
            <span>{t(cfg.helpKey)}</span>
          </div>
        </div>
      ) : null}
      {cfg.remoteSecretsEncrypted ? (
        <div className={`dsh-sync-notice ${sc.state === 'equal' ? 'is-info' : (sc.state === 'different' || sc.state === 'bad-passphrase' ? 'is-warn' : 'is-info')}`}>
          <div>
            {sc.state === 'bad-passphrase' ? <div>{t('badPassphraseConfigNote')}</div>
              : sc.state === 'different' ? (
                <div>{t('configSecretsDifferent', { paths: (sc.paths || []).slice(0, 20).join(', ') || '—' })}</div>
              ) : sc.state === 'equal' ? <div>{t('configSecretsEqualNote')}</div>
                : <div>{t('remoteSecretsNote')}</div>}
            {sc.remoteFingerprint ? (
              <div className="dsh-sync-sub" style={{ marginTop: 3 }}>
                {t('cipherFingerprintNote', { fp: sc.remoteFingerprint })} · {fpText(sc.remoteFingerprint)}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
      {unsyncable.length > 0 ? (
        <div className="dsh-sync-notice is-warn">
          {t('unsyncableNotice', { rows: unsyncable.map((u) => `${u.rowId || '?'}${u.reason ? ` (${u.reason})` : ''}`).join(', ') })}
        </div>
      ) : null}
      {secretList.length > 0 ? (
        <div className="dsh-sync-notice">{t('secretPathsNotice', { paths: secretList.slice(0, 20).join(', ') })}</div>
      ) : null}

      {versionMismatch ? (
        <div className="dsh-sync-notice is-danger" role="alert">
          <div>
            {!isSettingSource && list && list.local && list.remote
              ? t('versionBanner', { local: list.local.version ?? '?', remote: list.remote.version ?? '?' })
              : t('versionBannerNoLocal')}
          </div>
          <div className="dsh-sync-bottom-actions">
            {canUpgrade ? (
              <button type="button" className="dsh-sync-btn is-primary" disabled={busy} onClick={() => run({ action: 'resolve-version', decision: 'upgrade-apply' })}>{t('upgradeApply')}</button>
            ) : null}
            <button type="button" className={`dsh-sync-btn${canUpgrade ? '' : ' is-primary'}`} disabled={busy} onClick={() => run({ action: 'resolve-version', decision: 'use-remote' })}>{t('useRemoteNoUpgrade')}</button>
            <button type="button" className="dsh-sync-btn" disabled={busy} onClick={() => run({ action: 'resolve-version', decision: 'keep-local' })}>{t('keepLocal')}</button>
          </div>
        </div>
      ) : null}

      {entries.length === 0 ? (
        <div className="dsh-sync-notice">{t('configEmpty')}</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {!versionMismatch && cfg.conflict ? (
            <div className="dsh-sync-notice is-danger">
              <div>{remoteMissing ? (isSettingSource ? t('remoteDeletedBannerSetting') : t('remoteDeletedBanner')) : t('stateConfigConflict')}</div>
              <div className="dsh-sync-bottom-actions">
                <button type="button" className="dsh-sync-btn" disabled={busy} onClick={() => runWhole('local')}>{t('useLocalAll')}</button>
                <button type="button" className="dsh-sync-btn is-primary" disabled={busy} onClick={() => runWhole('remote')}>{remoteMissing ? (isSettingSource ? t('removeLocalSetting') : t('removeLocalConfig')) : t('useRemoteAll')}</button>
              </div>
            </div>
          ) : null}
          {remoteMissing ? (
            <div className="dsh-sync-notice is-info">{isSettingSource ? t('remoteMissingHintSetting') : t('remoteMissingHint')}</div>
          ) : null}

          {entries.map((entry) => {
            const rowId = entry.rowId;
            const diffs = Array.isArray(entry.diffs) ? entry.diffs : [];
            const localText = entry.localPresent ? prettyJson(entry.localEffective ?? {}) : '';
            const remoteText = entry.remotePresent ? prettyJson(entry.remoteEffective ?? {}) : '';
            const codeRows = localText !== remoteText ? sideBySideRows(localText, remoteText) : [];
            const entryHelp = isSettingSource ? settingEntryDescription(t, rowId, cfg.sourceKind) : '';
            return (
              <div key={rowId} className="dsh-sync-entry">
                <div className="dsh-sync-entry-head">
                  <span>{t('rowId')}: <b>{rowId}</b>{entryHelp ? <HelpTip text={entryHelp} /> : null}</span>
                  <span>{t('moduleName')}: <b>{entry.moduleName ?? '?'}</b></span>
                  {!entry.localPresent ? <span className="dsh-sync-badge is-info">{t('badgeRemoteOnly')}</span> : null}
                  {!entry.remotePresent ? <span className="dsh-sync-badge is-neutral">{t('badgeLocalOnlyNoRemote')}</span> : null}
                  {entry.hasSecretDiff ? <span className="dsh-sync-badge is-warn">{t('secretValueChanged')}</span> : null}
                </div>
                {diffs.length === 0 ? (
                  <div className="dsh-sync-sub" style={{ padding: '8px 10px' }}>{t('configEmpty')}</div>
                ) : (
                  <>
                    {codeRows.length > 0 ? (
                      <div className="dsh-sync-code-diff">
                        <table className="dsh-sync-code-table">
                          <thead>
                            <tr>
                              <th>{t('localValue')}</th>
                              <th>{t('remoteValue')}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {codeRows.map((r, i) => (
                              <tr key={i}>
                                <td className={`dsh-sync-code-cell${r.left ? ` is-${r.left.kind}` : ' is-empty'}`}>
                                  {r.left ? (
                                    <div className="dsh-sync-code-line">
                                      <span className="ln">{r.left.no ?? ''}</span>
                                      <span className="code">{r.left.text === '' ? ' ' : r.left.text}</span>
                                    </div>
                                  ) : null}
                                </td>
                                <td className={`dsh-sync-code-cell${r.right ? ` is-${r.right.kind}` : ' is-empty'}`}>
                                  {r.right ? (
                                    <div className="dsh-sync-code-line">
                                      <span className="ln">{r.right.no ?? ''}</span>
                                      <span className="code">{r.right.text === '' ? ' ' : r.right.text}</span>
                                    </div>
                                  ) : null}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="dsh-sync-sub" style={{ padding: '8px 10px' }}>{t('configSecretsOnlyDiff')}</div>
                    )}
                    {!remoteMissing ? (
                    <div className="dsh-sync-config-fields">
                      <div className="dsh-sync-config-fields-title">{t('configFieldChoices')}</div>
                      {diffs.map((d) => {
                        const local = choices[mergeKey(rowId, d.path)] === 'local';
                        return (
                          <div key={d.path} className="dsh-sync-config-field">
                            <span className="dsh-sync-path">{d.path === '' ? '(root)' : d.path}</span>
                            {d.secret ? <span className="dsh-sync-badge is-warn">{t('secretValueChanged')}</span> : null}
                            <div className="dsh-sync-seg" role="group" aria-label={`${d.path} merge choice`}>
                              <button
                                type="button"
                                className={local ? 'is-active' : ''}
                                aria-pressed={local}
                                disabled={busy}
                                onClick={() => setChoice(rowId, d.path, 'local')}
                              >{t('fieldLocal')}</button>
                              <button
                                type="button"
                                className={!local ? 'is-active' : ''}
                                aria-pressed={!local}
                                disabled={busy}
                                onClick={() => setChoice(rowId, d.path, 'remote')}
                              >{t('fieldRemote')}</button>
                            </div>
                            {!d.secret ? (
                              <span className="dsh-sync-sub dsh-sync-config-field-values">
                                {formatValue(d.local, t)} → {formatValue(d.remote, t)}
                              </span>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                    ) : null}
                  </>
                )}
              </div>
            );
          })}

          {!remoteMissing ? (
            <>
              <p className="dsh-sync-hint">{t('mergeHint')}</p>
              <div className="dsh-sync-bottom-actions" style={{ justifyContent: 'flex-end' }}>
                <button type="button" className="dsh-sync-btn is-small" onClick={setAllLocal} disabled={busy || !canMerge}>{t('fieldLocal')} × {t('useLocalAll')}</button>
                <button type="button" className="dsh-sync-btn is-small" onClick={setAllRemote} disabled={busy || !canMerge}>{t('fieldRemote')} × {t('useRemoteAll')}</button>
                <button type="button" className="dsh-sync-btn is-primary" onClick={runMerge} disabled={busy || !canMerge}>{t('applySelectedFields')}</button>
              </div>
            </>
          ) : null}
          <div className="dsh-sync-bottom-actions" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="dsh-sync-btn is-small" disabled={busy} onClick={() => runWhole('local')}>{t('useLocalAll')}</button>
            <button type="button" className="dsh-sync-btn is-small" disabled={busy} onClick={() => runWhole('remote')}>{remoteMissing ? (isSettingSource ? t('removeLocalSetting') : t('removeLocalConfig')) : t('useRemoteAll')}</button>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Field-level config diff and per-file data diff for one plugin. The passphrase is controlled
 * by SyncPanel (memory only) and passed through to /diff and /action.
 */
export function DiffModal({ plugin, source, initialTab, passphrase, syncSecrets, busy: externalBusy = false, onClose, runAction, onChanged }) {
  const t = useT();
  const isSettingSource = !!source;
  const [tab, setTab] = useState(isSettingSource || initialTab !== 'data' ? 'config' : 'data');
  const [state, setState] = useState({ phase: 'loading', diff: null, error: null });
  const alive = useRef(true);
  const seq = useRef(0);

  const loadDiff = useCallback(async (pw) => {
    const mine = ++seq.current;
    setState((prev) => ({ ...prev, phase: 'loading', error: null }));
    try {
      const target = source ? { source } : { plugin };
      const res = await api('diff', { ...target, passphrase: typeof pw === 'string' ? pw : '' });
      if (!alive.current || mine !== seq.current) return;
      setState({ phase: 'ready', diff: res && res.diff ? res.diff : null, error: null });
    } catch (err) {
      if (!alive.current || mine !== seq.current) return;
      setState({ phase: 'error', diff: null, error: err });
    }
  }, [plugin, source]);

  useEffect(() => {
    alive.current = true;
    loadDiff(passphrase);
    return () => { alive.current = false; };
    // Load once on open; reload is explicit via "reload diff with passphrase".
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plugin, source]);

  const diff = state.diff;
  const list = diff ? diff.list : null;
  const cfg = diff ? diff.config : null;
  const data = diff ? diff.data : null;
  const loading = state.phase === 'loading';

  const reload = useCallback(async () => {
    onChanged?.();
    await loadDiff(passphrase);
  }, [loadDiff, onChanged, passphrase]);

  const busy = loading || !!externalBusy;
  const err = state.phase === 'error' ? state.error : null;
  const targetName = list
    ? (list.labelKey ? t(list.labelKey) : (list.name || source || plugin))
    : (source || plugin);
  const modalTitle = `${targetName} · ${tab === 'data' ? t('modalData') : t('modalConfig')}`;

  return (
    <Modal
      title={modalTitle}
      subtitle={t('title')}
      onClose={onClose}
      wide
      busy={busy}
      footer={(
        <>
          <button type="button" className="dsh-sync-btn" onClick={onClose}>{t('close')}</button>
        </>
      )}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
        <div className="dsh-sync-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'config'}
            className={`dsh-sync-tab${tab === 'config' ? ' is-active' : ''}`}
            onClick={() => setTab('config')}
          >{t('modalConfig')}</button>
          {!isSettingSource ? (
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'data'}
              className={`dsh-sync-tab${tab === 'data' ? ' is-active' : ''}`}
              onClick={() => setTab('data')}
            >{t('modalData')}</button>
          ) : null}
        </div>
        <div className="dsh-sync-passphrase" style={{ padding: 0, border: 'none', background: 'transparent' }}>
          {passphrase ? (
            <span className="dsh-sync-hint">{t('passphrase')}: <b>{t('passphraseSet')}</b></span>
          ) : syncSecrets ? (
            <span className="dsh-sync-hint">{t('passphraseNotSetHint')}</span>
          ) : null}
          <button type="button" className="dsh-sync-btn is-small" onClick={() => loadDiff(passphrase)} disabled={loading}>{t('reloadDiffShort')}</button>
        </div>
      </div>

      {loading ? (
        <div className="dsh-sync-loading"><span className="dsh-sync-spinner" aria-hidden="true" />{t('loadingDiff')}</div>
      ) : null}

      {err ? (
        <div className="dsh-sync-notice is-danger" role="alert">
          <div>
            <div className="dsh-sync-notice-title">{t('diffFailed')}</div>
            <div>{errorText(t, err)}</div>
          </div>
          <button type="button" className="dsh-sync-btn" onClick={() => loadDiff(passphrase)}>{t('retry')}</button>
        </div>
      ) : null}

      {!err && !loading && tab === 'config' && cfg ? (
        <ConfigTab
          plugin={plugin}
          source={source}
          list={list}
          cfg={cfg}
          stamp={diff.stamp}
          passphrase={passphrase}
          busy={busy}
          runAction={runAction}
          reload={reload}
        />
      ) : null}

      {!isSettingSource && !err && !loading && tab === 'data' && data ? (
        <DataDiff
          data={data}
          passphrase={passphrase}
          syncSecrets={!!syncSecrets}
          busy={busy}
          onSubmit={(action, fileChoices) => {
            runAction(
              {
                action,
                plugin,
                fileChoices,
                passphrase: passphrase || '',
                ...(diff.stamp ? { expectedStamp: diff.stamp } : {}),
              },
              { onSuccess: () => reload() },
            );
          }}
        />
      ) : null}
    </Modal>
  );
}
