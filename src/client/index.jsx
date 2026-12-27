import { useSyncExternalStore } from 'react';
import { SyncPanel } from './components/SyncPanel.jsx';
import { TCtx } from './t-context.js';
import { DICTS, NS, resolveLang, translate } from './i18n.js';
import { STYLES } from './styles.js';

export const PANEL_ID = 'dsh-config-sync';
export const PLUGINS_PAGE = 'plugins';
export const inject = ['slots', 'locale'];

function report(what, error) {
  try {
    const reason = error && error.message ? error.message : String(error);
    // eslint-disable-next-line no-console
    console.warn(`[dsh-config-sync] ${what} failed: ${reason}`);
  } catch { /* ignore */ }
}

function activeLocaleOf(ctx) {
  try {
    const snap = typeof ctx.locale?.getSnapshot === 'function'
      ? ctx.locale.getSnapshot()
      : ctx.locale?.getLocale?.();
    return snap?.active ?? null;
  } catch {
    return null;
  }
}

function makeTranslate(ctx) {
  let bound = null;
  try {
    if (typeof ctx.locale?.bind === 'function') bound = ctx.locale.bind(NS);
  } catch (error) {
    report('locale bind', error);
  }
  return (key, params) => {
    let text;
    if (bound) {
      try { text = bound(key, params); } catch { text = undefined; }
    }
    if (typeof text !== 'string' || text === '' || text === key) {
      text = translate(resolveLang(activeLocaleOf(ctx)), key, params);
    }
    return text;
  };
}

function useLocaleRevision(ctx) {
  const locale = ctx.locale;
  const subscribe = (cb) => {
    try {
      const off = locale?.subscribe?.(cb);
      return typeof off === 'function' ? off : () => {};
    } catch {
      return () => {};
    }
  };
  const getSnapshot = () => {
    try {
      const snap = typeof locale?.getSnapshot === 'function' ? locale.getSnapshot() : locale?.getLocale?.();
      return snap?.revision ?? snap?.active ?? 0;
    } catch {
      return 0;
    }
  };
  try {
    // Hooks are always called unconditionally in the wrapper components below.
    return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  } catch {
    return 0;
  }
}

function SyncIcon({ size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 7h-9" />
      <path d="M14 17H5" />
      <circle cx="17" cy="17" r="3" />
      <circle cx="7" cy="7" r="3" />
    </svg>
  );
}

function makeSidebarAction(ctx, t, openPluginsPanel) {
  return function SidebarAction(props) {
    useLocaleRevision(ctx);
    const wide = !!props?.wide;
    const label = t('entryLabel');
    return (
      <button
        type="button"
        className={`dsh-sync-footer-entry${wide ? '' : ' is-rail'}`}
        title={label}
        aria-label={label}
        onClick={() => {
          // On this DSH version, plugin-registered 'main' panel keys are not
          // selectable by layout.selectPanel; the reliable entry is the
          // plugins-page tab. Selecting the plugin page tab surfaces it.
          try { openPluginsPanel(); } catch (error) { report('open panel', error); }
        }}
      >
        <span className="dsh-sync-footer-icon"><SyncIcon size={wide ? 18 : 20} /></span>
        {wide ? <span className="dsh-sync-footer-entry-label">{label}</span> : null}
      </button>
    );
  };
}

function makePanel(ctx, t, embedded) {
  return function Panel(props) {
    useLocaleRevision(ctx);
    const inner = (
      <TCtx.Provider value={t}>
        <SyncPanel embedded={embedded} {...props} />
      </TCtx.Provider>
    );
    return inner;
  };
}

export function apply(ctx) {
  const t = makeTranslate(ctx);

  // Dictionaries: flat zh/en keys under our own namespace.
  try {
    ctx.effect(() => {
      const dispose = ctx.locale.register(NS, DICTS);
      return () => {
        try { if (typeof dispose === 'function') dispose(); } catch { /* ignore */ }
      };
    }, 'dsh-config-sync: dictionaries');
  } catch (error) {
    report('dictionary registration', error);
  }

  // Stylesheet injected once and removed on unload.
  try {
    ctx.effect(() => {
      if (typeof document === 'undefined') return () => {};
      const style = document.createElement('style');
      style.setAttribute('data-dsh-config-sync', '');
      style.textContent = STYLES;
      document.head.appendChild(style);
      return () => {
        try { style.remove(); } catch { /* ignore */ }
      };
    }, 'dsh-config-sync: styles');
  } catch (error) {
    report('style injection', error);
  }

  let openPluginsPanel = () => {};
  try {
    const scope = ctx.inject(['layout'], (scoped) => {
      const layout = scoped.layout;
      openPluginsPanel = () => {
        // Open the plugins page first; the plugins.tab slot we register
        // below shows the sync panel there. Fall back to selectPanel if
        // the layout API differs in this host version.
        if (typeof layout.selectPanel === 'function') {
          layout.selectPanel(PLUGINS_PAGE);
        }
      };
    });
    ctx.effect(() => scope, 'dsh-config-sync: layout');
  } catch (error) {
    report('layout scope', error);
  }

  const Panel = makePanel(ctx, t, false);
  const EmbeddedPanel = makePanel(ctx, t, true);
  const SidebarAction = makeSidebarAction(ctx, t, openPluginsPanel);

  // Sidebar footer entry (expanded + collapsed rail).
  try {
    ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
      name: 'sidebar.footer.action',
      id: PANEL_ID,
      order: 1,
    }, SidebarAction));
  } catch (error) {
    report('sidebar footer registration', error);
  }

  // Main panel matching the sidebar entry id.
  try {
    ctx.slots.inject('main', () => ctx.slots.register({
      name: 'main',
      key: PANEL_ID,
    }, Panel));
  } catch (error) {
    report('panel registration', error);
  }

  // Plugins page tab (only shown when the built-in plugin manager is present).
  try {
    ctx.slots.inject('plugins.tab', () => ctx.slots.register({
      name: 'plugins.tab',
      id: PANEL_ID,
      order: -10,
      label: () => t('tabLabel'),
      locale: NS,
    }, EmbeddedPanel));
  } catch (error) {
    report('plugins tab registration', error);
  }
}