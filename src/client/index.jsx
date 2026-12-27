import { useSyncExternalStore } from 'react';
import { SyncPanel } from './components/SyncPanel.jsx';
import { TCtx } from './t-context.js';
import { DICTS, NS, resolveLang, translate } from './i18n.js';
import { STYLES } from './styles.js';

export const PANEL_ID = 'dsh-config-sync';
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
    // Hooks are always called unconditionally in the wrapper component below.
    return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  } catch {
    return 0;
  }
}

function makePanel(ctx, t) {
  return function Panel() {
    useLocaleRevision(ctx);
    return (
      <TCtx.Provider value={t}>
        <SyncPanel embedded />
      </TCtx.Provider>
    );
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

  const Panel = makePanel(ctx, t);

  // Settings page section: the single entry point of this plugin.
  try {
    ctx.slots.inject('settings.section', () => ctx.slots.register({
      name: 'settings.section',
      id: PANEL_ID,
      order: 30,
      label: () => t('title'),
      locale: NS,
    }, Panel));
  } catch (error) {
    report('settings section registration', error);
  }
}