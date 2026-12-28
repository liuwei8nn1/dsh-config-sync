import { useMemo } from 'react';
import { useT } from '../t-context.js';
import { yamlRows } from '../config-yaml.js';

const columns = ['local', 'result', 'remote'];

export function ConfigMerge({ rowId, root, disabled, onChoice }) {
  const t = useT();
  const rows = useMemo(() => yamlRows(root), [root]);
  return (
    <div className="dsh-sync-code-diff" tabIndex={0} role="region" aria-label={rowId}>
      <table className="dsh-sync-code-table">
        <thead>
          <tr>
            <th scope="col">{t('fieldLocal')}</th>
            <th scope="col">{t('mergeResult')}</th>
            <th scope="col">{t('fieldRemote')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ node, cells }) => {
            const pending = node.conflict && !node.side;
            return (
              <tr key={node.path} className={pending ? 'is-pending' : ''}>
                {columns.map(column => {
                  const center = column === 'result';
                  const chosen = node.side && (center || column === node.side);
                  const lines = cells[column];
                  return (
                    <td key={column} className={chosen ? 'is-chosen' : node.side ? 'is-other' : ''}>
                      {lines?.map(line => (
                        <div className="dsh-sync-code-line" key={line.no}>
                          <span className="ln" aria-hidden="true">{line.no}</span>
                          <span className="code">{line.text}</span>
                        </div>
                      ))}
                      {!lines && node[column] === undefined ? (
                        <span className="dsh-sync-code-note">{center && pending ? t('mergePending') : t('missing')}</span>
                      ) : null}
                      {center && node.conflict ? (
                        <div className="dsh-sync-inline-choice">
                          {node.remoteBlocked ? <span>{t('arraySecretUnavailable')}</span> : null}
                          {node.secret ? <span>{t('secretValueChanged')}</span> : null}
                          <div className="dsh-sync-seg" role="group" aria-label={rowId + node.path}>
                            {['local', 'remote'].map(side => (
                              <button key={side} type="button" disabled={disabled || (side === 'remote' && !!node.remoteBlocked)}
                                className={node.side === side ? 'is-active' : ''}
                                aria-pressed={node.side === side}
                                onClick={() => onChoice(rowId, node.path, side)}>
                                {side === 'local' ? t('takeLocal') : t('takeRemote')}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
