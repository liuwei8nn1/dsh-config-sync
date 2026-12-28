import { useState } from 'react';
import { Checkbox, Input } from '@deepseek-ai/dsh-client-ui-primitives/client';
import { Modal } from './Modal.jsx';
import { useT } from '../t-context.js';
import { api } from '../api.js';
import { errorText } from '../helpers.js';

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function SettingsModal({ status, passphrase, onPassphraseChange, onPassphraseCommit, onClose, onSaved }) {
  const t = useT();
  const s = (status && status.settings) || {};
  const [form, setForm] = useState({
    gitUrl: s.gitUrl || '',
    branch: s.branch || '',
    subdir: s.subdir || '',
    sshKeyPath: s.sshKeyPath || '',
    cacheDir: s.cacheDir || '',
    syncSecrets: !!s.syncSecrets,
  });
  const [saving, setSaving] = useState(false);
  const [openingCache, setOpeningCache] = useState(false);
  const [error, setError] = useState('');
  const [openError, setOpenError] = useState('');
  const cachePath = status && status.cache && typeof status.cache.path === 'string' ? status.cache.path : '';

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const openCacheDir = async () => {
    if (openingCache) return;
    setOpeningCache(true);
    setOpenError('');
    try {
      await api('open-cache-dir');
    } catch (err) {
      setOpenError(errorText(t, err));
    } finally {
      setOpeningCache(false);
    }
  };

  const save = async () => {
    if (saving) return;
    setSaving(true);
    setError('');
    if (typeof onPassphraseCommit === 'function') {
      try {
        await onPassphraseCommit();
      } catch (err) {
        setSaving(false);
        setError(errorText(t, err));
        return;
      }
    }
    try {
      const data = await api('settings', { settings: form });
      setSaving(false);
      onSaved?.(data);
    } catch (err) {
      // Saving rewrites this plugin's own config row and restarts it; the HTTP response may be
      // lost while the plugin reloads. Poll status briefly before reporting a failure.
      if (err && (err.code === 'network' || err.code === 'bad-response')) {
        for (let i = 0; i < 8; i += 1) {
          await delay(600);
          try {
            const st = await api('status');
            if (st && st.settings) {
              setSaving(false);
              onSaved?.(st);
              return;
            }
          } catch { /* keep polling */ }
        }
      }
      setSaving(false);
      setError(errorText(t, err));
    }
  };

  return (
    <Modal
      title={t('settingsTitle')}
      onClose={onClose}
      busy={saving}
      footer={(
        <>
          <button type="button" className="dsh-sync-btn" onClick={onClose} disabled={saving}>{t('cancel')}</button>
          <button type="button" className="dsh-sync-btn is-primary" onClick={save} disabled={saving}>
            {saving ? <span className="dsh-sync-spinner" aria-hidden="true" /> : null}
            {saving ? t('saving') : t('save')}
          </button>
        </>
      )}
    >
      <div className="dsh-sync-field">
        <label htmlFor="dsh-sync-set-giturl">{t('gitUrl')}</label>
        <Input id="dsh-sync-set-giturl" className="dsh-sync-input-wrap" type="text" spellCheck={false} value={form.gitUrl} onChange={(e) => setField('gitUrl', e.target.value)} disabled={saving} />
        <p className="dsh-sync-hint">{t('gitUrlHint')}</p>
      </div>
      <div className="dsh-sync-field">
        <label htmlFor="dsh-sync-set-branch">{t('branchLabel')}</label>
        <Input id="dsh-sync-set-branch" className="dsh-sync-input-wrap" type="text" spellCheck={false} value={form.branch} onChange={(e) => setField('branch', e.target.value)} disabled={saving} />
      </div>
      <div className="dsh-sync-field">
        <label htmlFor="dsh-sync-set-subdir">{t('subdirLabel')}</label>
        <Input id="dsh-sync-set-subdir" className="dsh-sync-input-wrap" type="text" spellCheck={false} value={form.subdir} onChange={(e) => setField('subdir', e.target.value)} disabled={saving} />
      </div>
      <div className="dsh-sync-field">
        <label htmlFor="dsh-sync-set-ssh">{t('sshKeyPath')}</label>
        <Input id="dsh-sync-set-ssh" className="dsh-sync-input-wrap" type="text" spellCheck={false} value={form.sshKeyPath} onChange={(e) => setField('sshKeyPath', e.target.value)} disabled={saving} />
      </div>
      <div className="dsh-sync-field">
        <label htmlFor="dsh-sync-set-cache">{t('cacheDir')}</label>
        <div className="dsh-sync-cache-row">
          <Input id="dsh-sync-set-cache" className="dsh-sync-input-wrap" type="text" spellCheck={false} value={form.cacheDir} onChange={(e) => setField('cacheDir', e.target.value)} disabled={saving} />
          <button type="button" className="dsh-sync-btn" onClick={openCacheDir} disabled={saving || openingCache || !cachePath}>
            {openingCache ? <span className="dsh-sync-spinner" aria-hidden="true" /> : null}
            {t('openCacheDir')}
          </button>
        </div>
        <p className="dsh-sync-hint">{t('cacheDirHint')}</p>
        {cachePath ? (
          <p className="dsh-sync-hint">
            {t('cacheDirCurrent')} <code className="dsh-sync-cache-path">{cachePath}</code>
          </p>
        ) : null}
        {openError ? <div className="dsh-sync-notice is-danger" role="alert">{openError}</div> : null}
      </div>
      <Checkbox className="dsh-sync-check" checked={!!form.syncSecrets} onChange={(checked) => setField('syncSecrets', checked)} label={t('syncSecrets')} disabled={saving} />
      <p className="dsh-sync-hint">{t('syncSecretsHint')}</p>
      <div className="dsh-sync-field">
        <label htmlFor="dsh-sync-set-pass">{t('passphrase')}</label>
        <Input
          id="dsh-sync-set-pass"
          className="dsh-sync-input-wrap"
          type="password"
          autoComplete="off"
          spellCheck={false}
          value={passphrase || ''}
          placeholder={t('passphrasePlaceholder')}
          onChange={(e) => onPassphraseChange?.(e.target.value)}
          disabled={saving}
        />
        <p className="dsh-sync-hint">{t('passphraseInSettingsHint')}</p>
      </div>
      {error ? <div className="dsh-sync-notice is-danger" role="alert">{error}</div> : null}
      <p className="dsh-sync-hint">{t('settingsNote')}</p>
    </Modal>
  );
}
