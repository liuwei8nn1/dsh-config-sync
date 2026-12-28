// Stylesheet injected once by the client plugin. Uses DSH theme tokens (--dsw-alias-*) so
// light/dark themes work without any hard-coded palette.
export const STYLES = `
.dsh-sync-root {
  --dsh-sync-radius: var(--dsw-radius-md, 10px);
  --dsh-sync-radius-sm: var(--dsw-radius-sm, 6px);
  --dsh-sync-border: 1px solid var(--dsw-alias-border-l3, rgba(128, 128, 128, 0.28));
  --dsh-sync-border-strong: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.42));
  --dsh-sync-card: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-base, transparent));
  --dsh-sync-card-2: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1, transparent));
  --dsh-sync-text: var(--dsw-alias-label-primary, inherit);
  --dsh-sync-text-2: var(--dsw-alias-label-secondary, inherit);
  --dsh-sync-text-3: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-caption, inherit));
  --dsh-sync-accent: var(--dsw-alias-brand-primary, var(--dsw-alias-state-business-primary, #4d6bfe));
  --dsh-sync-ok: var(--dsw-alias-state-success-primary, #2da44e);
  --dsh-sync-warn: var(--dsw-alias-state-warn-primary, #d29922);
  --dsh-sync-danger: var(--dsw-alias-state-error-primary, #d1242f);
  --dsh-sync-info: var(--dsw-alias-state-business-primary, #4d6bfe);
  --dsh-sync-mono: var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);
  color: var(--dsh-sync-text);
  font-size: 13px;
  line-height: 1.5;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.dsh-sync-root *, .dsh-sync-root *::before, .dsh-sync-root *::after { box-sizing: border-box; }
.dsh-sync-inner { max-width: 1120px; margin: 0 auto; padding: 24px clamp(14px, 3vw, 36px) 120px; display: flex; flex-direction: column; gap: 16px; }
.dsh-sync-embedded .dsh-sync-inner { padding: 10px 0 28px; }

.dsh-sync-header { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 12px; }
.dsh-sync-title { margin: 0; font-size: 20px; line-height: 28px; font-weight: 600; color: var(--dsh-sync-text); }
.dsh-sync-subtitle { margin: 4px 0 0; color: var(--dsh-sync-text-2); font-size: 12.5px; max-width: 60ch; }
.dsh-sync-header-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.dsh-sync-pills { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.dsh-sync-pill { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; border: var(--dsh-sync-border); background: var(--dsh-sync-card); color: var(--dsh-sync-text-2); font-size: 11.5px; white-space: nowrap; }
.dsh-sync-pill b { color: var(--dsh-sync-text); font-weight: 500; }
.dsh-sync-pill.is-error { color: var(--dsh-sync-danger); border-color: var(--dsh-sync-danger); }

.dsh-sync-btn { appearance: none; display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 6px 12px; min-height: 30px; border-radius: var(--dsh-sync-radius-sm); border: var(--dsh-sync-border); background: var(--dsh-sync-card); color: var(--dsh-sync-text); font: inherit; font-size: 12.5px; cursor: pointer; white-space: nowrap; transition: background 0.12s ease, border-color 0.12s ease; }
.dsh-sync-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, var(--dsh-sync-card-2)); }
.dsh-sync-btn:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--dsh-sync-accent)); outline-offset: 1px; }
.dsh-sync-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.dsh-sync-btn.is-primary { background: var(--dsw-alias-button-primary-fill, var(--dsh-sync-accent)); color: var(--dsw-alias-label-primary-foreground, #fff); border-color: transparent; }
.dsh-sync-btn.is-primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover, var(--dsh-sync-accent)); }
.dsh-sync-btn.is-danger { color: var(--dsh-sync-danger); border-color: var(--dsh-sync-danger); background: transparent; }
.dsh-sync-btn.is-danger:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover-danger, rgba(209, 36, 47, 0.1)); }
.dsh-sync-btn.is-ghost { border-color: transparent; background: transparent; color: var(--dsh-sync-text-2); }
.dsh-sync-btn.is-ghost:hover:not(:disabled) { color: var(--dsh-sync-text); }
.dsh-sync-btn.is-small { min-height: 24px; padding: 2px 8px; font-size: 11.5px; }
.dsh-sync-btn.is-icon { padding: 5px; min-height: 28px; min-width: 28px; }

.dsh-sync-notice { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 14px; border-radius: var(--dsh-sync-radius); border: 1px dashed var(--dsw-alias-border-l2, rgba(128,128,128,0.42)); background: var(--dsh-sync-card); color: var(--dsh-sync-text-2); }
.dsh-sync-notice.is-info { border-style: solid; border-color: color-mix(in srgb, var(--dsh-sync-info) 35%, transparent); }
.dsh-sync-notice.is-warn { border-style: solid; border-color: color-mix(in srgb, var(--dsh-sync-warn) 45%, transparent); color: var(--dsh-sync-text); }
.dsh-sync-notice.is-danger { border-style: solid; border-color: color-mix(in srgb, var(--dsh-sync-danger) 50%, transparent); color: var(--dsh-sync-text); }
.dsh-sync-notice-title { font-weight: 600; margin-bottom: 2px; color: var(--dsh-sync-text); }

.dsh-sync-summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(118px, 1fr)); gap: 8px; }
.dsh-sync-settings-section { display: flex; flex-direction: column; gap: 6px; }
.dsh-sync-section-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; }
.dsh-sync-section-title { display: inline-flex; align-items: center; gap: 5px; font-weight: 600; font-size: 12.5px; color: var(--dsh-sync-text); }
.dsh-sync-help { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; width: 14px; height: 14px; margin-left: 4px; border-radius: 50%; border: 1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.5)); color: var(--dsh-sync-text-2); font-size: 10px; line-height: 1; cursor: help; user-select: none; vertical-align: middle; }
.dsh-sync-help:hover { color: var(--dsh-sync-text); border-color: var(--dsh-sync-info); }
.dsh-sync-stat { border: var(--dsh-sync-border); background: var(--dsh-sync-card); border-radius: var(--dsh-sync-radius); padding: 8px 10px; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.dsh-sync-stat-label { font-size: 11.5px; color: var(--dsh-sync-text-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dsh-sync-stat-value { font-size: 18px; font-weight: 600; line-height: 22px; color: var(--dsh-sync-text); font-variant-numeric: tabular-nums; }
.dsh-sync-stat.is-danger .dsh-sync-stat-value { color: var(--dsh-sync-danger); }
.dsh-sync-stat.is-warn .dsh-sync-stat-value { color: var(--dsh-sync-warn); }
.dsh-sync-stat.is-info .dsh-sync-stat-value { color: var(--dsh-sync-info); }
.dsh-sync-stat.is-zero .dsh-sync-stat-value { color: var(--dsh-sync-text-3); }

.dsh-sync-table-wrap { border: var(--dsh-sync-border); border-radius: var(--dsh-sync-radius); background: var(--dsh-sync-card); overflow-x: auto; overflow-y: hidden; }
.dsh-sync-table { width: 100%; min-width: 500px; border-collapse: collapse; table-layout: fixed; }
.dsh-sync-table th { text-align: left; font-weight: 500; font-size: 11.5px; color: var(--dsh-sync-text-2); padding: 7px 8px; border-bottom: var(--dsh-sync-border); background: var(--dsh-sync-card-2); white-space: nowrap; }
.dsh-sync-table th:nth-child(2), .dsh-sync-table th:nth-child(3) { width: 86px; }
.dsh-sync-table th:nth-child(4) { width: 112px; }
.dsh-sync-table th:nth-child(5) { width: 64px; }
.dsh-sync-table td { padding: 7px 8px; border-bottom: var(--dsh-sync-border); vertical-align: top; }
.dsh-sync-table tr:last-child td { border-bottom: none; }
.dsh-sync-table tr.is-local-path td { opacity: 0.78; }
.dsh-sync-plugin-name { font-family: var(--dsh-sync-mono); font-size: 12px; font-weight: 600; line-height: 1.35; word-break: break-all; color: var(--dsh-sync-text); }
.dsh-sync-meta-line { display: flex; flex-wrap: wrap; align-items: center; gap: 3px 5px; margin-top: 3px; color: var(--dsh-sync-text-2); font-size: 11px; line-height: 1.3; }
.dsh-sync-version { font-family: var(--dsh-sync-mono); font-size: 11px; white-space: nowrap; }
.dsh-sync-arrow { color: var(--dsh-sync-text-3); }
.dsh-sync-sub { color: var(--dsh-sync-text-2); font-size: 11px; }
.dsh-sync-mono { font-family: var(--dsh-sync-mono); }

.dsh-sync-badge { display: inline-flex; align-items: center; gap: 4px; padding: 1px 7px; border-radius: 999px; font-size: 11px; line-height: 17px; border: 1px solid transparent; white-space: nowrap; }
.dsh-sync-badge.is-neutral { background: var(--dsh-sync-card-2); color: var(--dsh-sync-text-2); border-color: var(--dsh-sync-border); }
.dsh-sync-badge.is-ok { background: color-mix(in srgb, var(--dsh-sync-ok) 12%, transparent); color: var(--dsh-sync-ok); border-color: color-mix(in srgb, var(--dsh-sync-ok) 35%, transparent); }
.dsh-sync-badge.is-warn { background: color-mix(in srgb, var(--dsh-sync-warn) 14%, transparent); color: var(--dsh-sync-warn); border-color: color-mix(in srgb, var(--dsh-sync-warn) 40%, transparent); }
.dsh-sync-badge.is-danger { background: color-mix(in srgb, var(--dsh-sync-danger) 12%, transparent); color: var(--dsh-sync-danger); border-color: color-mix(in srgb, var(--dsh-sync-danger) 40%, transparent); }
.dsh-sync-badge.is-info { background: color-mix(in srgb, var(--dsh-sync-info) 12%, transparent); color: var(--dsh-sync-info); border-color: color-mix(in srgb, var(--dsh-sync-info) 38%, transparent); }
.dsh-sync-badge.is-muted { background: transparent; color: var(--dsh-sync-text-3); border-color: var(--dsh-sync-border); }
button.dsh-sync-badge { cursor: pointer; font: inherit; font-size: 11px; line-height: 17px; }
button.dsh-sync-badge:hover:not(:disabled) { filter: brightness(1.08); }
button.dsh-sync-badge:disabled { opacity: 0.55; cursor: not-allowed; }
button.dsh-sync-badge:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--dsh-sync-accent)); outline-offset: 1px; }
.dsh-sync-state-cell { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; min-width: 0; }
.dsh-sync-state-cell .dsh-sync-badge { white-space: normal; text-align: left; line-height: 1.35; padding: 1px 6px; border-radius: 7px; max-width: 100%; }

.dsh-sync-row-actions { display: flex; flex-wrap: wrap; gap: 4px; }
.dsh-sync-row-actions .dsh-sync-btn.is-small { min-height: 22px; padding: 1px 6px; font-size: 11px; }
.dsh-sync-checks { display: flex; flex-direction: column; gap: 4px; }
.dsh-sync-check { display: inline-flex; align-items: center; gap: 4px; font-size: 11.5px; color: var(--dsh-sync-text); white-space: nowrap; cursor: pointer; }
.dsh-sync-check input { margin: 0; accent-color: var(--dsh-sync-accent); }
.dsh-sync-check.is-disabled { color: var(--dsh-sync-text-3); cursor: not-allowed; }

.dsh-sync-bottom { position: sticky; bottom: 0; z-index: 4; margin-top: 4px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 14px; border-radius: var(--dsh-sync-radius); border: var(--dsh-sync-border-strong); background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-base, #fff)); box-shadow: var(--dsw-elevation-prominent, 0 4px 18px rgba(0, 0, 0, 0.14)); }
.dsh-sync-bottom-info { display: flex; flex-direction: column; gap: 2px; min-width: 200px; flex: 1 1 260px; }
.dsh-sync-bottom-hint { color: var(--dsh-sync-danger); font-size: 12px; }
.dsh-sync-bottom-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }

.dsh-sync-spinner { width: 14px; height: 14px; border-radius: 50%; border: 2px solid color-mix(in srgb, currentColor 30%, transparent); border-top-color: currentColor; animation: dsh-sync-spin 0.8s linear infinite; display: inline-block; flex: none; }
@keyframes dsh-sync-spin { to { transform: rotate(360deg); } }
.dsh-sync-loading { display: flex; align-items: center; gap: 8px; color: var(--dsh-sync-text-2); padding: 18px 4px; }

.dsh-sync-result { border: var(--dsh-sync-border); background: var(--dsh-sync-card); border-radius: var(--dsh-sync-radius); padding: 8px 12px; display: flex; flex-wrap: wrap; gap: 6px 12px; align-items: center; font-size: 12px; color: var(--dsh-sync-text-2); }
.dsh-sync-result b { color: var(--dsh-sync-text); font-weight: 600; }
.dsh-sync-result .is-warn { color: var(--dsh-sync-warn); }
 .dsh-sync-action-details { width: 100%; font-size: 12px; color: var(--dsh-sync-text-2); }
 .dsh-sync-action-details > summary { cursor: pointer; user-select: none; color: var(--dsh-sync-text); }
 .dsh-sync-action-details-body { margin-top: 8px; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
 .dsh-sync-action-details-label { font-weight: 600; color: var(--dsh-sync-text); }
 .dsh-sync-action-details-row { display: flex; flex-wrap: wrap; gap: 6px; word-break: break-all; }
 .dsh-sync-action-details code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
 .dsh-sync-action-command, .dsh-sync-action-log { margin: 0; padding: 8px; border: var(--dsh-sync-border); border-radius: 6px; background: var(--dsh-sync-bg, rgba(0, 0, 0, 0.18)); color: var(--dsh-sync-text); white-space: pre-wrap; word-break: break-all; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; max-height: 240px; overflow: auto; }

.dsh-sync-modal-backdrop { position: fixed; inset: 0; z-index: 1000; background: rgba(0, 0, 0, 0.46); display: flex; align-items: center; justify-content: center; padding: 18px; }
.dsh-sync-modal { width: min(560px, 100%); max-height: calc(100vh - 36px); display: flex; flex-direction: column; background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-base, #fff)); color: var(--dsh-sync-text); border-radius: var(--dsw-radius-lg, 14px); border: 1px solid var(--dsw-elevation-stroke-color, var(--dsw-alias-border-l3, rgba(128,128,128,0.3))); box-shadow: var(--dsw-elevation-prominent, 0 18px 50px rgba(0, 0, 0, 0.3)); overflow: hidden; }
.dsh-sync-modal.is-wide { width: min(1040px, 100%); }
.dsh-sync-modal-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; padding: 14px 16px 10px; border-bottom: var(--dsh-sync-border); }
.dsh-sync-modal-title { margin: 0; font-size: 15px; font-weight: 600; word-break: break-word; }
.dsh-sync-modal-sub { margin: 4px 0 0; color: var(--dsh-sync-text-2); font-size: 12px; }
.dsh-sync-modal-body { padding: 12px 16px; overflow-y: auto; min-height: 0; display: flex; flex-direction: column; gap: 10px; }
.dsh-sync-modal-foot { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; padding: 10px 16px 14px; border-top: var(--dsh-sync-border); }

.dsh-sync-tabs { display: inline-flex; gap: 4px; padding: 3px; border-radius: var(--dsh-sync-radius-sm); background: var(--dsh-sync-card-2); border: var(--dsh-sync-border); align-self: flex-start; }
.dsh-sync-tab { appearance: none; border: none; background: transparent; color: var(--dsh-sync-text-2); padding: 4px 12px; border-radius: calc(var(--dsh-sync-radius-sm) - 2px); font: inherit; font-size: 12.5px; cursor: pointer; }
.dsh-sync-tab.is-active { background: var(--dsh-sync-card); color: var(--dsh-sync-text); font-weight: 600; box-shadow: 0 1px 3px rgba(0,0,0,0.12); }

.dsh-sync-field { display: flex; flex-direction: column; gap: 4px; }
.dsh-sync-field label { font-size: 12px; font-weight: 500; color: var(--dsh-sync-text); }
.dsh-sync-input, .dsh-sync-textarea { width: 100%; border: var(--dsh-sync-border-strong); border-radius: var(--dsh-sync-radius-sm); background: var(--dsw-alias-bg-base, var(--dsh-sync-card)); color: var(--dsh-sync-text); padding: 6px 9px; font: inherit; font-size: 12.5px; }
.dsh-sync-input:focus, .dsh-sync-textarea:focus { outline: 2px solid var(--dsw-focus-ring-color, var(--dsh-sync-accent)); outline-offset: -1px; }
.dsh-sync-textarea { font-family: var(--dsh-sync-mono); font-size: 12px; line-height: 1.5; min-height: 180px; resize: vertical; white-space: pre; }
.dsh-sync-hint { color: var(--dsh-sync-text-2); font-size: 11.5px; margin: 0; }
.dsh-sync-cache-row { display: flex; align-items: center; gap: 8px; }
.dsh-sync-cache-row .dsh-sync-input { flex: 1 1 auto; min-width: 0; }
.dsh-sync-cache-row .dsh-sync-btn { flex: none; }
.dsh-sync-cache-path { font-family: var(--dsh-sync-mono); word-break: break-all; user-select: text; }
.dsh-sync-checkline { display: inline-flex; align-items: flex-start; gap: 7px; font-size: 12.5px; cursor: pointer; }
.dsh-sync-checkline input { margin-top: 2px; accent-color: var(--dsh-sync-accent); }

.dsh-sync-passphrase { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; padding: 8px 10px; border-radius: var(--dsh-sync-radius-sm); background: var(--dsh-sync-card); border: var(--dsh-sync-border); }
.dsh-sync-passphrase .dsh-sync-input { flex: 1 1 200px; width: auto; }

.dsh-sync-entry { border: var(--dsh-sync-border); border-radius: var(--dsh-sync-radius); overflow: hidden; }
.dsh-sync-entry-head { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; padding: 7px 10px; background: var(--dsh-sync-card-2); border-bottom: var(--dsh-sync-border); font-size: 12px; }
.dsh-sync-entry-head b { font-family: var(--dsh-sync-mono); font-weight: 600; }
.dsh-sync-diff-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
.dsh-sync-diff-table th { text-align: left; font-size: 11px; font-weight: 500; color: var(--dsh-sync-text-2); padding: 6px 8px; border-bottom: var(--dsh-sync-border); background: var(--dsh-sync-card); }
.dsh-sync-diff-table td { padding: 6px 8px; border-bottom: var(--dsh-sync-border); vertical-align: top; font-size: 12px; }
.dsh-sync-diff-table tr:last-child td { border-bottom: none; }
.dsh-sync-diff-table .col-path { width: 22%; }
.dsh-sync-diff-table .col-val { width: 24%; }
.dsh-sync-diff-table .col-choice { width: 104px; }
.dsh-sync-val { font-family: var(--dsh-sync-mono); font-size: 11.5px; white-space: pre-wrap; word-break: break-word; margin: 0; max-height: 220px; overflow: auto; color: var(--dsh-sync-text); }
.dsh-sync-val.is-local { background: color-mix(in srgb, var(--dsh-sync-info) 6%, transparent); }
.dsh-sync-val.is-remote { background: color-mix(in srgb, var(--dsh-sync-ok) 7%, transparent); }
.dsh-sync-val.is-missing { color: var(--dsh-sync-text-3); font-style: italic; }
.dsh-sync-val.is-secret { color: var(--dsh-sync-warn); font-style: italic; }
.dsh-sync-path { font-family: var(--dsh-sync-mono); font-size: 11.5px; word-break: break-all; }
.dsh-sync-merge-summary { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 6px; }
.dsh-sync-code-diff { overflow: auto; max-height: min(56vh, 640px); background: var(--dsw-alias-bg-base, var(--dsh-sync-card)); border-radius: var(--dsh-sync-radius-sm); font-size: 12px; line-height: 1.6; }
.dsh-sync-diff-legend { position: sticky; top: 0; z-index: 2; display: flex; gap: 14px; padding: 5px 10px; border-bottom: var(--dsh-sync-border); background: var(--dsw-alias-bg-layer-1, var(--dsh-sync-card)); color: var(--dsh-sync-text-2); font-size: 11.5px; user-select: none; }
.dsh-sync-diff-legend b { color: var(--dsh-sync-accent); font-size: 13px; }
.dsh-sync-code-table { width: 100%; min-width: 680px; border-collapse: collapse; table-layout: fixed; }
.dsh-sync-code-table th { position: sticky; top: 27px; z-index: 1; text-align: left; font-size: 11px; font-weight: 600; color: var(--dsh-sync-text-2); padding: 5px 8px; border-bottom: var(--dsh-sync-border); background: var(--dsw-alias-bg-layer-1, var(--dsh-sync-card)); }
.dsh-sync-code-table th:nth-child(2) { color: var(--dsh-sync-ok); }
.dsh-sync-code-table td { vertical-align: top; padding: 4px 6px; border-bottom: var(--dsh-sync-border); border-left: var(--dsh-sync-border); }
.dsh-sync-code-table td:first-child { border-left: none; }
.dsh-sync-code-row:last-child td { border-bottom: none; }
.dsh-sync-code-cell.is-local { background: color-mix(in srgb, var(--dsh-sync-danger) 6%, transparent); }
.dsh-sync-code-cell.is-remote { background: color-mix(in srgb, var(--dsh-sync-ok) 7%, transparent); }
.dsh-sync-code-cell.is-result { background: color-mix(in srgb, var(--dsh-sync-info) 5%, transparent); }
.dsh-sync-code-cell.is-chosen { background: color-mix(in srgb, var(--dsh-sync-ok) 14%, transparent); }
.dsh-sync-code-cell.is-pending { background: color-mix(in srgb, var(--dsh-sync-warn) 13%, transparent); }
.dsh-sync-code-cell.is-other { opacity: 0.55; }
.dsh-sync-code-cell.is-error { background: color-mix(in srgb, var(--dsh-sync-danger) 12%, transparent); }
.dsh-sync-code-side { display: flex; align-items: flex-start; gap: 3px; }
.dsh-sync-code-lines { flex: 1 1 auto; min-width: 0; }
.dsh-sync-code-line { display: flex; align-items: flex-start; font-family: var(--dsh-sync-mono); }
.dsh-sync-code-line .code { flex: 1; min-width: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.dsh-sync-code-row.is-pending { box-shadow: inset 3px 0 0 var(--dsh-sync-warn); }
.dsh-sync-result-editor { display: block; width: 100%; box-sizing: border-box; resize: none; margin: 0; padding: 0 4px; border: 1px dashed transparent; border-radius: 4px; background: transparent; color: var(--dsh-sync-text); font-family: var(--dsh-sync-mono); font-size: 12px; line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; overflow: hidden; field-sizing: content; }
.dsh-sync-result-editor:hover:not(:disabled), .dsh-sync-result-editor:focus { border-color: var(--dsh-sync-accent); background: var(--dsw-alias-bg-base, var(--dsh-sync-card)); outline: none; }
.dsh-sync-result-editor:disabled { color: var(--dsh-sync-text-2); cursor: default; }
.dsh-sync-edit-error { margin-top: 3px; color: var(--dsh-sync-danger); font-size: 11px; font-family: var(--dsh-sync-mono); white-space: pre-wrap; word-break: break-word; }
.dsh-sync-pick-btn { flex: none; appearance: none; border: none; background: transparent; color: var(--dsh-sync-text-3); padding: 0 4px; margin: 0; font: inherit; font-size: 13px; line-height: 1.55; cursor: pointer; border-radius: 4px; }
.dsh-sync-pick-btn:hover:not(:disabled) { color: var(--dsh-sync-text); background: var(--dsw-alias-interactive-bg-hover, transparent); }
.dsh-sync-pick-btn.is-active { color: var(--dsh-sync-ok); font-weight: 700; opacity: 1; }
.dsh-sync-pick-btn:disabled { cursor: default; opacity: 0.45; }
.dsh-sync-pick-btn.is-active:disabled { opacity: 1; }
.dsh-sync-code-note { padding-left: 6px; font-style: italic; color: var(--dsh-sync-text-2); user-select: none; font-family: var(--dsh-sync-font, inherit); margin-bottom: 2px; }
.dsh-sync-inline-choice { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; margin: 3px 0 4px 12px; color: var(--dsh-sync-text-2); user-select: none; }
.dsh-sync-seg { display: inline-flex; border: var(--dsh-sync-border); border-radius: var(--dsh-sync-radius-sm); overflow: hidden; }
.dsh-sync-seg button { appearance: none; border: none; background: transparent; color: var(--dsh-sync-text-2); padding: 2px 8px; font: inherit; font-size: 11.5px; cursor: pointer; }
.dsh-sync-seg button + button { border-left: var(--dsh-sync-border); }
.dsh-sync-seg button.is-active { background: color-mix(in srgb, var(--dsh-sync-accent) 16%, transparent); color: var(--dsh-sync-text); font-weight: 600; }
.dsh-sync-seg button:hover:not(.is-active) { background: var(--dsw-alias-interactive-bg-hover, transparent); }

.dsh-sync-file { border: var(--dsh-sync-border); border-radius: var(--dsh-sync-radius); overflow: hidden; background: var(--dsh-sync-card); }
.dsh-sync-file-head { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; padding: 8px 10px; background: var(--dsh-sync-card-2); }
.dsh-sync-file-path { font-family: var(--dsh-sync-mono); font-size: 12px; font-weight: 600; word-break: break-all; flex: 1 1 160px; }
.dsh-sync-file-body { padding: 8px 10px; display: flex; flex-direction: column; gap: 8px; border-top: var(--dsh-sync-border); }
.dsh-sync-line-diff { margin: 0; font-family: var(--dsh-sync-mono); font-size: 11.5px; line-height: 1.55; overflow-x: auto; max-height: 320px; overflow-y: auto; border: var(--dsh-sync-border); border-radius: var(--dsh-sync-radius-sm); background: var(--dsw-alias-bg-base, var(--dsh-sync-card)); padding: 4px 0; }
.dsh-sync-line { display: flex; white-space: pre; min-width: max-content; padding-right: 10px; }
.dsh-sync-line .ln { flex: none; width: 38px; text-align: right; padding-right: 8px; color: var(--dsh-sync-text-3); user-select: none; }
.dsh-sync-line .sign { flex: none; width: 14px; user-select: none; }
.dsh-sync-line.is-add { background: color-mix(in srgb, var(--dsh-sync-ok) 16%, transparent); color: var(--dsh-sync-text); }
.dsh-sync-line.is-del { background: color-mix(in srgb, var(--dsh-sync-danger) 14%, transparent); color: var(--dsh-sync-text); }
.dsh-sync-diff-toggle { font-size: 11.5px; color: var(--dsh-sync-text-2); }
.dsh-sync-diff-toggle summary { cursor: pointer; user-select: none; }
.dsh-sync-choice-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.dsh-sync-merge-editor { display: flex; flex-direction: column; gap: 6px; }

.dsh-sync-upload-list { display: flex; flex-direction: column; gap: 6px; }
.dsh-sync-upload-group { border: var(--dsh-sync-border); border-radius: var(--dsh-sync-radius-sm); padding: 7px 10px; background: var(--dsh-sync-card); }
.dsh-sync-upload-group-title { font-size: 12px; font-weight: 600; margin-bottom: 2px; }
.dsh-sync-upload-items { margin: 0; padding-left: 18px; color: var(--dsh-sync-text-2); font-size: 12px; }
.dsh-sync-upload-items li { word-break: break-all; }
.dsh-sync-upload-pick { border: var(--dsh-sync-border); border-radius: var(--dsh-sync-radius-sm); padding: 8px 10px; background: var(--dsh-sync-card); display: flex; flex-direction: column; gap: 6px; }
.dsh-sync-upload-pick-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 6px 10px; }
.dsh-sync-upload-pick-tools { display: flex; flex-wrap: wrap; gap: 6px; }
.dsh-sync-upload-pick-list { display: flex; flex-direction: column; max-height: 230px; overflow: auto; border-top: var(--dsh-sync-border); }
.dsh-sync-upload-pick-row { display: flex; align-items: center; gap: 8px 12px; padding: 5px 2px; border-bottom: var(--dsh-sync-border); font-size: 12px; flex-wrap: wrap; }
.dsh-sync-upload-pick-name { flex: 1 1 220px; min-width: 160px; font-family: var(--dsh-sync-mono); font-size: 12px; word-break: break-all; }
.dsh-sync-upload-pick-row .dsh-sync-check { white-space: nowrap; }
.dsh-sync-builds { margin: 0; padding: 8px 10px; border-radius: var(--dsh-sync-radius-sm); background: var(--dsh-sync-card-2); border: var(--dsh-sync-border); font-family: var(--dsh-sync-mono); font-size: 12px; max-height: 180px; overflow: auto; white-space: pre-wrap; word-break: break-all; }

.dsh-sync-toasts { position: fixed; right: 18px; bottom: 18px; z-index: 1200; display: flex; flex-direction: column; gap: 8px; max-width: min(420px, calc(100vw - 36px)); pointer-events: none; }
.dsh-sync-toast { pointer-events: auto; display: flex; align-items: flex-start; gap: 8px; padding: 9px 10px 9px 12px; border-radius: var(--dsh-sync-radius-sm); background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1, #222)); color: var(--dsh-sync-text); border: var(--dsh-sync-border-strong); border-left: 3px solid var(--dsh-sync-info); box-shadow: var(--dsw-elevation-prominent, 0 6px 20px rgba(0,0,0,0.25)); font-size: 12.5px; word-break: break-word; }
.dsh-sync-toast.is-success { border-left-color: var(--dsh-sync-ok); }
.dsh-sync-toast.is-warn { border-left-color: var(--dsh-sync-warn); }
.dsh-sync-toast.is-error { border-left-color: var(--dsh-sync-danger); }
.dsh-sync-toast-text { flex: 1; }
.dsh-sync-toast-close { appearance: none; border: none; background: transparent; color: var(--dsh-sync-text-2); cursor: pointer; padding: 0 2px; font-size: 14px; line-height: 1; }

/* The plugin lives in the Settings section column (~560px wide): the plugin list is a
   compact 5-column table (插件 / 配置 / 数据 / 操作 / 同步); diff tables still stack. */
.dsh-sync-embedded .dsh-sync-inner { gap: 10px; }
.dsh-sync-embedded .dsh-sync-summary { grid-template-columns: repeat(auto-fit, minmax(90px, 1fr)); gap: 6px; }
.dsh-sync-embedded .dsh-sync-stat { padding: 6px 8px; }
.dsh-sync-embedded .dsh-sync-stat-label { font-size: 11px; }
.dsh-sync-embedded .dsh-sync-stat-value { font-size: 16px; line-height: 20px; }
.dsh-sync-embedded .dsh-sync-table { min-width: 480px; }
.dsh-sync-embedded .dsh-sync-table th { padding: 6px 6px; }
.dsh-sync-embedded .dsh-sync-table td { padding: 6px 6px; }
.dsh-sync-embedded .dsh-sync-table th:nth-child(2), .dsh-sync-embedded .dsh-sync-table th:nth-child(3) { width: 84px; }
.dsh-sync-embedded .dsh-sync-table th:nth-child(4) { width: 108px; }
.dsh-sync-embedded .dsh-sync-table th:nth-child(5) { width: 60px; }
.dsh-sync-embedded .dsh-sync-diff-table, .dsh-sync-embedded .dsh-sync-diff-table tbody, .dsh-sync-embedded .dsh-sync-diff-table tr, .dsh-sync-embedded .dsh-sync-diff-table td { display: block; width: 100%; }
.dsh-sync-embedded .dsh-sync-diff-table thead { display: none; }
.dsh-sync-embedded .dsh-sync-diff-table tr { border-bottom: var(--dsh-sync-border); padding: 4px 0; }
.dsh-sync-embedded .dsh-sync-diff-table td { border-bottom: none; padding: 4px 8px; }
.dsh-sync-embedded .dsh-sync-diff-table td::before { content: attr(data-label); display: block; font-size: 11px; color: var(--dsh-sync-text-2); margin-bottom: 2px; }
.dsh-sync-embedded .dsh-sync-diff-table .col-path, .dsh-sync-embedded .dsh-sync-diff-table .col-val, .dsh-sync-embedded .dsh-sync-diff-table .col-choice { width: auto; }

@media (max-width: 820px) {
  .dsh-sync-diff-table, .dsh-sync-diff-table tbody, .dsh-sync-diff-table tr, .dsh-sync-diff-table td { display: block; width: 100%; }
  .dsh-sync-diff-table thead { display: none; }
  .dsh-sync-diff-table tr { border-bottom: var(--dsh-sync-border); padding: 4px 0; }
  .dsh-sync-diff-table td { border-bottom: none; padding: 4px 8px; }
  .dsh-sync-diff-table td::before { content: attr(data-label); display: block; font-size: 11px; color: var(--dsh-sync-text-2); margin-bottom: 2px; }
  .dsh-sync-diff-table .col-path, .dsh-sync-diff-table .col-val, .dsh-sync-diff-table .col-choice { width: auto; }
}
@media (max-width: 520px) {
  .dsh-sync-inner { padding: 14px 10px 120px; }
  .dsh-sync-modal-backdrop { padding: 8px; }
  .dsh-sync-modal { max-height: calc(100vh - 16px); }
}
`;
