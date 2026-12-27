import { useCallback, useEffect, useRef, useState } from 'react';
import { Modal } from './Modal.jsx';
import { useT } from '../t-context.js';
import { api } from '../api.js';
import { errorText } from '../helpers.js';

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

export function UploadPreviewModal({ status, selected, passphrase, onPassphraseChange, onClose, onDone }) {
  const t = useT();
  const [phase, setPhase] = useState('loading');
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState(null);
  const aliveRef = useRef(true);

  useEffect(() => {
    aliveRef.current = true;
    return () => { aliveRef.current = false; };
  }, []);

  const runPreview = useCallback(async (pwd) => {
    setPhase('loading');
    setError(null);
    try {
      const data = await api('upload/preview', {
        selected: selected || {},
        passphrase: typeof pwd === 'string' ? pwd : '',
      });
      if (!aliveRef.current) return;
      setPreview(data);
      setPhase('ready');
    } catch (err) {
      if (!aliveRef.current) return;
      setError(err);
      setPhase('error');
    }
  }, [selected]);

  useEffect(() => {
    runPreview(passphrase);
    // Run once on open; later refreshes are explicit ("Preview again").
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loading = phase === 'loading';
  const uploading = phase === 'uploading';
  const ch = preview && preview.changes ? preview.changes : null;

  const doUpload = async () => {
    if (uploading || loading || !preview || !ch || !ch.hasChanges) return;
    setPhase('uploading');
    setError(null);
    try {
      const res = await api('upload', {
        expectedHead: preview.expectedHead ?? null,
        selected: selected || {},
        passphrase: typeof passphrase === 'string' ? passphrase : '',
      });
      if (!aliveRef.current) return;
      onDone?.(res);
    } catch (err) {
      if (!aliveRef.current) return;
      setError(err);
      setPhase('ready');
    }
  };

  const secretSyncEnabled = !!(status && status.secretSync && status.secretSync.enabled);
  const needsPass = !!(preview && preview.needsPassphrase) || !!(ch && ch.needsPassphrase);
  const showPass = secretSyncEnabled || needsPass;
  const dataItems = ch && Array.isArray(ch.dataDetails)
    ? ch.dataDetails.map((d) => `${d.plugin}: ${d.path} (${d.change})`)
    : [];
  const numericData = ch
    ? [`${t('dataFilesAdded')}: ${ch.dataFilesAdded || 0}`, `${t('dataFilesChanged')}: ${ch.dataFilesChanged || 0}`, `${t('dataFilesRemoved')}: ${ch.dataFilesRemoved || 0}`]
    : [];
  const canUpload = !!ch && !!ch.hasChanges && !loading && !uploading;

  const footer = (
    <>
      <button type="button" className="dsh-sync-btn" onClick={() => runPreview(passphrase)} disabled={loading || uploading}>{t('previewAgain')}</button>
      <button type="button" className="dsh-sync-btn" onClick={onClose} disabled={uploading}>{t('cancel')}</button>
      <button type="button" className="dsh-sync-btn is-primary" onClick={doUpload} disabled={!canUpload}>
        {uploading ? <span className="dsh-sync-spinner" aria-hidden="true" /> : null}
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
      {showPass ? (
        <div className="dsh-sync-passphrase">
          <label htmlFor="dsh-sync-upload-pass" className="dsh-sync-hint" style={{ minWidth: 56 }}>{t('passphrase')}</label>
          <input
            id="dsh-sync-upload-pass"
            className="dsh-sync-input"
            type="password"
            autoComplete="off"
            value={passphrase || ''}
            placeholder={t('passphrasePlaceholder')}
            onChange={(e) => onPassphraseChange?.(e.target.value)}
            disabled={uploading}
          />
        </div>
      ) : null}
      {needsPass ? <p className="dsh-sync-hint">{t('passphraseNeededUpload')}</p> : null}
      {showPass && !needsPass ? <p className="dsh-sync-hint">{t('passphraseHint')}</p> : null}
      {!loading && ch ? (
        !ch.hasChanges ? (
          <div className="dsh-sync-notice">{t('uploadNoChanges')}</div>
        ) : (
          <div className="dsh-sync-upload-list">
            <div className="dsh-sync-upload-group-title" style={{ margin: 0 }}>{t('uploadChanges')}{preview && preview.expectedHead ? ` · HEAD ${String(preview.expectedHead).slice(0, 7)}` : ''}</div>
            <ChangeGroup label={t('pluginsAdded')} items={ch.pluginsAdded} />
            <ChangeGroup label={t('pluginsRemoved')} items={ch.pluginsRemoved} />
            <ChangeGroup label={t('pluginsChanged')} items={ch.pluginsChanged} />
            <ChangeGroup label={t('configsAdded')} items={ch.configsAdded} />
            <ChangeGroup label={t('configsRemoved')} items={ch.configsRemoved} />
            <ChangeGroup label={t('configsChanged')} items={ch.configsChanged} />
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
