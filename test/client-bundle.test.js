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
  const required = [];
  const primitivesStub = {
    Tooltip: ({ children }) => children,
    SegmentedTabs: ({ items = [], value, onChange }) => jsx('div', {
      role: 'tablist',
      children: items.map((item) => jsx('button', {
        type: 'button', role: 'tab', 'aria-selected': item.value === value,
        onClick: () => onChange?.(item.value),
      }, item.label)),
    }),
    Modal: ({ open, title, children, footer }) => (open ? jsx('div', { role: 'dialog', 'aria-label': title }, children, footer) : null),
    Checkbox: ({ checked, disabled, onChange, label }) => jsx('label', {}, jsx('input', {
      type: 'checkbox', checked, disabled, onChange: (e) => onChange?.(!!e?.target?.checked),
    }), jsx('span', {}, label)),
    Input: (props) => jsx('span', { className: props.className }, jsx('input', props)),
  };
  const requireStub = (id) => {
    required.push(id);
    if (id === 'react') return reactStub;
    if (id === 'react/jsx-runtime') return { jsx, jsxs: jsx, Fragment: 'Fragment' };
    if (id === 'react-dom') return { createPortal: (node) => node };
    if (id === '@deepseek-ai/dsh-client-ui-primitives/client') return primitivesStub;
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
  return { loaded, exports, required };
}

function makeFakeCtx() {
  const effects = [];
  const dicts = {};
  const slots = [];
  let active = 'zh';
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
    slots: {
      inject(name, fn) { assert.ok(name); return fn(); },
      register(def, component) {
        slots.push({ def, component });
        return () => {};
      },
    },
  };
  return { ctx, effects, dicts, slots, setActive: (v) => { active = v; } };
}

