import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal } from './Modal.jsx';
import { DataDiff } from './DataDiff.jsx';
import { useT } from '../t-context.js';
import { api } from '../api.js';
import { errorText, formatValue, isMissing } from '../helpers.js';

function valueClass(v) {
  if (isMissing(v)) return ' is-missing';
  return '';
}

function mergeKey(rowId, path) {
  return `${rowId}\u0000${path}`;
}

function ConfigTab({ plugin, list, cfg, passphrase, busy, runAction, reload }) {
  const t = useT();
  const entries = Array.isArray(cfg.entries) ? cfg.entries : [];
  const versionMismatch = !!(cfg.versionMismatch)
    || cfg.state === 'version-conflict'
    || cfg.forcedByVersion === true;
  const canUpgrade = !!(list && list.versionCompare === 'remote-newer' && list.actions && list.actions.upgrade);
  const [choices, setChoices] = useState({});

  useEffect(() => {
    setChoices({});
  }, [plugin, cfg.localHash, cfg.remoteHash]);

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
    runAction({ ...payload, plugin, passphrase: passphrase || '' }, { onSuccess: () => reload() });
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
  const canMerge = !cfg.unsyncable;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {cfg.remoteSecretsEncrypted ? (
        <div className="dsh-sync-notice is-warn">{t('remoteSecretsNote')}</div>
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
            {list && list.local && list.remote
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
              <div>{t('stateConfigConflict')}</div>
              <div className="dsh-sync-bottom-actions">
                <button type="button" className="dsh-sync-btn" disabled={busy} onClick={() => runWhole('local')}>{t('useLocalAll')}</button>
                <button type="button" className="dsh-sync-btn is-primary" disabled={busy} onClick={() => runWhole('remote')}>{t('useRemoteAll')}</button>
              </div>
            </div>
          ) : null}

          {entries.map((entry) => {
            const rowId = entry.rowId;
            const diffs = Array.isArray(entry.diffs) ? entry.diffs : [];
            return (
              <div key={rowId} className="dsh-sync-entry">
                <div className="dsh-sync-entry-head">
                  <span>{t('rowId')}: <b>{rowId}</b></span>
                  <span>{t('moduleName')}: <b>{entry.moduleName ?? '?'}</b></span>
                  {!entry.localPresent ? <span className="dsh-sync-badge is-info">{t('badgeRemoteOnly')}</span> : null}
                  {!entry.remotePresent ? <span className="dsh-sync-badge is-neutral">{t('badgeLocalOnlyNoRemote')}</span> : null}
                </div>
                {diffs.length === 0 ? (
                  <div className="dsh-sync-sub" style={{ padding: '8px 10px' }}>{t('configEmpty')}</div>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table className="dsh-sync-diff-table">
                      <thead>
                        <tr>
                          <th className="col-path">{t('fieldPath')}</th>
                          <th className="col-val">{t('baseValue')}</th>
                          <th className="col-val">{t('localValue')}</th>
                          <th className="col-val">{t('remoteValue')}</th>
                          <th className="col-choice">{t('mergeConfig')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {diffs.map((d) => {
                          const local = choices[mergeKey(rowId, d.path)] === 'local';
                          return (
                            <tr key={d.path}>
                              <td className="col-path" data-label={t('fieldPath')}>
                                <span className="dsh-sync-path">{d.path === '' ? '(root)' : d.path}</span>
                              </td>
                              <td className="col-val" data-label={t('baseValue')}>
                                <pre className={`dsh-sync-val${valueClass(d.base)}`}>{formatValue(d.base, t)}</pre>
                              </td>
                              <td className="col-val" data-label={t('localValue')}>
                                <pre className={`dsh-sync-val is-local${valueClass(d.local)}`}>{formatValue(d.local, t)}</pre>
                              </td>
                              <td className="col-val" data-label={t('remoteValue')}>
                                <pre className={`dsh-sync-val is-remote${valueClass(d.remote)}`}>{formatValue(d.remote, t)}</pre>
                              </td>
                              <td className="col-choice" data-label={t('mergeConfig')}>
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
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}

          <p className="dsh-sync-hint">{t('mergeHint')}</p>
          <div className="dsh-sync-bottom-actions" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="dsh-sync-btn is-small" onClick={setAllLocal} disabled={busy || !canMerge}>{t('fieldLocal')} × {t('useLocalAll')}</button>
            <button type="button" className="dsh-sync-btn is-small" onClick={setAllRemote} disabled={busy || !canMerge}>{t('fieldRemote')} × {t('useRemoteAll')}</button>
            <button type="button" className="dsh-sync-btn is-primary" onClick={runMerge} disabled={busy || !canMerge}>{t('applySelectedFields')}</button>
          </div>
          <div className="dsh-sync-bottom-actions" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="dsh-sync-btn is-small" disabled={busy} onClick={() => runWhole('local')}>{t('useLocalAll')}</button>
            <button type="button" className="dsh-sync-btn is-small" disabled={busy} onClick={() => runWhole('remote')}>{t('useRemoteAll')}</button>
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
export function DiffModal({ plugin, initialTab, passphrase, onPassphraseChange, syncSecrets, busy: externalBusy = false, onClose, runAction, onChanged }) {
  const t = useT();
  const [tab, setTab] = useState(initialTab === 'data' ? 'data' : 'config');
  const [state, setState] = useState({ phase: 'loading', diff: null, error: null });
  const alive = useRef(true);
  const seq = useRef(0);

  const loadDiff = useCallback(async (pw) => {
    const mine = ++seq.current;
    setState((prev) => ({ ...prev, phase: 'loading', error: null }));
    try {
      const res = await api('diff', { plugin, passphrase: typeof pw === 'string' ? pw : '' });
      if (!alive.current || mine !== seq.current) return;
      setState({ phase: 'ready', diff: res && res.diff ? res.diff : null, error: null });
    } catch (err) {
      if (!alive.current || mine !== seq.current) return;
      setState({ phase: 'error', diff: null, error: err });
    }
  }, [plugin]);

  useEffect(() => {
    alive.current = true;
    loadDiff(passphrase);
    return () => { alive.current = false; };
    // Load once on open; reload is explicit via "reload diff with passphrase".
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plugin]);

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

  return (
    <Modal
      title={`${list ? list.name : plugin} · ${tab === 'data' ? t('modalData') : t('modalConfig')}`}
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
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'data'}
            className={`dsh-sync-tab${tab === 'data' ? ' is-active' : ''}`}
            onClick={() => setTab('data')}
          >{t('modalData')}</button>
        </div>
        <div className="dsh-sync-passphrase" style={{ padding: 0, border: 'none', background: 'transparent' }}>
          <label htmlFor="dsh-sync-diff-pass" className="dsh-sync-hint">{t('passphrase')}</label>
          <input
            id="dsh-sync-diff-pass"
            className="dsh-sync-input"
            type="password"
            autoComplete="off"
            spellCheck={false}
            value={passphrase || ''}
            placeholder={t('passphrasePlaceholder')}
            onChange={(e) => onPassphraseChange?.(e.target.value)}
            style={{ minWidth: 180 }}
          />
          <button type="button" className="dsh-sync-btn is-small" onClick={() => loadDiff(passphrase)} disabled={loading}>{t('reloadDiff')}</button>
        </div>
      </div>
      <p className="dsh-sync-hint" style={{ margin: 0 }}>{t('passphraseHint')}</p>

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
          list={list}
          cfg={cfg}
          passphrase={passphrase}
          busy={busy}
          runAction={runAction}
          reload={reload}
        />
      ) : null}

      {!err && !loading && tab === 'data' && data ? (
        <DataDiff
          data={data}
          passphrase={passphrase}
          syncSecrets={!!syncSecrets}
          busy={busy}
          onSubmit={(action, fileChoices) => {
            runAction(
              { action, plugin, fileChoices, passphrase: passphrase || '' },
              { onSuccess: () => reload() },
            );
          }}
        />
      ) : null}
    </Modal>
  );
}
