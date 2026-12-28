import { Tooltip } from '@deepseek-ai/dsh-client-ui-primitives/client';

// Small "?" help marker using the host's accessible tooltip.
export function HelpTip({ text, label = '?' }) {
  if (!text) return null;
  return (
    <Tooltip label={text} side="top" portal maxWidth={280}>
      <span className="dsh-sync-help" aria-label={text} role="img">
        {label}
      </span>
    </Tooltip>
  );
}