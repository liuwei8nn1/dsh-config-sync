import { useT } from '../t-context.js';

/** Collapsed execution details: exact pnpm commands, log path, exit code and captured output. */
export function ActionDetails({ details }) {
  const t = useT();
  if (!details || typeof details !== 'object') return null;
  const commands = Array.isArray(details.commands) ? details.commands.filter((c) => typeof c === 'string' && c) : [];
  const output = typeof details.output === 'string' ? details.output : '';
  const logPath = typeof details.logPath === 'string' && details.logPath ? details.logPath : '';
  if (commands.length === 0 && !output && !logPath) return null;
  return (
    <details className="dsh-sync-action-details">
      <summary>{t('executionDetails')}</summary>
      <div className="dsh-sync-action-details-body">
        {commands.length > 0 ? (
          <>
            <div className="dsh-sync-action-details-label">{t('executedCommands')}</div>
            {commands.map((cmd, index) => (
              <pre key={`${index}-${cmd}`} className="dsh-sync-action-command">{cmd}</pre>
            ))}
          </>
        ) : null}
        {logPath ? (
          <div className="dsh-sync-action-details-row">
            <span>{t('logPath')}:</span> <code>{logPath}</code>
          </div>
        ) : null}
        {typeof details.exitCode === 'number' || details.timedOut ? (
          <div className="dsh-sync-action-details-row">
            <span>{t('exitCode')}:</span> <code>{details.timedOut ? t('timedOut') : details.exitCode}</code>
          </div>
        ) : null}
        {output ? (
          <>
            <div className="dsh-sync-action-details-label">{t('commandOutput')}</div>
            <pre className="dsh-sync-action-log">{output}</pre>
          </>
        ) : null}
      </div>
    </details>
  );
}