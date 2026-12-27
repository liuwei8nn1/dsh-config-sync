// Small "?" help marker with native tooltip. Purely presentational.
export function HelpTip({ text, label = '?' }) {
  if (!text) return null;
  return (
    <span className="dsh-sync-help" title={text} aria-label={text} role="img">
      {label}
    </span>
  );
}