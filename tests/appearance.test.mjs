import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const source = read('js/appearance.js');
const key = 'tpb.appearance';

function page({ systemDark = false, preference, unavailable = false } = {}) {
  const dataset = {};
  const events = {};
  const listen = (name, callback) => { events[name] = callback; };
  const scheme = { matches: systemDark, addEventListener: listen };
  const select = { addEventListener: listen };
  const window = { matchMedia: () => scheme, addEventListener: listen };
  const document = {
    documentElement: { dataset },
    addEventListener: listen,
    getElementById(id) {
      assert.equal(id, 'appearance');
      return select;
    }
  };
  const store = new Map([[key, preference], ['tpb.v1.doc', 'draft']]);
  const localStorage = {
    getItem: k => store.get(k),
    setItem: (k, v) => store.set(k, v),
    removeItem: k => store.delete(k)
  };
  const env = { window, document, localStorage };
  if (unavailable) Object.defineProperty(env, 'localStorage', { get() { throw Error('blocked'); } });
  runInNewContext(source, env);
  const beforeBody = dataset.appearance;
  const followOS = events.change;
  events.DOMContentLoaded();
  return {
    dataset, beforeBody, select, store,
    toggleSystem() { scheme.matches = !scheme.matches; followOS(); },
    choose(value) { select.value = value; events.change(); },
    sync(value, changedKey = key, storageArea = localStorage) {
      events.storage({ key:changedKey, newValue:value, storageArea });
    }
  };
}

test('editor wires a blocking head script, accessible selector and screen-only theme', () => {
  const html = read('index.html');
  const head = html.split('</head>')[0];
  const script = head.match(/<script\b[^>]*src="js\/appearance\.js"[^>]*>/)?.[0];
  assert.ok(script);
  assert.doesNotMatch(script, /\b(?:async|defer|module)\b/);
  const select = html.match(/<select\b[^>]*id="appearance"[^>]*>[\s\S]*?<\/select>/)?.[0];
  assert.match(select, /aria-label="Appearance"/);
  assert.deepEqual([...select.matchAll(/<option value="(\w+)"/g)].map(m => m[1]), ['system','light','dark']);
  assert.match(head, /href="css\/appearance\.css"/);
  const css = read('css/appearance.css');
  assert.match(css, /@media screen\s*\{/);
  assert.doesNotMatch(css, /#stage\b|#print-root\b|\.section-card\b|\.page\b(?!-)/);
});

test('appearance applies before body paint and follows system changes by default', () => {
  const p = page({ systemDark:true, preference:'unknown' });
  assert.equal(p.beforeBody, 'dark');
  assert.equal(p.select.value, 'system');
  p.toggleSystem();
  assert.equal(p.dataset.appearance, 'light');
  p.choose('dark');
  assert.equal(p.dataset.appearance, 'dark');
  assert.equal(p.store.get(key), 'dark');
  p.toggleSystem();
  p.toggleSystem();
  assert.equal(p.dataset.appearance, 'dark');
  p.choose('system');
  assert.equal(p.dataset.appearance, 'light');
  assert.equal(p.store.has(key), false);
  assert.equal(p.store.get('tpb.v1.doc'), 'draft');
});

test('explicit overrides survive reload and synchronize with other tabs', () => {
  const p = page({ systemDark:true, preference:'light' });
  assert.equal(p.beforeBody, 'light');
  assert.equal(p.select.value, 'light');
  p.sync('dark', 'tpb.v1.doc');
  p.sync('dark', key, {}); // session storage
  assert.equal(p.select.value, 'light');
  p.sync('dark');
  assert.equal(p.select.value, 'dark');
  assert.equal(p.dataset.appearance, 'dark');
  p.sync(null, null); // localStorage.clear()
  assert.equal(p.select.value, 'system');
  p.toggleSystem();
  assert.equal(p.dataset.appearance, 'light');
});

test('appearance remains usable with blocked device storage', () => {
  const p = page({ unavailable:true });
  assert.equal(p.beforeBody, 'light');
  p.choose('dark');
  assert.equal(p.dataset.appearance, 'dark');
  p.choose('system');
  assert.equal(p.dataset.appearance, 'light');
});
