import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api.js';
import { errorText, formatTime, shortHead } from '../helpers.js';
import { useT } from '../t-context.js';
import { PluginRow } from './PluginRow.jsx';
import { SettingRow } from './SettingRow.jsx';
import { HelpTip } from './HelpTip.jsx';
import { DiffModal } from './DiffModal.jsx';
import { SettingsModal } from './SettingsModal.jsx';
import { UploadPreviewModal } from './UploadPreviewModal.jsx';
import { BuildApprovalModal } from './BuildApprovalModal.jsx';
import { ConfirmModal } from './ConfirmModal.jsx';
import { PluginProgressModal } from './PluginProgressModal.jsx';
import { ActionDetails } from './ActionDetails.jsx';
import { ToastStack } from './Toast.jsx';

function newRequestId() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  } catch { /* fall through */ }
  return `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function eligibleRow(row, remoteLoaded) {
  return remoteLoaded && !row.localPathOnly && (!!row.local || !!row.remote);
}

function eligibleSource(source, remoteLoaded) {
  return remoteLoaded && !!(source && source.config && source.config.state !== 'none');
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

function selectionMapEqual(a, b) {
  return JSON.stringify(cleanSelectionMap(a)) === JSON.stringify(cleanSelectionMap(b));
}

function buildApplyItems(rows, sources, selections, onlyRemote) {
  const items = [];
  for (const row of rows || []) {
    if (row.localPathOnly) continue;
    const sel = selections[row.name] || {};
    let config = !!sel.config;
    let data = !!sel.data;
    if (onlyRemote) {
      // "Apply remote-updated only" ignores the checkboxes: it auto-picks remote-newer items.
      config = !!(row.config && row.config.state === 'remote-changed');
      data = !!(row.data && (row.data.state === 'remote-changed' || row.data.state === 'diverged'));
    }
    if (!config && !data) continue;
    const item = { plugin: row.name };
    if (config) item.config = { selected: true };
    if (data) item.data = { selected: true };
    items.push(item);
  }
  for (const source of sources || []) {
    if (!source || !source.config || source.config.state === 'none') continue;
    const sel = selections[source.key] || {};
    let config = !!sel.config;
    if (onlyRemote) config = source.config.state === 'remote-changed';
    if (!config) continue;
    items.push({ source: source.id, config: { selected: true } });
  }
  return items;
}

function actionSummary(res) {
  if (!res || typeof res !== 'object') return null;
  const out = {
    kind: 'action',
    action: res.action || null,
    plugin: res.plugin || null,
    source: res.source || null,
    decision: res.decision || null,
    application: res.application || null,
    stage: res.stage || null,
    target: res.target || null,
    version: res.version || null,
    warnings: Array.isArray(res.warnings) ? res.warnings : [],
    error: res.error || null,
    message: typeof res.message === 'string' ? res.message : null,
    restartRequired: !!res.restartRequired || res.application === 'restart-required',
    backupDir: res.backupDir || null,
    details: res.details || extractActionDetails(res.error) || null,
  };
  return out;
}

function extractActionDetails(source) {
  if (!source || typeof source !== 'object') return null;
  const candidates = [
    source.details?.result?.details,
    source.details?.details,
    source.details,
    source.error?.details?.result?.details,
    source.error?.details?.details,
    source.error?.details,
  ];
  for (const item of candidates) {
    if (item && typeof item === 'object'
      && (Array.isArray(item.commands) || typeof item.output === 'string' || typeof item.logPath === 'string')) {
      return item;
    }
  }
  return null;
}

function actionFailure(t, err) {
  const src = err && typeof err === 'object' && err.error && typeof err.error === 'object' ? err.error : (err || {});
  const code = (err && typeof err.code === 'string' && err.code) || (typeof src.code === 'string' ? src.code : null);
  const raw = (err && typeof err.message === 'string' && err.message)
    || (typeof src.message === 'string' ? src.message : '')
    || '';
  return {
    code,
    message: errorText(t, { code, message: raw }),
    details: extractActionDetails(err) || extractActionDetails(src),
  };
}

function StatCard({ label, value, tone, title }) {
  const zero = !value;
  return (
    <div className={`dsh-sync-stat${zero ? ' is-zero' : (tone ? ` is-${tone}` : '')}`} title={title}>
      <span className="dsh-sync-stat-label">{label}</span>
      <span className="dsh-sync-stat-value">{value || 0}</span>
    </div>
  );
}

export function SyncPanel({ embedded = false }) {
  const t = useT();
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [busyLabel, setBusyLabel] = useState('');
  const busyRef = useRef(false);
  const [passphrase, setPassphrase] = useState('');
  const [selections, setSelections] = useState({});
  const [uploadSelections, setUploadSelections] = useState({});
  const [hydrated, setHydrated] = useState(false);
  const applySavedJsonRef = useRef('{}');
  const uploadSavedJsonRef = useRef('{}');
  const applySaveChainRef = useRef(Promise.resolve());
  const uploadSaveChainRef = useRef(Promise.resolve());
  const passphraseRef = useRef('');
  const passphraseHydratedRef = useRef(false);
  const passphraseDirtyRef = useRef(false);
  const passphraseSavedRef = useRef('');
  const passphraseTimerRef = useRef(null);
  const passphraseSaveChainRef = useRef(Promise.resolve());
  passphraseRef.current = passphrase;
  const [toasts, setToasts] = useState([]);
  const toastSeq = useRef(0);
  const [result, setResult] = useState(null);
  const [modal, setModal] = useState(null);
  const [approval, setApproval] = useState(null);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removeError, setRemoveError] = useState('');
  const [removeDeleteData, setRemoveDeleteData] = useState(false);
  const [actionTarget, setActionTarget] = useState(null);
  const [actionProgress, setActionProgress] = useState(null);
  const aliveRef = useRef(true);
  const progressRequestId = actionProgress && !actionProgress.failed ? actionProgress.requestId : '';

  const mounted = useCallback(() => aliveRef.current, []);
  useEffect(() => {
    aliveRef.current = true;
    return () => { aliveRef.current = false; };
  }, []);

  // Poll live execution details while an install/upgrade runs; details stay collapsed until opened.
  useEffect(() => {
    if (!progressRequestId) return undefined;
    let active = true;
    let timer = null;
    const tick = async () => {
      try {
        const data = await api('action-log', { requestId: progressRequestId });
        if (!active) return;
        if (data && data.details) {
          setActionProgress((cur) => (
            cur && cur.requestId === progressRequestId && !cur.failed
              ? { ...cur, details: data.details }
              : cur
          ));
        }
      } catch { /* log polling is best-effort */ }
      if (active) timer = setTimeout(tick, 1000);
    };
    timer = setTimeout(tick, 500);
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [progressRequestId]);

  const commitPassphrase = useCallback(async () => {
    if (passphraseTimerRef.current) {
      clearTimeout(passphraseTimerRef.current);
      passphraseTimerRef.current = null;
    }
    if (!passphraseHydratedRef.current) return;
    const value = passphraseRef.current || '';
    if (!passphraseDirtyRef.current || value === passphraseSavedRef.current) return;
    passphraseDirtyRef.current = false;
    passphraseSavedRef.current = value;
    const run = passphraseSaveChainRef.current
      .catch(() => {})
      .then(() => api('passphrase', { action: 'set', passphrase: value }));
    passphraseSaveChainRef.current = run.catch(() => {});
    try {
      await run;
    } catch (err) {
      passphraseSavedRef.current = null;
      passphraseDirtyRef.current = true;
      throw err;
    }
  }, []);

  const schedulePassphraseCommit = useCallback(() => {
    if (passphraseTimerRef.current) clearTimeout(passphraseTimerRef.current);
    passphraseTimerRef.current = setTimeout(() => {
      passphraseTimerRef.current = null;
      void commitPassphrase().catch(() => {});
    }, 350);
  }, [commitPassphrase]);

  const handlePassphraseChange = useCallback((value) => {
    passphraseDirtyRef.current = true;
    setPassphrase(value);
    passphraseRef.current = value;
    if (passphraseHydratedRef.current) schedulePassphraseCommit();
  }, [schedulePassphraseCommit]);

  // Restore the locally saved passphrase (state/passphrase.json) on mount.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await api('passphrase', { action: 'get' });
        if (!active) return;
        const saved = data && typeof data.passphrase === 'string' ? data.passphrase : '';
        passphraseSavedRef.current = saved;
        passphraseHydratedRef.current = true;
        if (passphraseDirtyRef.current) {
          schedulePassphraseCommit();
        } else if (saved) {
          passphraseRef.current = saved;
          setPassphrase(saved);
        }
      } catch {
        if (active) passphraseHydratedRef.current = true;
      }
    })();
    return () => { active = false; };
  }, [schedulePassphraseCommit]);

  // Flush an unsaved passphrase edit when the panel unmounts (leaving the settings section).
  useEffect(() => () => {
    if (passphraseTimerRef.current) {
      clearTimeout(passphraseTimerRef.current);
      passphraseTimerRef.current = null;
    }
    if (!passphraseDirtyRef.current) return;
    const value = passphraseRef.current || '';
    if (value === passphraseSavedRef.current) return;
    passphraseDirtyRef.current = false;
    passphraseSavedRef.current = value;
    void passphraseSaveChainRef.current
      .catch(() => {})
      .then(() => api('passphrase', { action: 'set', passphrase: value }))
      .catch(() => {});
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((x) => x.id !== id));
  }, []);

  const addToast = useCallback((text, kind = 'info') => {
    const id = ++toastSeq.current;
    setToasts((prev) => [...prev.slice(-4), { id, text, kind }]);
    if (kind !== 'error') {
      setTimeout(() => {
        if (mounted()) setToasts((prev) => prev.filter((x) => x.id !== id));
      }, 4800);
    }
  }, [mounted]);

  const loadStatus = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const st = await api('status');
      if (!mounted()) return st;
      setStatus(st);
      setLoadError(null);
      return st;
    } catch (err) {
      if (!mounted()) return null;
      if (!silent) setLoadError(err);
      return null;
    } finally {
      if (mounted() && !silent) setLoading(false);
    }
  }, [mounted]);

  useEffect(() => {
    loadStatus(false);
  }, [loadStatus]);

  const remoteLoaded = !!(status && status.remote && status.remote.loaded);
  const rows = useMemo(() => (status && Array.isArray(status.rows) ? status.rows : []), [status]);
  const sources = useMemo(() => (status && Array.isArray(status.sources) ? status.sources : []), [status]);

  useEffect(() => {
    if (!status) return;
    const first = !hydrated;
    if (first) setHydrated(true);
    const savedApply = first && status.selections && typeof status.selections === 'object'
      ? cleanSelectionMap(status.selections.apply)
      : null;
    const savedUpload = first && status.selections && typeof status.selections === 'object'
      ? cleanSelectionMap(status.selections.upload)
      : null;
    if (savedUpload && Object.keys(savedUpload).length > 0) setUploadSelections(savedUpload);
    const loaded = !!(status.remote && status.remote.loaded);
    setSelections((prev) => {
      let next = prev;
      if (savedApply && Object.keys(savedApply).length > 0) next = { ...prev, ...savedApply };
      if (loaded) {
        const pruned = {};
        for (const row of status.rows || []) {
          if (!eligibleRow(row, loaded)) continue;
          const sel = next[row.name];
          if (!sel) continue;
          const item = {};
          if (sel.config) item.config = true;
          if (sel.data) item.data = true;
          if (Object.keys(item).length > 0) pruned[row.name] = item;
        }
        for (const source of status.sources || []) {
          if (!eligibleSource(source, loaded)) continue;
          const sel = next[source.key];
          if (sel && sel.config) pruned[source.key] = { config: true };
        }
        if (!selectionMapEqual(next, pruned)) next = pruned;
      }
      return selectionMapEqual(next, prev) ? prev : next;
    });
    // Hydration only happens on the first status; later status updates only prune stale picks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // Persist checkbox selections per profile; save chains keep rapid toggles in order.
  useEffect(() => {
    if (!hydrated) return;
    const cleaned = cleanSelectionMap(selections);
    const json = JSON.stringify(cleaned);
    if (json === applySavedJsonRef.current) return;
    applySavedJsonRef.current = json;
    const persist = () => api('selections', { scope: 'apply', selections: cleaned });
    applySaveChainRef.current = applySaveChainRef.current
      .catch(() => {})
      .then(persist)
      .catch(async () => {
        await new Promise((resolve) => setTimeout(resolve, 500));
        try {
          await persist();
        } catch {
          if (applySavedJsonRef.current === json) applySavedJsonRef.current = '';
        }
      });
  }, [hydrated, selections]);

  useEffect(() => {
    if (!hydrated) return;
    const cleaned = cleanSelectionMap(uploadSelections);
    const json = JSON.stringify(cleaned);
    if (json === uploadSavedJsonRef.current) return;
    uploadSavedJsonRef.current = json;
    const persist = () => api('selections', { scope: 'upload', selections: cleaned });
    uploadSaveChainRef.current = uploadSaveChainRef.current
      .catch(() => {})
      .then(persist)
      .catch(async () => {
        await new Promise((resolve) => setTimeout(resolve, 500));
        try {
          await persist();
        } catch {
          if (uploadSavedJsonRef.current === json) uploadSavedJsonRef.current = '';
        }
      });
  }, [hydrated, uploadSelections]);

  const runExclusive = useCallback(async (label, fn) => {
    if (busyRef.current) return undefined;
    busyRef.current = true;
    setBusyLabel(label);
    try {
      return await fn();
    } finally {
      busyRef.current = false;
      if (mounted()) setBusyLabel('');
    }
  }, [mounted]);

  const executeAction = useCallback(async (payload, opts = {}) => {
    try {
      const res = await api('action', payload);
      if (!mounted()) return res;
      if (res && res.pending) {
        if (res.status) setStatus(res.status);
        setApproval({
          pendingBuilds: Array.isArray(res.pendingBuilds) ? res.pendingBuilds : [],
          payload,
          opts,
          busy: false,
        });
        return res;
      }
      if (res && res.status) setStatus(res.status);
      else void loadStatus(true);
      const summary = actionSummary(res);
      if (summary) setResult(summary);
      if (res && res.ok === false) {
        addToast(errorText(t, res.error || { message: res.message }), 'error');
        opts.onError?.(res);
        return res;
      }
      if (res && res.warning) addToast(res.warning, 'warn');
      else if (res && res.restartRequired) addToast(t('restartRequired'), 'warn');
      else if (res && res.application === 'overridden') addToast(t('operationResult') + ' · ' + (res.message || t('actionDone')), 'warn');
      else addToast(t('actionDone'), 'success');
      opts.onSuccess?.(res, payload);
      return res;
    } catch (err) {
      if (!mounted()) return null;
      // A concurrent request rejected as busy must not overwrite the result of the operation that holds the lock.
      if (err && err.code === 'busy') {
        addToast(errorText(t, err), 'error');
        opts.onError?.(err);
        return null;
      }
      setResult({
        kind: 'error',
        action: payload.action || null,
        plugin: payload.plugin || null,
        error: { code: err && err.code, message: errorText(t, err) },
        details: extractActionDetails(err),
      });
      addToast(errorText(t, err), 'error');
      opts.onError?.(err);
      return null;
    }
  }, [addToast, loadStatus, mounted, t]);

  const runAction = useCallback((payload, opts = {}) => {
    return runExclusive(`action:${payload && payload.action ? payload.action : 'action'}`, () => executeAction(payload, opts));
  }, [executeAction, runExclusive]);

  const approveBuilds = useCallback(async () => {
    const current = approval;
    if (!current) return;
    setApproval(null);
    const payload = current.payload || {};
    const requestId = typeof payload.requestId === 'string' ? payload.requestId : '';
    await runExclusive('approve-builds', async () => {
      let failure = null;
      if (mounted()) {
        setActionProgress({
          action: payload.action === 'upgrade' ? 'upgrade' : 'install',
          plugin: payload.plugin || '',
          requestId,
          cancelling: false,
          failed: false,
          failure: null,
          details: null,
        });
      }
      try {
        const res = await executeAction(
          { ...payload, approvedBuilds: current.pendingBuilds },
          { ...current.opts, onError: (e) => { failure = e; } },
        );
        if (!mounted()) return;
        if (res && res.pending) { setActionProgress(null); return; } // executeAction stored the next pending state
        if (failure) {
          setActionProgress((cur) => (cur && cur.requestId === requestId
            ? { ...cur, cancelling: false, failed: true, failure: actionFailure(t, failure) }
            : cur));
          return;
        }
        setActionProgress(null);
      } catch (err) {
        if (!mounted()) return;
        failure = err;
        setActionProgress((cur) => (cur && cur.requestId === requestId
          ? { ...cur, cancelling: false, failed: true, failure: actionFailure(t, failure) }
          : cur));
      }
    });
  }, [approval, executeAction, mounted, runExclusive, t]);

  const rejectBuilds = useCallback(() => {
    if (approval && approval.busy) return;
    setApproval(null);
  }, [approval]);

  const doRefresh = useCallback(() => {
    return runExclusive('refresh', async () => {
      try {
        const data = await api('refresh');
        if (!mounted()) return;
        if (data && data.status) setStatus(data.status);
        else void loadStatus(true);
        addToast(t('refreshDone'), 'success');
      } catch (err) {
        if (!mounted()) return;
        addToast(errorText(t, err), 'error');
      }
    });
  }, [addToast, loadStatus, mounted, runExclusive, t]);

  // Local-only refresh: re-captures the local profile and re-compares against the cached remote snapshot
  // (no git fetch). Use it after editing a plugin config/data locally.
  const doReload = useCallback(() => {
    return runExclusive('reload', async () => {
      try {
        const data = await api('status');
        if (!mounted()) return;
        if (data) setStatus(data);
        addToast(t('reloadDone'), 'success');
      } catch (err) {
        if (!mounted()) return;
        addToast(errorText(t, err), 'error');
      }
    });
  }, [addToast, mounted, runExclusive, t]);

  // Auto re-check local changes when the window regains focus (silent, local-only, skipped while busy).
  useEffect(() => {
    const onWake = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (busyRef.current) return;
      void loadStatus(true);
    };
    window.addEventListener('focus', onWake);
    document.addEventListener('visibilitychange', onWake);
    return () => {
      window.removeEventListener('focus', onWake);
      document.removeEventListener('visibilitychange', onWake);
    };
  }, [loadStatus]);

  const toggleSelection = useCallback((name, aspect, checked) => {
    setSelections((prev) => ({
      ...prev,
      [name]: { config: false, data: false, ...(prev[name] || {}), [aspect]: !!checked },
    }));
  }, []);

  const conflictRows = useMemo(() => {
    if (!remoteLoaded) return [];
    const list = rows.filter((row) => {
      const sel = selections[row.name] || {};
      return (row.config && row.config.conflict && sel.config)
        || (row.data && row.data.conflict && sel.data);
    });
    const sourceList = sources.filter((source) => {
      const sel = selections[source.key] || {};
      return !!(source.config && source.config.conflict && sel.config);
    });
    return [...list, ...sourceList];
  }, [rows, sources, selections, remoteLoaded]);

  const selectedConflictStats = useMemo(() => {
    if (!remoteLoaded) return { conflicts: 0, versionConflicts: 0 };
    let conflicts = 0;
    let versionConflicts = 0;
    for (const row of rows) {
      const sel = selections[row.name] || {};
      const cfgConflict = !!(row.config && row.config.conflict && sel.config);
      const dataConflict = !!(row.data && row.data.conflict && sel.data);
      if (cfgConflict || dataConflict) conflicts += 1;
      if (row.config && row.config.state === 'version-conflict' && sel.config) versionConflicts += 1;
    }
    for (const source of sources) {
      const sel = selections[source.key] || {};
      if (source.config && source.config.conflict && sel.config) conflicts += 1;
    }
    return { conflicts, versionConflicts };
  }, [rows, sources, selections, remoteLoaded]);

  const selectedCounts = useMemo(() => {
    let config = 0;
    let data = 0;
    for (const row of rows) {
      if (!eligibleRow(row, remoteLoaded)) continue;
      const sel = selections[row.name] || {};
      if (sel.config) config += 1;
      if (sel.data) data += 1;
    }
    for (const source of sources) {
      if (!eligibleSource(source, remoteLoaded)) continue;
      const sel = selections[source.key] || {};
      if (sel.config) config += 1;
    }
    return { config, data };
  }, [rows, sources, selections, remoteLoaded]);

  const remoteOnlyItems = useMemo(
    () => (remoteLoaded ? buildApplyItems(rows, sources, selections, true) : []),
    [rows, sources, selections, remoteLoaded],
  );

  const applyItems = useCallback(async (items) => {
    if (!items || items.length === 0) {
      addToast(t('nothingToApply'), 'info');
      return;
    }
    await runExclusive('apply', async () => {
      try {
        const data = await api('apply', { items, passphrase: passphrase || '' });
        if (!mounted()) return;
        if (data && data.status) setStatus(data.status);
        else void loadStatus(true);
        const results = Array.isArray(data && data.results) ? data.results : [];
        setResult({ kind: 'apply', results });
        let failed = 0;
        let restartRequired = false;
        for (const r of results) {
          for (const aspect of ['config', 'data']) {
            const o = r && r[aspect];
            if (o && (o.status === 'error' || r.error)) failed += 1;
            if (o && (o.requiresRestart || o.restartRequired)) restartRequired = true;
          }
        }
        if (failed === 0 && restartRequired) addToast(t('restartRequiredToast'), 'warn');
        else if (failed === 0) addToast(t('applyDone'), 'success');
        else addToast(t('applyPartial'), 'warn');
      } catch (err) {
        if (!mounted()) return;
        setResult({ kind: 'error', error: { code: err && err.code, message: errorText(t, err) } });
        addToast(errorText(t, err), 'error');
      }
    });
  }, [addToast, loadStatus, mounted, passphrase, runExclusive, t]);

  const onApplySelected = useCallback(() => {
    if (!remoteLoaded || conflictRows.length > 0) return;
    const items = buildApplyItems(rows, sources, selections, false);
    void applyItems(items);
  }, [applyItems, conflictRows.length, remoteLoaded, rows, sources, selections]);

  const onApplyRemoteOnly = useCallback(() => {
    if (!remoteLoaded || conflictRows.length > 0) return;
    const items = buildApplyItems(rows, sources, selections, true);
    void applyItems(items);
  }, [applyItems, conflictRows.length, remoteLoaded, rows, sources, selections]);

  const openDiff = useCallback((plugin, tab) => {
    if (busyRef.current) return;
    setModal({ type: 'diff', plugin, tab: tab === 'data' ? 'data' : 'config' });
  }, []);

  const openSourceDiff = useCallback((source) => {
    if (busyRef.current) return;
    setModal({ type: 'diff', source, tab: 'config' });
  }, []);

  const onActionClick = useCallback((action, plugin) => {
    if (busyRef.current) return;
    if (action === 'remove') {
      setRemoveError('');
      setRemoveDeleteData(false);
      setRemoveTarget(plugin);
      return;
    }
    if (action === 'install' || action === 'upgrade') {
      setActionTarget({ action, plugin });
      return;
    }
    void runAction({ action, plugin });
  }, [runAction]);

  const onPluginActionConfirm = useCallback(() => {
    const target = actionTarget;
    if (!target || busyRef.current) return;
    setActionTarget(null);
    const requestId = newRequestId();
    const payload = { action: target.action, plugin: target.plugin, requestId };
    setActionProgress({
      action: target.action,
      plugin: target.plugin,
      requestId,
      cancelling: false,
      failed: false,
      failure: null,
      details: null,
    });
    let failure = null;
    const pending = runAction(payload, { onError: (e) => { failure = e; } });
    if (pending && typeof pending.then === 'function') {
      void pending.then(() => {
        if (!mounted()) return;
        if (!failure) { setActionProgress(null); return; }
        setActionProgress((cur) => (cur && cur.requestId === requestId
          ? { ...cur, cancelling: false, failed: true, failure: actionFailure(t, failure) }
          : cur));
      });
    } else if (mounted()) {
      setActionProgress(null);
    }
  }, [actionTarget, mounted, runAction, t]);

  const onCancelProgress = useCallback(async () => {
    const current = actionProgress;
    if (!current || !current.requestId || current.action !== 'install' || current.cancelling) return;
    setActionProgress({ ...current, cancelling: true });
    let timer;
    try {
      const res = await Promise.race([
        api('action', { action: 'cancel-install', requestId: current.requestId }),
        new Promise((resolve) => { timer = setTimeout(() => resolve({ status: 'unresponsive' }), 15000); }),
      ]);
      if (!mounted()) return;
      const status = res && res.status;
      if (status === 'too-late' || status === 'not-running' || status === 'unresponsive') {
        addToast(
          status === 'too-late' ? t('cancelTooLate') : status === 'not-running' ? t('cancelNotRunning') : t('cancelPending'),
          status === 'too-late' ? 'warn' : 'info',
        );
        setActionProgress((cur) => (cur && cur.requestId === current.requestId ? { ...cur, cancelling: false } : cur));
      } else if (status === 'cancelled') {
        addToast(t('cancelAccepted'), 'info');
      }
    } catch (err) {
      if (!mounted()) return;
      addToast(errorText(t, err), 'error');
      setActionProgress((cur) => (cur && cur.requestId === current.requestId ? { ...cur, cancelling: false } : cur));
    } finally {
      clearTimeout(timer);
    }
  }, [actionProgress, addToast, mounted, t]);

  const onRemoveConfirm = useCallback(() => {
    if (!removeTarget) return;
    setRemoveError('');
    const payload = { action: 'remove', plugin: removeTarget };
    if (removeDeleteData) payload.deleteData = true;
    void runAction(payload, {
      onSuccess: () => { setRemoveTarget(null); setRemoveDeleteData(false); },
      onError: (err) => setRemoveError(errorText(t, err)),
    });
  }, [removeDeleteData, removeTarget, runAction, t]);

  const onUploadDone = useCallback((res) => {
    setModal(null);
    if (res && res.status) setStatus(res.status);
    else void loadStatus(true);
    const head = (res && (res.upload?.head || res.head)) || null;
    const noChanges = !!(res && (res.noChanges || res.upload?.noChanges));
    if (noChanges) addToast(t('uploadedNoChanges'), 'success');
    else addToast(t('uploaded', { head: shortHead(head) }), 'success');
  }, [addToast, loadStatus, t]);

  const onSettingsSaved = useCallback((data) => {
    setModal(null);
    if (data && Array.isArray(data.rows)) setStatus(data);
    else void loadStatus(true);
    addToast(t('saved'), 'success');
  }, [addToast, loadStatus, t]);

  const busy = !!busyLabel;
  const settings = (status && status.settings) || {};
  const git = (status && status.git) || {};
  const summary = (status && status.summary) || {};
  const secretSync = !!(status && status.secretSync && status.secretSync.enabled);
  const removeRow = removeTarget ? rows.find((r) => r.name === removeTarget) : null;
  const removeDataDir = removeRow && removeRow.dataDir && removeRow.dataDir.exists ? removeRow.dataDir : null;
  const rootClass = `dsh-sync-root${embedded ? ' dsh-sync-embedded' : ''}`;

  return (
    <div className={rootClass}>
      <div className="dsh-sync-inner">
        <div className="dsh-sync-header">
          <div style={{ minWidth: 0 }}>
            <h2 className="dsh-sync-title">{t('title')}</h2>
            <p className="dsh-sync-subtitle">{t('subtitle')}</p>
          </div>
          <div className="dsh-sync-header-actions">
            <button type="button" className="dsh-sync-btn" onClick={doReload} disabled={busy || loading || !status}>
              {busyLabel === 'reload' ? <span className="dsh-sync-spinner" aria-hidden="true" /> : null}
              {busyLabel === 'reload' ? t('reloading') : t('reload')}
            </button>
            <button type="button" className="dsh-sync-btn is-primary" onClick={doRefresh} disabled={busy || loading}>
              {busyLabel === 'refresh' ? <span className="dsh-sync-spinner" aria-hidden="true" /> : null}
              {busyLabel === 'refresh' ? t('refreshing') : t('refresh')}
            </button>
            <button type="button" className="dsh-sync-btn" onClick={() => setModal({ type: 'upload' })} disabled={busy || loading || !status}>
              {t('uploadButton')}
            </button>
            <button type="button" className="dsh-sync-btn" onClick={() => setModal({ type: 'settings' })} disabled={busy || loading || !status}>
              {t('settings')}
            </button>
          </div>
        </div>

        {status ? (
          <div className="dsh-sync-pills">
            <span className="dsh-sync-pill">{t('gitUrl')}: <b className="dsh-sync-mono">{settings.gitUrl || '—'}</b></span>
            <span className="dsh-sync-pill">profile: <b>{status.profile?.name || '—'}</b></span>
            <span className="dsh-sync-pill">{t('branch')}: <b className="dsh-sync-mono">{settings.branch || '—'}</b></span>
            <span className="dsh-sync-pill">{t('subdir')}: <b className="dsh-sync-mono">{settings.subdir || '—'}</b></span>
            <span className="dsh-sync-pill">{t('head')}: <b className="dsh-sync-mono">{shortHead(git.head || git.remoteHead)}</b></span>
            <span className="dsh-sync-pill">{t('lastRefresh')}: <b>{git.lastRefreshAt ? formatTime(git.lastRefreshAt) : t('never')}</b></span>
            {secretSync ? (
              <span className="dsh-sync-pill">{t('passphrase')}: <b>{passphrase ? t('passphraseSet') : t('passphraseUnset')}</b></span>
            ) : null}
            {git.error ? <span className="dsh-sync-pill is-error">{git.error.code || t('error')}: {String(git.error.message || '').slice(0, 120)}</span> : null}
          </div>
        ) : null}

        {loading && !status ? (
          <div className="dsh-sync-loading"><span className="dsh-sync-spinner" aria-hidden="true" />{t('loading')}</div>
        ) : null}

        {loadError ? (
          <div className="dsh-sync-notice is-danger" role="alert">
            <div>
              <div className="dsh-sync-notice-title">{t('loadFailed')}</div>
              <div>{errorText(t, loadError)}</div>
            </div>
            <button type="button" className="dsh-sync-btn" onClick={() => loadStatus(false)}>{t('retry')}</button>
          </div>
        ) : null}

        {status ? (
          <>
            <div className="dsh-sync-summary">
              <StatCard label={t('sumTotal')} value={summary.total || 0} />
              <StatCard label={t('sumConflicts')} value={selectedConflictStats.conflicts} tone="danger" title={t('sumConflictsHint')} />
              <StatCard label={t('sumVersionConflicts')} value={selectedConflictStats.versionConflicts} tone="danger" title={t('sumConflictsHint')} />
              <StatCard label={t('sumUpdatable')} value={summary.updatable || 0} tone="info" />
              <StatCard label={t('sumRemoteOnly')} value={summary.remoteOnly || 0} tone="info" />
              <StatCard label={t('sumEnabledMismatch')} value={summary.enabledMismatch || 0} tone="warn" />
              <StatCard label={t('sumConfigUpdates')} value={summary.configRemoteChanged || 0} tone="info" />
              <StatCard label={t('sumDataUpdates')} value={summary.dataRemoteChanged || 0} tone="info" />
              <StatCard label={t('sumLocalPathOnly')} value={summary.localPathOnly || 0} />
            </div>

            {!remoteLoaded ? (
              <div className="dsh-sync-notice is-info">
                <div>
                  <div className="dsh-sync-notice-title">{t('notLoaded')}</div>
                  <div className="dsh-sync-hint">{t('notLoadedHint')}</div>
                </div>
                <button type="button" className="dsh-sync-btn is-primary" onClick={doRefresh} disabled={busy}>
                  {t('refresh')}
                </button>
              </div>
            ) : null}

            {rows.length === 0 ? (
              <div className="dsh-sync-notice">{t('noPlugins')}</div>
            ) : (
              <div className="dsh-sync-table-wrap">
                <table className="dsh-sync-table">
                  <thead>
                    <tr>
                      <th>{t('colPlugin')}</th>
                      <th>{t('colConfig')}</th>
                      <th>{t('colData')}</th>
                      <th>{t('colActions')}</th>
                      <th title={t('colSyncHint')}>{t('colSync')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <PluginRow
                        key={row.name}
                        row={row}
                        sel={selections[row.name]}
                        remoteLoaded={remoteLoaded}
                        busy={busy}
                        onToggle={toggleSelection}
                        onAction={onActionClick}
                        onOpenDiff={openDiff}
                        onRemoveRequest={(name) => {
                          setRemoveError('');
                          setRemoveDeleteData(false);
                          setRemoveTarget(name);
                        }}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {sources.length > 0 ? (
              <div className="dsh-sync-settings-section">
                <div className="dsh-sync-section-head">
                  <div className="dsh-sync-section-title">
                    {t('settingsSectionTitle')}
                    <HelpTip text={t('settingsSectionHelp')} />
                  </div>
                  <span className="dsh-sync-hint">{t('settingsSectionHelp')}</span>
                </div>
                <div className="dsh-sync-table-wrap">
                  <table className="dsh-sync-table">
                    <thead>
                      <tr>
                        <th>{t('colSetting')}</th>
                        <th>{t('colConfig')}</th>
                        <th>{t('colData')}</th>
                        <th>{t('colActions')}</th>
                        <th>{t('colSync')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sources.map((source) => (
                        <SettingRow
                          key={source.id}
                          source={source}
                          sel={selections[source.key]}
                          remoteLoaded={remoteLoaded}
                          busy={busy}
                          onToggle={toggleSelection}
                          onOpenDiff={openSourceDiff}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}

            {result ? (
              <div className="dsh-sync-result">
                <b>{t('operationResult')}</b>
                {result.kind === 'error' ? (
                  <span className="is-warn">{result.error?.message || t('errorGeneric')}</span>
                ) : null}
                {result.kind === 'action' ? (
                  <>
                    {result.action ? <span>{result.action}{result.plugin ? ` · ${result.plugin}` : (result.source ? ` · ${result.source}` : '')}</span> : null}
                    {result.application ? <span>application: {result.application}</span> : null}
                    {result.stage ? <span>stage: {result.stage}</span> : null}
                    {result.target ? <span>target: {result.target}</span> : null}
                    {result.version ? <span>version: {result.version}</span> : null}
                    {result.backupDir ? <span>{t('backupDirNote', { path: result.backupDir })}</span> : null}
                    {result.restartRequired ? <span className="is-warn">{t('restartRequired')}</span> : null}
                    {result.error ? <span className="is-warn">{result.error.code || ''} {result.error.message || ''}</span> : null}
                    {Array.isArray(result.warnings) && result.warnings.length > 0
                      ? <span className="is-warn">{t('warnings')}: {result.warnings.join('; ')}</span>
                      : null}
                  </>
                ) : null}
                {result.kind === 'error' ? (
                  <ActionDetails details={result.details} />
                ) : null}
                {result.kind === 'action' && result.details ? (
                  <ActionDetails details={result.details} />
                ) : null}
                {result.kind === 'apply' ? (
                  <>
                    {result.results.length === 0 ? <span>{t('nothingToApply')}</span> : null}
                    {result.results.map((r, i) => {
                      const cfg = r.config ? `配置:${r.config.status}${r.config.reason ? `(${r.config.reason})` : ''}${r.config.error ? `:${r.config.error.code || r.config.error.message || ''}` : ''}` : '';
                      const dat = r.data ? `数据:${r.data.status}${r.data.reason ? `(${r.data.reason})` : ''}${r.data.error ? `:${r.data.error.code || r.data.error.message || ''}` : ''}` : '';
                      const backupDir = (r.config && r.config.backupDir) || (r.data && r.data.backupDir) || null;
                      const backup = backupDir ? ` · ${t('backupDirNote', { path: backupDir })}` : '';
                      const err = r.error ? ` · ${r.error.code || ''} ${r.error.message || ''}` : '';
                      const displayName = r.plugin || r.source || '?';
                      const restart = (r.config && (r.config.requiresRestart || r.config.restartRequired)) ? ` · ${t('restartRequiredBadge')}` : '';
                      return (
                        <span key={`${displayName}-${i}`} className={r.error || r.config?.status === 'error' || r.data?.status === 'error' ? 'is-warn' : undefined}>
                          <b>{displayName}</b> {[cfg, dat].filter(Boolean).join(' / ')}{restart}{backup}{err}
                        </span>
                      );
                    })}
                  </>
                ) : null}
              </div>
            ) : null}

            <div className="dsh-sync-bottom">
              <div className="dsh-sync-bottom-info">
                <span>{t('selectedSummary', { config: selectedCounts.config, data: selectedCounts.data })}</span>
                {conflictRows.length > 0 ? (
                  <span className="dsh-sync-bottom-hint">{t('conflictHint', { count: conflictRows.length })}</span>
                ) : null}
              </div>
              <div className="dsh-sync-bottom-actions">
                <button
                  type="button"
                  className="dsh-sync-btn"
                  onClick={onApplyRemoteOnly}
                  disabled={busy || !remoteLoaded || conflictRows.length > 0 || remoteOnlyItems.length === 0}
                >
                  {t('onlyRemoteUpdated')}
                </button>
                <button
                  type="button"
                  className="dsh-sync-btn is-primary"
                  onClick={onApplySelected}
                  disabled={busy || !remoteLoaded || conflictRows.length > 0 || (selectedCounts.config === 0 && selectedCounts.data === 0)}
                >
                  {busyLabel === 'apply' ? <span className="dsh-sync-spinner" aria-hidden="true" /> : null}
                  {busyLabel === 'apply' ? t('applying') : t('applySelected')}
                </button>
              </div>
            </div>
          </>
        ) : null}
      </div>

      {modal && modal.type === 'settings' ? (
        <SettingsModal
          status={status}
          passphrase={passphrase}
          onPassphraseChange={handlePassphraseChange}
          onPassphraseCommit={commitPassphrase}
          onClose={() => { if (!busy) setModal(null); }}
          onSaved={onSettingsSaved}
        />
      ) : null}

      {modal && modal.type === 'diff' ? (
        <DiffModal
          plugin={modal.plugin}
          source={modal.source}
          initialTab={modal.source ? 'config' : modal.tab}
          passphrase={passphrase}
          syncSecrets={secretSync}
          busy={busy}
          onClose={() => { if (!busy) setModal(null); }}
          runAction={runAction}
          onChanged={() => { void loadStatus(true); }}
        />
      ) : null}

      {modal && modal.type === 'upload' ? (
        <UploadPreviewModal
          passphrase={passphrase}
          initialSelection={uploadSelections}
          onSelectionChange={setUploadSelections}
          onClose={() => { if (!busy) setModal(null); }}
          onDone={onUploadDone}
        />
      ) : null}

      {removeTarget ? (
        <ConfirmModal
          title={t('confirmRemoveTitle')}
          message={t('confirmRemoveMessage', { name: removeTarget })}
          confirmLabel={t('remove')}
          danger
          busy={busy}
          error={removeError}
          onConfirm={onRemoveConfirm}
          onCancel={() => { if (!busy) { setRemoveTarget(null); setRemoveDeleteData(false); } }}
        >
          {removeDataDir ? (
            <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginTop: 12, cursor: busy ? 'default' : 'pointer' }}>
              <input
                type="checkbox"
                checked={removeDeleteData}
                disabled={busy}
                onChange={(e) => setRemoveDeleteData(!!e.target.checked)}
                style={{ marginTop: 3 }}
              />
              <span style={{ minWidth: 0 }}>
                <span style={{ display: 'block', color: 'var(--dsh-sync-text)' }}>{t('confirmRemoveDeleteData')}</span>
                <code style={{ display: 'block', marginTop: 4, wordBreak: 'break-all', fontSize: 12 }}>{removeDataDir.path}</code>
                <span style={{ display: 'block', marginTop: 4, fontSize: 12, color: 'var(--dsh-sync-danger, #d93f3f)' }}>
                  {t('confirmRemoveDeleteDataHint')}
                </span>
              </span>
            </label>
          ) : null}
        </ConfirmModal>
      ) : null}

      {actionTarget ? (
        <ConfirmModal
          title={actionTarget.action === 'install' ? t('confirmInstallTitle') : t('confirmUpgradeTitle')}
          message={(() => {
            const row = rows.find((r) => r.name === actionTarget.plugin) || null;
            if (actionTarget.action === 'install') {
              return t('confirmInstallMessage', {
                name: actionTarget.plugin,
                version: (row && row.remote && row.remote.version) || '—',
              });
            }
            return t('confirmUpgradeMessage', {
              name: actionTarget.plugin,
              from: (row && row.local && row.local.version) || '—',
              to: (row && row.remote && row.remote.version) || '—',
            });
          })()}
          confirmLabel={actionTarget.action === 'install' ? t('install') : t('upgrade')}
          busy={busy}
          onConfirm={onPluginActionConfirm}
          onCancel={() => { if (!busy) setActionTarget(null); }}
        />
      ) : null}

      {actionProgress ? (
        <PluginProgressModal
          action={actionProgress.action}
          plugin={actionProgress.plugin}
          cancelling={!!actionProgress.cancelling}
          onCancel={actionProgress.action === 'install' && actionProgress.requestId ? onCancelProgress : null}
          failure={actionProgress.failure || null}
          details={actionProgress.details || null}
          onClose={() => setActionProgress(null)}
        />
      ) : null}

      {approval ? (
        <BuildApprovalModal
          pendingBuilds={approval.pendingBuilds}
          busy={!!approval.busy || busy}
          onApprove={approveBuilds}
          onReject={rejectBuilds}
        />
      ) : null}

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}