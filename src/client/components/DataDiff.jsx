import { useEffect, useMemo, useState } from 'react';
import { utf8ToBase64 } from '../helpers.js';
import { useT } from '../t-context.js';

const STATUS_LABEL = {
  equal: 'dataFileEqual',
  'remote-only': 'dataFileRemoteOnly',
  'local-only': 'dataFileLocalOnly',
  'remote-changed': 'dataFileRemoteChanged',
  'local-changed': 'dataFileLocalChanged',
  conflict: 'dataFileConflict',
  'remote-encrypted-locked': 'dataFileLocked',
  'local-secret-omitted': 'dataFileSecretOmitted',
};

const STATUS_TONE = {
  equal: 'ok',
  'remote-only': 'info',
  'remote-changed': 'info',
  'local-only': 'warn',
  'local-changed': 'warn',
  'local-secret-omitted': 'warn',
  conflict: 'danger',
  'remote-encrypted-locked': 'warn',
};

function defaultChoice(file) {
  if (file.status === 'conflict' || file.status === 'remote-encrypted-locked') return '';
  if (file.status === 'remote-only' || file.status === 'remote-changed') return 'remote';
  return 'local';
}

function fmtSize(n) {
  const num = Number(n) || 0;
  if (num >= 1024 * 1024) return `${(num / (1024 * 1024)).toFixed(1)} MiB`;
  if (num >= 1024) return `${(num / 1024).toFixed(1)} KiB`;
  return `${num} B`;
}

/**
 * Data tab of the diff modal: per-file 3-way status, line diff, whole-side or merged-edit choices.
 * Secret content never reaches the client; encrypted files are masked.
 */
