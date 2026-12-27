import { useCallback, useEffect, useRef, useState } from 'react';
import { Modal } from './Modal.jsx';
import { useT } from '../t-context.js';
import { api } from '../api.js';
import { errorText } from '../helpers.js';
import { HelpTip } from './HelpTip.jsx';

function ChangeGroup({ label, items }) {
  if (!Array.isArray(items) || items.length === 0) return null;
  const shown = items.slice(0, 100);
  return (
    <div className="dsh-sync-upload-group">
      <div className="dsh-sync-upload-group-title">{label} ({items.length})</div>
      <ul className="dsh-sync-upload-items">
        {shown.map((it, i) => <li key={i}>{String(it)}</li>)}
      </ul>
      {items.length > shown.length ? <div className="dsh-sync-hint">… +{items.length - shown.length}</div> : null}
    </div>
  );
}

function buildSelectedPayload(selection) {
  const out = {};
  for (const [name, sel] of Object.entries(selection || {})) {
    const item = {};
    if (sel && sel.config) item.config = true;
    if (sel && sel.data) item.data = true;
    if (Object.keys(item).length > 0) out[name] = item;
  }
  return out;
}

function cleanSelectionMap(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [key, val] of Object.entries(raw)) {
    if (!key || !val || typeof val !== 'object') continue;
    const item = {};
    if (val.config) item.config = true;
    if (!key.startsWith('source:') && val.data) item.data = true;
    if (Object.keys(item).length > 0) out[key] = item;
  }
  return out;
}

function pruneSelectionToChoices(selection, choices) {
  const byKey = new Map();
  for (const c of choices || []) byKey.set(c.key || c.name, c);
  const out = {};
  for (const [key, sel] of Object.entries(selection || {})) {
    const c = byKey.get(key);
    if (!c || !sel) continue;
    const item = {};
    const hasConfig = c.configEntries > 0 || c.remoteConfigEntries > 0;
    const hasData = c.kind !== 'source' && ((c.dataFiles + c.secretFiles) > 0 || c.remoteDataFiles > 0);
    if (hasConfig && sel.config) item.config = true;
    if (hasData && sel.data) item.data = true;
    if (Object.keys(item).length > 0) out[key] = item;
  }
  return out;
}

