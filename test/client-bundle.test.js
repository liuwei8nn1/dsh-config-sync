import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function loadBundle() {
  const code = fs.readFileSync(path.join(root, 'client.js'), 'utf8');
  let loaded = null;
  const reactStub = {
    createContext: () => ({ Provider: 'Provider' }),
    useSyncExternalStore: () => 0,
    useEffect: () => {},
    useState: (v) => [typeof v === 'function' ? v() : v, () => {}],
    useMemo: (f) => f(),
    useCallback: (f) => f,
    useRef: (v) => ({ current: v }),
  };
  const jsx = (type, props, key) => ({ type, props: props || {}, key });
  const requireStub = (id) => {
    if (id === 'react') return reactStub;
    if (id === 'react/jsx-runtime') return { jsx, jsxs: jsx, Fragment: 'Fragment' };
    throw new Error(`unexpected require: ${id}`);
  };
  const sandbox = {
    window: {
      __ModuleLoader__: {
        load(def) { loaded = def; },
      },
    },
    console,
    setTimeout,
    clearTimeout,
    document: {
      createElement: (...args) => globalThis.document.createElement(...args),
      head: { appendChild: (el) => globalThis.document.head.appendChild(el) },
    },
  };
  vm.runInNewContext(code, sandbox, { filename: 'client.js' });
  assert.ok(loaded, '__ModuleLoader__.load was not called');
  const exports = loaded.factory(requireStub);
  return { loaded, exports };
}

function makeFakeCtx() {
  const effects = [];
  const dicts = {};
  const slots = [];
  let active = 'zh';
  const layoutCalls = [];
  const ctx = {
    locale: {
      register(ns, value) { dicts[ns] = value; return () => { delete dicts[ns]; }; },
      bind(ns) {
        return (key, params) => {
          const dict = dicts[ns] && dicts[ns][active];
          let text = dict && dict[key] !== undefined ? dict[key] : key;
          if (params && typeof text === 'string') {
            for (const [k, v] of Object.entries(params)) text = text.split(`{${k}}`).join(String(v));
          }
          return text;
        };
      },
      getSnapshot() { return { active, revision: active === 'zh' ? 1 : 2 }; },
      subscribe() { return () => {}; },
    },
    effect(fn, label) {
      const dispose = fn();
      effects.push({ label, dispose });
      return dispose;
    },
    inject(deps, fn) {
      assert.equal(JSON.stringify(Array.from(deps)), JSON.stringify(['layout']));
      return fn({ layout: { selectPanel: (id) => layoutCalls.push(id) } });
    },
    slots: {
      inject(name, fn) { assert.ok(name); return fn(); },
      register(def, component) {
        slots.push({ def, component });
        return () => {};
      },
    },
  };
  return { ctx, effects, dicts, slots, layoutCalls, setActive: (v) => { active = v; } };
}

test('client.js loads through __ModuleLoader__ and apply registers dictionaries, styles and slots', () => {
  const { loaded, exports } = loadBundle();
  assert.equal(loaded.id, '@liuwei8nn1/dsh-config-sync');
  assert.equal(typeof exports.apply, 'function');
  assert.equal(JSON.stringify(Array.from(exports.inject)), JSON.stringify(['slots', 'locale']));
  assert.equal(exports.PANEL_ID, 'dsh-config-sync');
  assert.equal(exports.PLUGINS_PAGE, 'plugins');

  const fake = makeFakeCtx();
  const appended = [];
  const removed = [];
  globalThis.document = {
    createElement(tag) {
      const el = {
        tag,
        attrs: {},
        textContent: '',
        setAttribute(k, v) { this.attrs[k] = v; },
        remove() { removed.push(this); },
      };
      return el;
    },
    head: { appendChild(el) { appended.push(el); } },
  };
  try {
    exports.apply(fake.ctx);
  } finally {
    delete globalThis.document;
  }

  // locale dictionary registered
  assert.ok(fake.dicts.dshConfigSync);
  assert.equal(fake.dicts.dshConfigSync.zh.title, '配置同步');
  assert.equal(typeof fake.dicts.dshConfigSync.en.title, 'string');
  assert.ok(fake.dicts.dshConfigSync.en.title.length > 0);

  // styles injected and cleaned up
  assert.equal(appended.length, 1);
  assert.equal(appended[0].tag, 'style');
  assert.equal(appended[0].attrs['data-dsh-config-sync'], '');
  assert.ok(appended[0].textContent.includes('.dsh-sync-root'));
  const styleEffect = fake.effects.find((e) => e.label === 'dsh-config-sync: styles');
  assert.equal(typeof styleEffect.dispose, 'function');
  styleEffect.dispose();
  assert.equal(removed.length, 1);

  // slots
  const byName = Object.fromEntries(fake.slots.map((s) => [s.def.name, s]));
  assert.ok(byName['sidebar.footer.action']);
  assert.equal(byName['sidebar.footer.action'].def.id, 'dsh-config-sync');
  assert.ok(byName.main);
  assert.equal(byName.main.def.key, 'dsh-config-sync');
  assert.ok(byName['plugins.tab']);
  assert.equal(byName['plugins.tab'].def.id, 'dsh-config-sync');
  assert.equal(byName['plugins.tab'].def.locale, 'dshConfigSync');
  assert.equal(typeof byName['plugins.tab'].def.label, 'function');
  assert.equal(byName['plugins.tab'].def.label(), fake.dicts.dshConfigSync.zh.tabLabel);

  // sidebar action renders an entry and opens the panel through layout
  const Sidebar = byName['sidebar.footer.action'].component;
  const tree = Sidebar({ wide: true });
  assert.equal(tree.type, 'button');
  assert.equal(tree.props.title, '配置同步');
  assert.equal(tree.props.children.length, 2);
  tree.props.onClick();
  // The footer entry opens the plugins page (the host main registry has no
  // plugin key yet); our plugins.tab then surfaces the sync panel there.
  assert.deepEqual(fake.layoutCalls, [exports.PLUGINS_PAGE]);
  // collapsed rail variant renders without label text
  const rail = Sidebar({ wide: false });
  assert.equal(rail.props.children.filter(Boolean).length, 1);
});

test('client.js dictionaries have identical zh/en key sets and every key is non-empty', async () => {
  const mod = await import('../src/client/i18n.js');
  const zh = Object.keys(mod.DICTS.zh).sort();
  const en = Object.keys(mod.DICTS.en).sort();
  assert.deepEqual(zh, en);
  for (const key of zh) {
    assert.equal(typeof mod.DICTS.zh[key], 'string');
    assert.equal(typeof mod.DICTS.en[key], 'string');
    assert.ok(mod.DICTS.zh[key].length > 0, `empty zh value for ${key}`);
    assert.ok(mod.DICTS.en[key].length > 0, `empty en value for ${key}`);
  }
});