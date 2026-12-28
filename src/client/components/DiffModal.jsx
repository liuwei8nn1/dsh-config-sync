import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SegmentedTabs } from '@deepseek-ai/dsh-client-ui-primitives/client';
import { Modal } from './Modal.jsx';
import { DataDiff } from './DataDiff.jsx';
import { HelpTip } from './HelpTip.jsx';
import { useT } from '../t-context.js';
import { api } from '../api.js';
import { errorText, settingEntryDescription } from '../helpers.js';
import { mergeConfigEntry } from '../../../lib/config-merge.js';
import { ConfigMerge } from './ConfigMerge.jsx';

export function ConfigTab({ plugin, source, list, cfg, stamp, passphrase, busy, runAction, reload }) {
  const t = useT();
  const isSettingSource = !!source;
  const entries = Array.isArray(cfg.entries) ? cfg.entries : [];
  const versionMismatch = !source && (!!(cfg.versionMismatch)
    || cfg.state === 'version-conflict'
    || cfg.forcedByVersion === true);
  const canUpgrade = !source && !!(list && list.versionCompare === 'remote-newer' && list.actions && list.actions.upgrade);
  const [mergeState, setMergeState] = useState({});
  const fieldChoices = mergeState.choices || {};
  const fieldOverrides = mergeState.overrides || {};
  const fieldDrafts = mergeState.drafts || {};
  const fieldErrors = mergeState.errors || {};
  const previews = useMemo(() => entries.map(entry => ({
    entry, ...mergeConfigEntry(entry, fieldChoices[entry.rowId]),
  })), [entries, fieldChoices]);
  const pending = previews.reduce((count, p) => count + p.conflicts.filter(c => {
    if (c.side) return false;
    const row = fieldOverrides[p.entry.rowId];
    return !(row && Object.prototype.hasOwnProperty.call(row, c.path));
  }).length, 0);
  const editErrors = Object.values(fieldErrors).reduce((count, row) => count + Object.keys(row || {}).length, 0);

  const setChoice = (rowId, path, side) => {
    setMergeState((prev) => {
      const p = prev || {};
      const choices = { ...(p.choices || {}), [rowId]: { ...((p.choices || {})[rowId]), [path]: side } };
      const withoutPath = (map) => {
        const row = { ...((map || {})[rowId]) };
        delete row[path];
        const next = { ...(map || {}) };
        if (Object.keys(row).length === 0) delete next[rowId];
        else next[rowId] = row;
        return next;
      };
      return {
        ...p,
        choices,
        overrides: withoutPath(p.overrides),
        drafts: withoutPath(p.drafts),
        errors: withoutPath(p.errors),
      };
    });
  };

  const setEdit = (rowId, path, { text, override, error }) => {
    setMergeState((prev) => {
      const p = prev || {};
      const drafts = { ...(p.drafts || {}), [rowId]: { ...((p.drafts || {})[rowId]), [path]: text } };
      const overrides = { ...(p.overrides || {}) };
      const errors = { ...(p.errors || {}) };
      const rowOverrides = { ...(overrides[rowId] || {}) };
      const rowErrors = { ...(errors[rowId] || {}) };
      if (override) rowOverrides[path] = override;
      else delete rowOverrides[path];
      if (error) rowErrors[path] = error;
      else delete rowErrors[path];
      if (Object.keys(rowOverrides).length > 0) overrides[rowId] = rowOverrides;
      else delete overrides[rowId];
      if (Object.keys(rowErrors).length > 0) errors[rowId] = rowErrors;
      else delete errors[rowId];
      return { ...p, choices: p.choices || {}, overrides, drafts, errors };
    });
  };

  const run = (payload) => {
    if (busy) return;
    const target = source ? { source } : { plugin };
    runAction(
      { ...payload, ...target, passphrase: passphrase || '', ...(stamp ? { expectedStamp: stamp } : {}) },
      { onSuccess: () => reload() },
    );
  };

  const runMerge = () => {
    if (pending || editErrors || !canMerge) return;
    const overridesPayload = {};
    for (const [rowId, row] of Object.entries(fieldOverrides)) {
      if (row && Object.keys(row).length > 0) overridesPayload[rowId] = row;
    }
    run({
      action: versionMismatch ? 'resolve-version' : 'resolve-config',
      decision: 'merge',
      fieldChoices,
      ...(Object.keys(overridesPayload).length > 0 ? { fieldOverrides: overridesPayload } : {}),
    });
  };
  const runWhole = decision => run({ action: 'resolve-config', decision });

  const secretList = [];
  const sp = cfg.secretPaths || {};
  for (const side of ['local', 'remote']) {
    const map = sp[side] || {};
    for (const rowId of Object.keys(map)) {
      for (const p of map[rowId] || []) secretList.push(`${rowId}:${p}`);
    }
  }
  const unsyncable = Array.isArray(cfg.unsyncable) ? cfg.unsyncable : [];
  const canMerge = unsyncable.length === 0 && cfg.secretsCompare?.state !== 'bad-passphrase';
  const remoteMissing = cfg.presentRemote === false;
  const sc = cfg.secretsCompare || {};
  const blockedRemote = entries.some(entry => entry.blockedArrays?.length);
  const canRecordBaseline = !versionMismatch && canMerge && entries.length === 0
    && cfg.presentLocal && cfg.presentRemote && cfg.localHash === cfg.remoteHash
    && (!cfg.baselineKnown || cfg.state !== 'equal')
    && (sc.state === 'equal' || sc.state === 'none' || sc.state === 'local-only');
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

      {blockedRemote ? <div className="dsh-sync-notice is-warn">{t('arraySecretUnavailable')}</div> : null}
      {versionMismatch ? (
        <div className="dsh-sync-notice is-danger" role="alert">
          <div>
            {!isSettingSource && list && list.local && list.remote
              ? t('versionBanner', { local: list.local.version ?? '?', remote: list.remote.version ?? '?' })
              : t('versionBannerNoLocal')}
          </div>
          <div className="dsh-sync-bottom-actions">
            {canUpgrade ? (
              <button type="button" className="dsh-sync-btn is-primary" disabled={busy || blockedRemote} onClick={() => run({ action: 'resolve-version', decision: 'upgrade-apply' })}>{t('upgradeApply')}</button>
            ) : null}
            <button type="button" className={`dsh-sync-btn${canUpgrade ? '' : ' is-primary'}`} disabled={busy || blockedRemote} onClick={() => run({ action: 'resolve-version', decision: 'use-remote' })}>{t('useRemoteNoUpgrade')}</button>
            <button type="button" className="dsh-sync-btn" disabled={busy} onClick={() => run({ action: 'resolve-version', decision: 'keep-local' })}>{t('keepLocal')}</button>
          </div>
        </div>
      ) : null}

      {entries.length === 0 ? (
        <div className="dsh-sync-notice">
          <span>{t(canRecordBaseline ? 'baselineReady' : 'configEmpty')}</span>
          {canRecordBaseline ? (
            <button type="button" className="dsh-sync-btn is-primary" disabled={busy} onClick={runMerge}>{t('recordBaseline')}</button>
          ) : !versionMismatch && cfg.conflict && !unsyncable.length ? (
            <button type="button" className="dsh-sync-btn" disabled={busy} onClick={() => runWhole('local')}>{t('useLocalAll')}</button>
          ) : null}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {!versionMismatch && cfg.conflict && pending > 0 ? (
            <div className="dsh-sync-notice is-danger">
              <div>{remoteMissing ? (isSettingSource ? t('remoteDeletedBannerSetting') : t('remoteDeletedBanner')) : t('stateConfigConflict')}</div>
            </div>
          ) : null}
          {remoteMissing ? (
            <div className="dsh-sync-notice is-info">{isSettingSource ? t('remoteMissingHintSetting') : t('remoteMissingHint')}</div>
          ) : null}

          <div className="dsh-sync-merge-summary">
            <p className="dsh-sync-hint">{t(cfg.baselineKnown ? 'mergeHint' : 'mergeNoBase')}</p>
            <span role="status" className={`dsh-sync-badge ${pending || editErrors ? 'is-warn' : 'is-ok'}`}>
              {pending ? t('mergeRemaining', { count: pending }) : editErrors ? t('mergeEditErrors', { count: editErrors }) : t('mergeReady')}
            </span>
          </div>
          {editErrors > 0 ? <div className="dsh-sync-notice is-danger" role="alert">{t('mergeEditErrorHint')}</div> : null}
          {sc.state === 'bad-passphrase' && cfg.remoteSecretsEncrypted
            ? <div className="dsh-sync-notice is-warn">{t('secretBadPassphrase')}</div> : null}

          {previews.map(({ entry, root }) => {
            const rowId = entry.rowId;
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
                <ConfigMerge
                  rowId={rowId}
                  root={root}
                  disabled={busy || !canMerge}
                  onChoice={setChoice}
                  onEdit={setEdit}
                  localSecrets={entry.secretValues?.local || {}}
                  remoteSecrets={entry.secretValues?.remote ?? null}
                  remoteFallback={sc.state === 'bad-passphrase' ? t('secretBadPassphrase')
                    : cfg.remoteSecretsEncrypted ? t('secretNeedsPassphrase') : t('secretNoPlaintext')}
                  localFallback={t('secretNoPlaintext')}
                  overrides={fieldOverrides[rowId] || {}}
                  drafts={fieldDrafts[rowId] || {}}
                  errors={fieldErrors[rowId] || {}}
                />
              </div>
            );
          })}

          <div className="dsh-sync-bottom-actions" style={{ justifyContent: 'flex-end' }}>
            {!versionMismatch ? (
              <>
                <button type="button" className="dsh-sync-btn is-small" disabled={busy} onClick={() => runWhole('local')}>{t('useLocalAll')}</button>
                <button type="button" className="dsh-sync-btn is-small" disabled={busy || blockedRemote} onClick={() => runWhole('remote')}>{remoteMissing ? (isSettingSource ? t('removeLocalSetting') : t('removeLocalConfig')) : t('useRemoteAll')}</button>
              </>
            ) : null}
            <button type="button" className="dsh-sync-btn is-primary" onClick={runMerge} disabled={busy || !canMerge || pending > 0 || editErrors > 0}>
              {t('applyMerge')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Three-way config diff and per-file data diff for one plugin. The passphrase is controlled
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
  const tabItems = isSettingSource ? [] : [
    { value: 'config', label: t('modalConfig'), id: 'dsh-sync-diff-tab-config', panelId: 'dsh-sync-diff-panel' },
    { value: 'data', label: t('modalData'), id: 'dsh-sync-diff-tab-data', panelId: 'dsh-sync-diff-panel' },
  ];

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
        {!isSettingSource ? (
          <SegmentedTabs items={tabItems} value={tab} onChange={setTab} label={modalTitle} size="sm" />
        ) : null}
        <div className="dsh-sync-passphrase" style={{ padding: 0, border: 'none', background: 'transparent' }}>
          {passphrase ? (
            <span className="dsh-sync-hint">{t('passphrase')}: <b>{t('passphraseSet')}</b></span>
          ) : syncSecrets ? (
            <span className="dsh-sync-hint">{t('passphraseNotSetHint')}</span>
          ) : null}
          <button type="button" className="dsh-sync-btn is-small" onClick={() => loadDiff(passphrase)} disabled={loading}>{t('reloadDiffShort')}</button>
        </div>
      </div>

      <div
        id="dsh-sync-diff-panel"
        className="dsh-sync-tab-panel"
        role="tabpanel"
        aria-labelledby={!isSettingSource ? `dsh-sync-diff-tab-${tab}` : undefined}
      >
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
            key={JSON.stringify([plugin, source, diff.stamp])}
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
      </div>
    </Modal>
  );
}