test('client.js loads through __ModuleLoader__ and apply registers dictionaries, styles and slots', () => {
  const { loaded, exports, required } = loadBundle();
  assert.equal(loaded.id, '@liuwei8nn1/dsh-config-sync');
  assert.equal(typeof exports.apply, 'function');
  assert.ok(required.includes('@deepseek-ai/dsh-client-ui-primitives/client'), 'DSH primitives must stay external');
  assert.equal(JSON.stringify(Array.from(exports.inject)), JSON.stringify(['slots', 'locale']));
  assert.equal(exports.PANEL_ID, 'dsh-config-sync');
  assert.equal(exports.PLUGINS_PAGE, undefined);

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

  // slots: a single settings-page section (no sidebar entry, main panel or plugins tab)
  const byName = Object.fromEntries(fake.slots.map((s) => [s.def.name, s]));
  assert.deepEqual(Object.keys(byName), ['settings.section']);
  assert.equal(byName['settings.section'].def.id, 'dsh-config-sync');
  assert.equal(byName['settings.section'].def.locale, 'dshConfigSync');
  assert.equal(typeof byName['settings.section'].def.order, 'number');
  assert.equal(typeof byName['settings.section'].def.label, 'function');
  assert.equal(byName['settings.section'].def.label(), fake.dicts.dshConfigSync.zh.title);
  assert.equal(byName['settings.section'].def.label(), '配置同步');

  // section component renders the sync panel inside the translation context
  const tree = byName['settings.section'].component();
  assert.equal(tree.type, 'Provider');
  assert.equal(typeof tree.props.value, 'function');
  assert.equal(tree.props.value('title'), '配置同步');
  assert.ok(tree.props.children);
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

test('config tab renders aligned YAML, requires conflict choices and submits only chosen paths', async () => {
  const { buildSync } = await import('esbuild');
  const { diffConfigs } = await import('../lib/compare.js');
  const { outputFiles } = buildSync({
    entryPoints: [path.join(root, 'src/client/components/DiffModal.jsx')],
    bundle: true, platform: 'browser', jsx: 'automatic', format: 'cjs', write: false,
    external: ['react', 'react/jsx-runtime', 'react-dom', '@deepseek-ai/dsh-client-ui-primitives/client'],
  });
  let state = {};
  const react = {
    createContext: () => ({}), useContext: () => key => key, useMemo: f => f(),
    useState: () => [state, update => { state = update(state); }],
  };
  const jsx = (type, props) => typeof type === 'function' ? type(props) : { type, props };
  const primitives = {
    Tooltip: ({ children }) => children,
    SegmentedTabs: () => null,
    Modal: ({ children }) => children,
  };
  const module = {};
  vm.runInNewContext(outputFiles[0].text, {
    module, require: (id) => {
      if (id === 'react') return react;
      if (id === '@deepseek-ai/dsh-client-ui-primitives/client') return primitives;
      return { jsx, jsxs: jsx, Fragment: 'Fragment' };
    },
  });
  const row = effective => ({ r: { effective } });
  const cfg = diffConfigs({
    localConfig: row({ mode: 'dark', n: 2 }), remoteConfig: row({ mode: 'light', n: 1 }),
    baseConfig: row({ mode: 'auto', n: 1 }),
  });
  let request;
  const stamp = { local: 'local', remote: 'remote', baseline: 'base' };
  function render(extra = {}) {
    const nodes = [];
    function visit(element) {
      if (Array.isArray(element)) return element.forEach(visit);
      if (!element?.props) return;
      nodes.push(element);
      visit(element.props.children);
    }
    visit(module.exports.ConfigTab({ plugin: 'p', busy: false, cfg, stamp, runAction: payload => { request = payload; }, ...extra }));
    return nodes;
  }
  const button = (nodes, label) => nodes.find(n => n.type === 'button'
    && (n.props.children === label || n.props['aria-label'] === label)).props;
  const texts = nodes => nodes
    .filter(n => n.type === 'span' && n.props.className === 'code')
    .map(n => n.props.children);
  const textarea = (nodes, rowPath) => nodes.find(n => n.type === 'textarea'
    && n.props['aria-label'].endsWith(` ${rowPath}`)).props;
  const before = render();
  assert.equal(before.filter(n => n.type === 'th').length, 3);
  assert.equal(before.filter(n => n.props.className === 'dsh-sync-diff-legend').length, 1);
  assert.equal(texts(before).filter(text => text === 'mode: dark').length, 1);
  assert.equal(texts(before).filter(text => text === 'mode: light').length, 1);
  assert.equal(texts(before).filter(text => text === 'n: 2').length, 1);
  assert.equal(texts(before).filter(text => text === 'n: 1').length, 1);
  assert.match(textarea(before, '/n').value, /n: 2/);
  assert.equal(button(before, 'applyMerge').disabled, true);
  assert.equal(button(before, 'takeRemote')['aria-pressed'], false);
  // Editing the middle cell resolves a conflict with a manual override.
  textarea(before, '/mode').onChange({ target: { value: 'mode: custom' } });
  const edited = render();
  assert.equal(button(edited, 'applyMerge').disabled, false);
  assert.equal(textarea(edited, '/mode').value, 'mode: custom');
  button(edited, 'applyMerge').onClick();
  assert.deepEqual(JSON.parse(JSON.stringify(request)), {
    plugin: 'p', action: 'resolve-config', decision: 'merge', passphrase: '', expectedStamp: stamp,
    fieldChoices: {},
    fieldOverrides: { r: { '/mode': { value: 'custom' } } },
  });
  // Invalid YAML blocks applying and shows an inline error.
  state = {};
  const fresh = render();
  textarea(fresh, '/mode').onChange({ target: { value: 'mode: [bad' } });
  const broken = render();
  assert.equal(button(broken, 'applyMerge').disabled, true);
  assert.ok(broken.some(n => n.type === 'div' && n.props.className === 'dsh-sync-edit-error'));
  state = {};
  const reset = render();
  button(reset, 'takeRemote').onClick();
  const after = render();
  assert.equal(button(after, 'applyMerge').disabled, false);
  assert.equal(button(after, 'takeRemote')['aria-pressed'], true);
  assert.equal(texts(after).filter(text => text === 'mode: light').length, 1);
  assert.match(textarea(after, '/mode').value, /mode: light/);
  assert.equal(texts(after).filter(text => text === 'n: 2').length, 1);
  button(after, 'applyMerge').onClick();
  assert.deepEqual(JSON.parse(JSON.stringify(request)), {
    plugin: 'p', action: 'resolve-config', decision: 'merge', passphrase: '', expectedStamp: stamp,
    fieldChoices: { r: { '/mode': 'remote' } },
  });
  button(after, 'takeLocal').onClick();
  const version = render({ cfg: { ...cfg, versionMismatch: true } });
  assert.equal(texts(version).filter(text => text === 'mode: dark').length, 1);
  assert.match(textarea(version, '/mode').value, /mode: dark/);
  button(version, 'applyMerge').onClick();
  assert.equal(request.action, 'resolve-version');
  assert.equal(request.fieldChoices.r['/mode'], 'local');
  state = {};
  // Secret values are shown in plaintext locally, and missing remote ciphertext is not masked as bullets.
  const secretCfg = {
    entries: [{
      rowId: 'r', moduleName: 'p', localPresent: true, remotePresent: true, baselineKnown: false,
      localEffective: { apiKey: { $dshSyncSecret: true } },
      remoteEffective: { apiKey: { $dshSyncSecret: true } },
      diffs: [{ path: '/apiKey', secret: true }],
      blockedArrays: [], secretPaths: ['/apiKey'],
      secretValues: { local: { apiKey: 'local-plain-key' }, remote: null },
    }],
    secretPaths: {}, baselineKnown: false, conflict: true,
    remoteSecretsEncrypted: true,
    secretsCompare: { state: 'needs-passphrase' },
  };
  const plain = render({ cfg: secretCfg });
  const plainTexts = texts(plain).join('\n');
  assert.match(plainTexts, /local-plain-key/);
  assert.doesNotMatch(plainTexts, /••••••/);
  assert.match(plainTexts, /secretNeedsPassphrase/);
  state = {};
  // Long multiline leaf values must expand the editor instead of showing an inner scrollbar.
  const longArray = Array.from({ length: 16 }, (_, i) => `line-${i}`);
  const remoteArray = Array.from({ length: 16 }, (_, i) => `old-${i}`);
  const longCfg = {
    entries: [{
      rowId: 'r', moduleName: 'p', localPresent: true, remotePresent: true,
      baselineKnown: true, basePresent: true, blockedArrays: [], diffs: [],
      localEffective: longArray, remoteEffective: remoteArray, baseEffective: remoteArray,
      secretValues: { local: {}, remote: null },
    }],
    secretPaths: {}, baselineKnown: true, conflict: false,
    secretsCompare: { state: 'none' },
  };
  const longRender = render({ cfg: longCfg });
  assert.equal(textarea(longRender, '/').rows, 16);
  const equal = { entries: [], conflict: true, baselineKnown: false, presentLocal: true, presentRemote: true,
    localHash: 'same', remoteHash: 'same', secretsCompare: { state: 'equal' } };
  button(render({ cfg: equal }), 'recordBaseline').onClick();
  assert.equal(request.action, 'resolve-config');
  assert.equal(request.decision, 'merge');
  assert.equal(Object.keys(request.fieldChoices).length, 0);
  const locked = render({ cfg: { ...equal, secretsCompare: { state: 'needs-passphrase' } } });
  assert.equal(locked.some(n => n.props.children === 'recordBaseline'), false);
  assert.equal(button(locked, 'useLocalAll').disabled, false);
  const arr = id => row({ providers: [{ id, apiKey: { $dshSyncSecret: true } }] });
  const blocked = render({ cfg: diffConfigs({ localConfig: arr('one'), remoteConfig: arr('two'), baseConfig: arr('one') }) });
  assert.equal(button(blocked, 'takeRemote').disabled, true);
  assert.equal(button(blocked, 'takeLocal').disabled, false);
  assert.equal(button(blocked, 'useRemoteAll').disabled, true);
  assert.equal(button(blocked, 'applyMerge').disabled, true);
});

test('every t(\'key\') literal used by the client exists in both dictionaries', async () => {
  const mod = await import('../src/client/i18n.js');
  const dirs = [path.join(root, 'src', 'client')];
  const files = [];
  while (dirs.length > 0) {
    const dir = dirs.pop();
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) dirs.push(p);
      else if (/\.(js|jsx)$/.test(e.name)) files.push(p);
    }
  }
  const used = new Set();
  const re = /\bt\(\s*'([^']+)'/g;
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8');
    let m;
    while ((m = re.exec(src))) used.add(m[1]);
  }
  assert.ok(used.size > 50, 'expected to find translation key usages');
  const missing = [...used].filter((k) => !(k in mod.DICTS.zh) || !(k in mod.DICTS.en)).sort();
  assert.deepEqual(missing, []);
});