import { useMemo } from 'react';
import { parse } from 'yaml';
import { useT } from '../t-context.js';
import { yamlRows } from '../config-yaml.js';

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isSecretMarker(value) {
  return isPlainObject(value) && value.$dshSyncSecret === true && Object.keys(value).length === 1;
}

function escapePointer(key) {
  return String(key).replace(/~/g, '~0').replace(/\//g, '~1');
}

function containsSecretMarker(value) {
  if (isSecretMarker(value)) return true;
  if (Array.isArray(value)) return value.some(containsSecretMarker);
  if (isPlainObject(value)) return Object.values(value).some(containsSecretMarker);
  return false;
}

function secretAtPath(secrets, pointer) {
  if (!secrets || typeof secrets !== 'object') return { found: false };
  if (pointer === '') return { found: true, value: secrets };
  const parts = pointer.split('/').slice(1).map(p => p.replace(/~1/g, '/').replace(/~0/g, '~'));
  let current = secrets;
  for (const part of parts) {
    if (current === null || typeof current !== 'object' || !Object.prototype.hasOwnProperty.call(current, part)) {
      return { found: false };
    }
    current = current[part];
  }
  return { found: true, value: current };
}

// Replace masked secret markers with plaintext for local display/editing.
function hydrateSecrets(value, basePath, secrets, fallback) {
  if (isSecretMarker(value)) {
    const got = secretAtPath(secrets, basePath);
    if (got.found) return got.value;
    return fallback;
  }
  if (Array.isArray(value)) {
    return value.map((item, index) => hydrateSecrets(item, `${basePath}/${index}`, secrets, fallback));
  }
  if (isPlainObject(value)) {
    const out = {};
    for (const key of Object.keys(value)) {
      out[key] = hydrateSecrets(value[key], `${basePath}/${escapePointer(key)}`, secrets, fallback);
    }
    return out;
  }
  return value;
}

function parseNodeText(raw, key, t) {
  if (raw.trim() === '') return { override: { remove: true } };
  let parsed;
  try {
    parsed = parse(raw);
  } catch (err) {
    return { error: `${t('invalidYamlEdit')}${err?.message ? `: ${err.message}` : ''}` };
  }
  let value;
  if (key !== undefined) {
    if (!isPlainObject(parsed) || Object.keys(parsed).length !== 1 || !Object.prototype.hasOwnProperty.call(parsed, key)) {
      return { error: t('invalidYamlEdit') };
    }
    value = parsed[key];
  } else {
    value = parsed;
  }
  if (value === undefined || containsSecretMarker(value)) return { error: t('invalidYamlEdit') };
  return { override: { value } };
}

// Three-column merge editor: Local (read-only) | Result (editable YAML) | Remote (read-only).
// Colors and conflict arrows are kept; secrets are shown in plaintext locally only.
export function ConfigMerge({
  rowId, root, disabled, onChoice, onEdit,
  localSecrets = {}, remoteSecrets = null,
  remoteFallback = '', localFallback = '',
  overrides = {}, drafts = {}, errors = {},
}) {
  const t = useT();
  const localFallbackText = localFallback || t('secretNoPlaintext');
  const remoteFallbackText = remoteFallback || t('secretNoPlaintext');

  const rows = useMemo(() => {
    const valueFor = (node, column) => {
      if (column === 'local') return hydrateSecrets(node.local, node.path, localSecrets, localFallbackText);
      if (column === 'remote') return hydrateSecrets(node.remote, node.path, remoteSecrets, remoteFallbackText);
      if (Object.prototype.hasOwnProperty.call(overrides, node.path)) {
        const override = overrides[node.path];
        if (override && override.remove === true) return undefined;
        if (override && Object.prototype.hasOwnProperty.call(override, 'value')) {
          return hydrateSecrets(override.value, node.path, null, '');
        }
      }
      if (node.result === undefined) return undefined;
      const secrets = node.side === 'remote' ? remoteSecrets : localSecrets;
      const fallback = node.side === 'remote' ? remoteFallbackText : localFallbackText;
      return hydrateSecrets(node.result, node.path, secrets, fallback);
    };
    return yamlRows(root, { valueFor });
  }, [root, localSecrets, remoteSecrets, overrides, localFallbackText, remoteFallbackText]);

  const renderLines = (lines, missingText) => {
    if (!lines || lines.length === 0) {
      return (
        <div className="dsh-sync-code-line is-neutral">
          <span className="code dsh-sync-code-note">{missingText}</span>
        </div>
      );
    }
    return lines.map((line, index) => (
      <div className="dsh-sync-code-line is-neutral" key={`${line.no}-${index}`}>
        <span className="code">{line.text}</span>
      </div>
    ));
  };

  const renderSideCell = (node, cells, side) => {
    const lines = cells[side] || null;
    const chosen = node.side === side;
    const other = !!node.side && !chosen;
    const pending = !!node.conflict && !node.side;
    const blocked = side === 'remote' && !!node.remoteBlocked;
    const label = side === 'local' ? t('takeLocal') : t('takeRemote');
    const cls = ['dsh-sync-code-cell', `is-${side}`];
    if (chosen) cls.push('is-chosen');
    else if (other) cls.push('is-other');
    if (pending) cls.push('is-pending');
    return (
      <td className={cls.join(' ')}>
        <div className="dsh-sync-code-side">
          {node.conflict ? (
            <button
              type="button"
              className={`dsh-sync-pick-btn${chosen ? ' is-active' : ''}`}
              aria-label={label}
              title={label}
              aria-pressed={chosen}
              disabled={disabled || blocked || !node.conflict}
              onClick={() => onChoice(rowId, node.path, side)}
            >{side === 'local' ? '←' : '→'}</button>
          ) : null}
          <div className="dsh-sync-code-lines">
            {renderLines(lines, node[side] === undefined ? t('missing') : t('emptyValue'))}
          </div>
        </div>
      </td>
    );
  };

  return (
    <div className="dsh-sync-code-diff" tabIndex={0} role="region" aria-label={rowId}>
      <div className="dsh-sync-diff-legend">
        <span><b>←</b> {t('takeLocal')}</span>
        <span><b>→</b> {t('takeRemote')}</span>
        <span>{t('mergeResultEditable')}</span>
      </div>
      <table className="dsh-sync-code-table">
        <thead>
          <tr>
            <th>{t('fieldLocal')}</th>
            <th>{t('mergeResult')}</th>
            <th>{t('fieldRemote')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ node, cells }) => {
            const isContainer = node.key !== undefined && node.children && node.children.length > 0;
            const pending = !!node.conflict && !node.side && !Object.prototype.hasOwnProperty.call(overrides, node.path);
            const hasOverride = Object.prototype.hasOwnProperty.call(overrides, node.path);
            const draft = Object.prototype.hasOwnProperty.call(drafts, node.path) ? drafts[node.path] : undefined;
            const error = errors[node.path];
            const defaultText = (cells.result || []).map(line => line.text).join('\n');
            const editorText = draft !== undefined ? draft : defaultText;
            const resultCls = ['dsh-sync-code-cell', 'is-result'];
            if (hasOverride) resultCls.push('is-chosen');
            else if (pending) resultCls.push('is-pending');
            else if (node.side) resultCls.push('is-chosen');
            if (error) resultCls.push('is-error');
            return (
              <tr key={node.path || '/'} className={`dsh-sync-code-row${pending ? ' is-pending' : ''}`}>
                {renderSideCell(node, cells, 'local')}
                <td className={resultCls.join(' ')}>
                  {node.remoteBlocked && node.conflict ? <div className="dsh-sync-code-note">{t('arraySecretUnavailable')}</div> : null}
                  {node.secret && node.conflict ? <div className="dsh-sync-code-note">{t('secretValueChanged')}</div> : null}
                  {isContainer ? (
                    <div className="dsh-sync-code-lines">{renderLines(cells.result || [], t('emptyValue'))}</div>
                  ) : (
                    <>
                      <textarea
                        className="dsh-sync-result-editor"
                        aria-label={`${t('mergeResult')} ${node.path || '/'}`}
                        rows={Math.max(1, editorText.split('\n').length)}
                        value={editorText}
                        spellCheck={false}
                        disabled={disabled}
                        placeholder={pending ? t('mergePendingPlaceholder') : ''}
                        onChange={(e) => {
                          const raw = e.target.value;
                          const result = parseNodeText(raw, node.key, t);
                          onEdit(rowId, node.path, { text: raw, override: result.override || null, error: result.error || null });
                        }}
                      />
                      {error ? <div className="dsh-sync-edit-error" role="alert">{error}</div> : null}
                    </>
                  )}
                </td>
                {renderSideCell(node, cells, 'remote')}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}