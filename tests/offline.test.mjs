import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const scope = 'https://example.test/Theatre-Program-Builder/';

function worker() {
  const handlers = {}, stored = new Map(), deleted = [];
  const context = {
    self: {
      registration: { scope },
      addEventListener: (type, fn) => { handlers[type] = fn; },
      clients: { claim() {} },
    },
    caches: {
      open: async key => {
        stored.set(key, stored.get(key) || new Map());
        const cache = stored.get(key);
        return {
          async addAll(requests) {
            for (const request of requests) {
              const url = new URL(request.url);
              assert.ok(url.href.startsWith(scope));
              assert.equal(request.redirect, 'error');
              assert.notEqual(url.href, scope + 'index.html');
              const file = url.pathname.slice(new URL(scope).pathname.length) || 'index.html';
              assert.ok(read(file).length);
              cache.set(url.href, file);
            }
          },
          match: async url => cache.get(String(url)),
        };
      },
      keys: async () => [...stored.keys()],
      delete: async key => deleted.push(key),
    },
    Request, URL, Response,
    fetch: async () => { throw new Error('offline'); },
  };
  vm.runInNewContext(read('sw.js'), context);
  function event(type, request) {
    let result;
    const capture = promise => { result = promise; };
    handlers[type]({ request, waitUntil: capture, respondWith: capture });
    return result;
  }
  return { event, stored, deleted, context };
}

test('no runtime CDNs, every script, stylesheet and font is in the shell', async () => {
  const { event, stored } = worker();
  await event('install');
  const assets = [...stored.values()][0];
  const html = read('index.html');
  assert.doesNotMatch(html.replaceAll('http://www.w3.org/2000/svg', '') + read('js/typography.js'), /https?:\/\//);
  for (const [, path] of html.matchAll(/(?:src|href)="([^"]+\.(?:js|css|svg|png)(?:\?[^"]*)?)"/g)) {
    assert.ok(assets.has(new URL(path.split('?')[0], scope).href), path);
  }
  const fonts = [...read('css/fonts.css').matchAll(/url\('([^']+)'\)/g)];
  assert.ok(fonts.length >= 19);
  for (const [, path] of fonts) {
    assert.ok(assets.has(new URL(path, scope + 'css/').href), path);
  }
  assert.ok([...assets.values()].every(path => !path.endsWith('.json')));
});

test('offline subpath reload and local modules work, project requests stay out of cache', async () => {
  const { event, context } = worker();
  await event('install');
  const get = (path, method='GET') => event('fetch', { url:new URL(path,scope).href, method });
  assert.equal(await get(''), 'index.html');
  assert.equal(await get('index.html?show=shows/sample.json'), 'index.html');
  assert.equal(await get('js/main.js?v=2'), 'js/main.js');
  assert.equal(await get('js/board.js'), 'js/board.js');
  assert.equal(get('shows/private.json'), undefined);
  assert.equal(get('https://other.test/js/board.js'), undefined);
  assert.equal(get('js/board.js', 'POST'), undefined);
  assert.equal(get('images/private.png'), undefined);
  context.fetch = async () => new Response('current');
  assert.equal(await (await get('')).text(), 'current');
  context.fetch = async () => new Response('', {status:403});
  assert.equal((await get('')).status, 403);
});

test('activation only cleans old caches for this deployment path', async () => {
  const { event, stored, deleted } = worker();
  await event('install');
  const [current] = stored.keys();
  const old = current.slice(0, current.lastIndexOf(':') + 1) + 'old';
  stored.set(old, new Map());
  stored.set('other-app', new Map());
  stored.set(old.replace('Theatre-Program-Builder', 'other'), new Map());
  await event('activate');
  assert.deepEqual(deleted, [old]);
});

test('self-hosted bundles expose card export and generate QR SVG without a server', () => {
  const ctx = {};
  vm.runInNewContext(read('vendor/qrcode.js'), ctx);
  vm.runInNewContext(read('vendor/html-to-image.js'), ctx);
  const qr = ctx.qrcode(0, 'M');
  qr.addData('https://example.test/');
  qr.make();
  assert.match(qr.createSvgTag(), /<svg/);
  assert.equal(typeof ctx.htmlToImage.toSvg, 'function');
  assert.equal(typeof ctx.htmlToImage.toBlob, 'function');
});