export function DataDiff({ data, passphrase, syncSecrets, busy, onSubmit }) {
  const t = useT();
  const files = useMemo(() => (Array.isArray(data?.files) ? data.files : []), [data]);
  const signature = useMemo(
    () => JSON.stringify(files.map((f) => [f.path, f.status, !!f.locked, !!f.canMerge, f.remoteMeta?.sha256 ?? null])),
    [files],
  );
  const buildInitial = () => {
    const map = {};
    for (const f of files) map[f.path] = defaultChoice(f);
    return map;
  };
  const [choices, setChoices] = useState(buildInitial);
  const [texts, setTexts] = useState({});

  useEffect(() => {
    setChoices(buildInitial());
    setTexts({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  const choose = (file, choice) => {
    setChoices((prev) => ({ ...prev, [file.path]: choice }));
    if (choice === 'merged') {
      setTexts((prev) => (Object.prototype.hasOwnProperty.call(prev, file.path)
        ? prev
        : { ...prev, [file.path]: file.textRemote ?? file.textLocal ?? '' }));
    }
  };
  const loadText = (path, text) => setTexts((prev) => ({ ...prev, [path]: text ?? '' }));

  const anyLocked = files.some((f) => f.locked);
  const lockUnresolved = files.filter((f) => f.locked && choices[f.path] === 'remote' && syncSecrets && !passphrase);
  const lockedBlocked = files.filter((f) => f.locked && choices[f.path] === 'remote' && !syncSecrets);
  const missingChoice = files.filter((f) => !choices[f.path]);
  const unresolved = missingChoice.length + lockUnresolved.length + lockedBlocked.length;
  const fpMatch = data?.secretsFingerprintMatchesBase === true
    ? t('cipherSameAsBase')
    : (data?.secretsFingerprintMatchesBase === false ? t('cipherDiffersFromBase') : t('cipherNoBase'));

  const setAll = (choice) => {
    const next = {};
    for (const f of files) {
      if (choice === 'remote' && f.locked && !syncSecrets) next[f.path] = '';
      else next[f.path] = choice;
    }
    setChoices(next);
  };

  const apply = () => {
    if (busy || files.length === 0 || unresolved > 0) return;
    const payload = {};
    for (const f of files) {
      const choice = choices[f.path];
      if (!choice) continue;
      if (choice === 'merged') {
        payload[f.path] = { choice: 'merged', contentBase64: utf8ToBase64(texts[f.path] ?? '') };
      } else {
        payload[f.path] = { choice };
      }
    }
    const conflictish = data?.state === 'conflict'
      || files.some((f) => f.status === 'conflict' || f.status === 'remote-encrypted-locked');
    onSubmit(conflictish ? 'resolve-data' : 'apply-data', payload);
  };

  if (files.length === 0) {
    return <div className="dsh-sync-notice">{t('dataEmpty')}</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {data?.passphraseError === 'bad-passphrase' ? (
        <div className="dsh-sync-notice is-warn">
          <div>{t('badPassphraseDataNote')}</div>
        </div>
      ) : anyLocked ? (
        <div className="dsh-sync-notice is-warn">
          <div>
            <div>{t('lockedNote')}</div>
            {!syncSecrets ? <div style={{ marginTop: 4 }}>{t('secretSyncDisabledNote')}</div> : null}
          </div>
        </div>
      ) : null}
      {data?.remoteSecretsEncrypted && data?.remoteSecretsFingerprint ? (
        <div className="dsh-sync-notice">
          <div>
            {t('cipherFingerprintNote', { fp: data.remoteSecretsFingerprint })} · {fpMatch}
            {data?.baseSecretsFingerprint ? (
              <span className="dsh-sync-sub"> ({t('baseValue')}: {data.baseSecretsFingerprint})</span>
            ) : null}
          </div>
        </div>
      ) : null}
      {data?.secretsOmitted > 0 ? (
        <div className="dsh-sync-notice">{t('dataSecretsOmitted', { count: data.secretsOmitted })}</div>
      ) : null}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {files.map((f) => {
          const choice = choices[f.path] || '';
          const lm = f.localMeta;
          const rm = f.remoteMeta;
          const canMerge = !!f.canMerge && f.status !== 'equal' && !f.secret && !f.binary;
          return (
            <div key={f.path} className="dsh-sync-file">
              <div className="dsh-sync-file-head">
                <span className="dsh-sync-file-path">{f.path}</span>
                <span className={`dsh-sync-badge is-${STATUS_TONE[f.status] || 'muted'}`}>{t(STATUS_LABEL[f.status] || f.status)}</span>
                <span className="dsh-sync-sub">
                  {lm ? `${t('localVersion')} ${fmtSize(lm.size)}${lm.secret ? ` · ${t('secretHidden')}` : ''}` : t('missing')}
                  {' · '}
                  {rm ? `${t('remoteVersion')} ${fmtSize(rm.size)}${rm.encrypted ? ` · ${t('encryptedLabel')}` : ''}${rm.locked ? ' 🔒' : ''}` : t('missing')}
                </span>
              </div>
              <div className="dsh-sync-file-body">
                {f.secret ? <p className="dsh-sync-hint">{t('secretFileNote')}</p> : null}
                {!f.secret && f.binary && f.status !== 'equal' ? <p className="dsh-sync-hint">{t('binaryNoMerge')}</p> : null}
                {f.large ? <p className="dsh-sync-hint">{t('fileTooLargeNote')}</p> : null}

                <div className="dsh-sync-choice-row">
                  <div className="dsh-sync-seg" role="group" aria-label={`${f.path} choice`}>
                    <button
                      type="button"
                      className={choice === 'local' ? 'is-active' : ''}
                      aria-pressed={choice === 'local'}
                      onClick={() => choose(f, 'local')}
                      disabled={busy}
                    >{t('chooseLocal')}</button>
                    <button
                      type="button"
                      className={choice === 'remote' ? 'is-active' : ''}
                      aria-pressed={choice === 'remote'}
                      onClick={() => choose(f, 'remote')}
                      disabled={busy || (f.locked && !syncSecrets)}
                      title={f.locked && !syncSecrets ? t('secretSyncDisabledNote') : undefined}
                    >{t('chooseRemote')}</button>
                  </div>
                  {canMerge ? (
                    <button
                      type="button"
                      className={`dsh-sync-btn is-small${choice === 'merged' ? ' is-primary' : ''}`}
                      onClick={() => choose(f, 'merged')}
                      disabled={busy}
                      aria-pressed={choice === 'merged'}
                    >{t('mergeEdit')}</button>
                  ) : null}
                  {!choice ? <span className="dsh-sync-hint" style={{ color: 'var(--dsh-sync-warn)' }}>{t('fileConflictUnresolved')}</span> : null}
                </div>

                {choice === 'merged' && canMerge ? (
                  <div className="dsh-sync-merge-editor">
                    <div className="dsh-sync-choice-row">
                      <button type="button" className="dsh-sync-btn is-small" onClick={() => loadText(f.path, f.textLocal ?? '')} disabled={busy}>{t('loadLocal')}</button>
                      <button type="button" className="dsh-sync-btn is-small" onClick={() => loadText(f.path, f.textRemote ?? '')} disabled={busy}>{t('loadRemote')}</button>
                      <span className="dsh-sync-hint">{t('mergedContent')}</span>
                    </div>
                    <textarea
                      className="dsh-sync-textarea"
                      aria-label={`${t('mergedContent')}: ${f.path}`}
                      value={texts[f.path] ?? ''}
                      onChange={(e) => loadText(f.path, e.target.value)}
                      spellCheck={false}
                      rows={10}
                      disabled={busy}
                    />
                  </div>
                ) : null}

                {!f.secret && Array.isArray(f.lineDiff) && f.lineDiff.length > 0 && f.status !== 'equal' ? (
                  <details className="dsh-sync-diff-toggle" open={f.status === 'conflict' || f.status === 'remote-changed' || f.status === 'remote-only'}>
                    <summary>{t('lineDiffTitle')}</summary>
                    <div className="dsh-sync-line-diff" style={{ marginTop: 6 }} role="group" aria-label={`${t('lineDiffTitle')}: ${f.path}`}>
                      {f.lineDiff.map((ln, i) => (
                        <div key={i} className={`dsh-sync-line${ln.t === '+' ? ' is-add' : ln.t === '-' ? ' is-del' : ''}`}>
                          <span className="ln">{ln.a ?? ''}</span>
                          <span className="ln">{ln.b ?? ''}</span>
                          <span className="sign">{ln.t === ' ' ? ' ' : ln.t}</span>
                          <span>{ln.text}</span>
                        </div>
                      ))}
                    </div>
                  </details>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      <div className="dsh-sync-bottom-actions" style={{ justifyContent: 'flex-end', paddingTop: 4 }}>
        <button type="button" className="dsh-sync-btn" onClick={() => setAll('local')} disabled={busy}>{t('useLocalAllData')}</button>
        <button type="button" className="dsh-sync-btn" onClick={() => setAll('remote')} disabled={busy}>{t('useRemoteAllData')}</button>
        <button type="button" className="dsh-sync-btn is-primary" onClick={apply} disabled={busy || unresolved > 0}>{t('applySelectedFiles')}</button>
      </div>
      {unresolved > 0 ? (
        <p className="dsh-sync-hint" style={{ color: 'var(--dsh-sync-warn)', textAlign: 'right' }}>
          {missingChoice.length > 0 ? t('fileConflictUnresolved') : t('passphraseRequired')}
        </p>
      ) : null}
    </div>
  );
}