export function UploadPreviewModal({ passphrase, onClose, onDone, initialSelection, onSelectionChange }) {
  const t = useT();
  const initial = useRef(cleanSelectionMap(initialSelection)).current;
  const [phase, setPhase] = useState('loading');
  const [preview, setPreview] = useState(null);
  const [choices, setChoices] = useState([]);
  const [selection, setSelection] = useState(initial);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const aliveRef = useRef(true);
  const seqRef = useRef(0);
  const selectionRef = useRef(selection);
  const expectedHeadRef = useRef(null);
  selectionRef.current = selection;

  const fetchPreview = useCallback(async (sel, opts = {}) => {
    const mine = ++seqRef.current;
    const selected = buildSelectedPayload(sel);
    if (opts.initial) {
      setPhase('loading');
    } else {
      setRefreshing(true);
    }
    try {
      const data = await api('upload/preview', {
        selected,
        passphrase: typeof passphrase === 'string' ? passphrase : '',
        ...(opts.cached ? { cached: true, expectedHead: expectedHeadRef.current } : {}),
      });
      if (!aliveRef.current || mine !== seqRef.current) return;
      setPreview(data);
      if (Array.isArray(data.choices)) setChoices(data.choices);
      if (typeof data.expectedHead === 'string' && data.expectedHead !== '') expectedHeadRef.current = data.expectedHead;
      setError(null);
      setPhase('ready');
    } catch (err) {
      if (!aliveRef.current || mine !== seqRef.current) return;
      setError(err);
      // Never keep an older successful preview around: it may no longer match the current selections.
      setPreview(null);
      if (opts.initial) setPhase('error');
      else setPhase('ready');
    } finally {
      if (aliveRef.current && mine === seqRef.current) setRefreshing(false);
    }
  }, [passphrase]);

  useEffect(() => {
    aliveRef.current = true;
    // Restore the last saved upload picks; first-time use starts with nothing selected (explicit opt-in).
    void fetchPreview(selectionRef.current, { initial: true });
    return () => { aliveRef.current = false; };
    // Run once on open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loading = phase === 'loading';
  const uploading = phase === 'uploading';
  const ch = preview && preview.changes ? preview.changes : null;

  const applySelection = (next) => {
    const cleaned = cleanSelectionMap(next);
    selectionRef.current = cleaned;
    setSelection(cleaned);
    onSelectionChange?.(cleaned);
    void fetchPreview(cleaned, { cached: true });
  };

  // Drop restored keys that no longer exist in the current upload choices (uninstalled plugin,
  // removed setting source, or aspects no longer present) without re-fetching the preview.
  useEffect(() => {
    if (phase !== 'ready' || choices.length === 0) return;
    const current = cleanSelectionMap(selectionRef.current);
    const pruned = pruneSelectionToChoices(current, choices);
    if (JSON.stringify(pruned) === JSON.stringify(current)) return;
    selectionRef.current = pruned;
    setSelection(pruned);
    onSelectionChange?.(pruned);
  }, [choices, phase, onSelectionChange]);

  const toggleAspect = (name, aspect, checked) => {
    if (uploading) return;
    const prev = selectionRef.current[name] || {};
    applySelection({ ...selectionRef.current, [name]: { ...prev, [aspect]: checked } });
  };

  const selectAllConfig = () => {
    const next = { ...selectionRef.current };
    for (const c of choices) {
      const key = c.key || c.name;
      if (c.configEntries > 0) next[key] = { ...(next[key] || {}), config: true };
    }
    applySelection(next);
  };

  const selectAllData = () => {
    const next = { ...selectionRef.current };
    for (const c of choices) {
      if (c.kind === 'source') continue;
      const key = c.key || c.name;
      if (c.dataFiles + c.secretFiles > 0) next[key] = { ...(next[key] || {}), data: true };
    }
    applySelection(next);
  };

  const clearSelection = () => applySelection({});

  const doUpload = async () => {
    if (uploading || loading || refreshing || error || !preview || !ch || !ch.hasChanges) return;
    setPhase('uploading');
    setError(null);
    try {
      const res = await api('upload', {
        expectedHead: preview.expectedHead ?? expectedHeadRef.current ?? null,
        passphrase: typeof passphrase === 'string' ? passphrase : '',
        selected: buildSelectedPayload(selectionRef.current),
      });
      if (!aliveRef.current) return;
      onDone?.(res);
    } catch (err) {
      if (!aliveRef.current) return;
      setError(err);
      setPhase('ready');
    }
  };

  const selectedConfigCount = Object.values(selection).filter((s) => s && s.config).length;
  const selectedDataCount = Object.values(selection).filter((s) => s && s.data).length;
  const selectedAspectCount = selectedConfigCount + selectedDataCount;
  const needsPass = !!(preview && preview.needsPassphrase) || !!(ch && ch.needsPassphrase);
  const dataItems = ch && Array.isArray(ch.dataDetails)
    ? ch.dataDetails.map((d) => `${d.plugin}: ${d.path} (${d.change})`)
    : [];
  const configItems = ch && Array.isArray(ch.configDetails)
    ? ch.configDetails.map((d) => `${d.plugin} (${d.change})`)
    : [];
  const settingItems = ch && Array.isArray(ch.settingDetails)
    ? ch.settingDetails.map((d) => `${d.labelKey ? t(d.labelKey) : d.source} (${d.change})`)
    : [];
  const numericData = ch
    ? [`${t('dataFilesAdded')}: ${ch.dataFilesAdded || 0}`, `${t('dataFilesChanged')}: ${ch.dataFilesChanged || 0}`, `${t('dataFilesRemoved')}: ${ch.dataFilesRemoved || 0}`]
    : [];
  const canUpload = !!ch && !!ch.hasChanges && !loading && !refreshing && !uploading && !error;
  const hasChoices = choices.length > 0;

  const footer = (
    <>
      <button type="button" className="dsh-sync-btn" onClick={() => fetchPreview(selectionRef.current, { cached: false })} disabled={loading || refreshing || uploading}>{t('previewAgain')}</button>
      <button type="button" className="dsh-sync-btn" onClick={onClose} disabled={uploading}>{t('cancel')}</button>
      <button type="button" className="dsh-sync-btn is-primary" onClick={doUpload} disabled={!canUpload}>
        {uploading || refreshing ? <span className="dsh-sync-spinner" aria-hidden="true" /> : null}
        {uploading ? t('uploadingNow') : t('uploadConfirm')}
      </button>
    </>
  );

  return (
    <Modal title={t('uploadTitle')} onClose={onClose} busy={uploading} wide footer={footer}>
      <p className="dsh-sync-hint">{t('uploadSemantics')}</p>
      {loading ? (
        <div className="dsh-sync-loading"><span className="dsh-sync-spinner" aria-hidden="true" />{t('uploadPreparing')}</div>
      ) : null}
      {error ? <div className="dsh-sync-notice is-danger" role="alert">{errorText(t, error)}</div> : null}

      {hasChoices ? (
        <div className="dsh-sync-upload-pick">
          <div className="dsh-sync-upload-pick-head">
            <div>
              <div className="dsh-sync-upload-group-title" style={{ margin: 0 }}>{t('uploadPickTitle')}</div>
              <div className="dsh-sync-hint" style={{ marginTop: 2 }}>{t('uploadPickHint')}</div>
            </div>
            <div className="dsh-sync-upload-pick-tools">
              <button type="button" className="dsh-sync-btn is-small" onClick={selectAllConfig} disabled={uploading || refreshing || loading}>{t('uploadPickAllConfig')}</button>
              <button type="button" className="dsh-sync-btn is-small" onClick={selectAllData} disabled={uploading || refreshing || loading}>{t('uploadPickAllData')}</button>
              <button type="button" className="dsh-sync-btn is-small" onClick={clearSelection} disabled={uploading || refreshing || loading || selectedAspectCount === 0}>{t('uploadPickClear')}</button>
            </div>
          </div>
          <div className="dsh-sync-upload-pick-list">
            {choices.map((c) => {
              const key = c.key || c.name;
              const isSource = c.kind === 'source';
              const sel = selection[key] || {};
              const cfgLocal = c.configEntries > 0;
              const dataLocal = c.dataFiles + c.secretFiles > 0;
              const cfgDisabled = !cfgLocal && c.remoteConfigEntries === 0;
              const dataDisabled = !dataLocal && c.remoteDataFiles === 0;
              const cfgText = cfgLocal
                ? t('uploadPickConfigCount', { count: c.configEntries })
                : t('uploadPickConfigRemoteOnly', { count: c.remoteConfigEntries });
              const dataCount = c.dataFiles + c.secretFiles;
              const dataText = dataLocal
                ? t('uploadPickDataCount', { count: dataCount })
                : t('uploadPickDataRemoteOnly', { count: c.remoteDataFiles });
              const displayName = c.labelKey ? t(c.labelKey) : c.name;
              const helpText = isSource && c.helpKey ? t(c.helpKey) : '';
              return (
                <div key={key} className="dsh-sync-upload-pick-row">
                  <span className="dsh-sync-upload-pick-name">
                    {isSource ? <span className="dsh-sync-badge is-info" style={{ marginRight: 6 }}>{t('settingsSectionTitle')}</span> : null}
                    {displayName}
                    {helpText ? <HelpTip text={helpText} /> : null}
                    {isSource && c.requiresRestart ? <span className="dsh-sync-badge is-warn" style={{ marginLeft: 6 }}>{t('restartRequiredBadge')}</span> : null}
                  </span>
                  <label className={`dsh-sync-check${cfgDisabled ? ' is-disabled' : ''}`}>
                    <input
                      type="checkbox"
                      checked={!!sel.config}
                      disabled={cfgDisabled || uploading || refreshing || loading}
                      onChange={(e) => toggleAspect(key, 'config', e.target.checked)}
                    />
                    <span>{cfgText}</span>
                  </label>
                  {!isSource ? (
                    <label className={`dsh-sync-check${dataDisabled ? ' is-disabled' : ''}`}>
                      <input
                        type="checkbox"
                        checked={!!sel.data}
                        disabled={dataDisabled || uploading || refreshing || loading}
                        onChange={(e) => toggleAspect(key, 'data', e.target.checked)}
                      />
                      <span>{dataText}</span>
                    </label>
                  ) : null}
                </div>
              );
            })}
          </div>
          <div className="dsh-sync-hint" style={{ marginTop: 4 }}>
            {t('uploadPickSummary', { config: selectedConfigCount, data: selectedDataCount })}
          </div>
        </div>
      ) : null}

      {needsPass ? <p className="dsh-sync-hint">{t('passphraseNeededUpload')}</p> : null}
      {needsPass && !passphrase ? <p className="dsh-sync-hint">{t('passphraseNotSetHint')}</p> : null}
      {needsPass && passphrase ? <p className="dsh-sync-hint">{t('passphraseHint')}</p> : null}

      {!loading && ch ? (
        !ch.hasChanges ? (
          <div className="dsh-sync-notice">
            {selectedAspectCount === 0 && hasChoices ? t('uploadPickNothingYet') : t('uploadNoChanges')}
          </div>
        ) : (
          <div className="dsh-sync-upload-list">
            <div className="dsh-sync-upload-group-title" style={{ margin: 0 }}>{t('uploadChanges')}{preview && preview.expectedHead ? ` · HEAD ${String(preview.expectedHead).slice(0, 7)}` : ''}</div>
            <ChangeGroup label={t('pluginsAdded')} items={ch.pluginsAdded} />
            <ChangeGroup label={t('pluginsRemoved')} items={ch.pluginsRemoved} />
            <ChangeGroup label={t('pluginsChanged')} items={ch.pluginsChanged} />
            <ChangeGroup label={t('configsAdded')} items={ch.configsAdded} />
            <ChangeGroup label={t('configsRemoved')} items={ch.configsRemoved} />
            <ChangeGroup label={t('configsChanged')} items={ch.configsChanged} />
            <ChangeGroup label={`${t('modalConfig')} · ${t('details')}`} items={configItems} />
            <ChangeGroup label={`${t('settingChanges')} · ${t('details')}`} items={settingItems} />
            {(ch.dataFilesAdded || ch.dataFilesRemoved || ch.dataFilesChanged) ? (
              <ChangeGroup label={`${t('modalData')} · ${t('details')}`} items={numericData} />
            ) : null}
            <ChangeGroup label={`${t('modalData')} · ${t('uploadChanges')}`} items={dataItems} />
          </div>
        )
      ) : null}
      {ch && ch.secretsPreserved ? <p className="dsh-sync-hint">{t('secretsPreservedNote')}</p> : null}
      {preview && Array.isArray(preview.warnings) && preview.warnings.length > 0 ? (
        <div className="dsh-sync-upload-group">
          <div className="dsh-sync-upload-group-title">{t('uploadWarnings')}</div>
          <ul className="dsh-sync-upload-items">
            {preview.warnings.map((w, i) => <li key={i}>{String(w)}</li>)}
          </ul>
        </div>
      ) : null}
    </Modal>
  );
}