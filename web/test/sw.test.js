import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
const origin = 'https://patri.test';

function worker(fetch, cache) {
  const events = {};
  const self = {
    location: { origin },
    addEventListener: (name, fn) => (events[name] = fn),
    skipWaiting() {},
  };
  vm.runInNewContext(source, { self, fetch, caches: { open: async () => cache }, URL, Response });
  return events;
}

test('ordinary and forced updates share the latest offline result per train', async () => {
  const saved = new Map();
  const events = worker(async (req) => {
    if (!online) throw new Error('offline');
    return new Response(req.url);
  }, {
    put: async (key, res) => saved.set(key, res),
    match: async (key) => saved.get(key)?.clone(),
  });
  const load = (path) => new Promise((resolve) =>
    events.fetch({ request: new Request(origin + path), respondWith: resolve }));
  const paths = ['/api/train/123', '/api/train/123?refresh=1'];
  let online;
  for (const path of [...paths, paths[0]]) {
    online = true;
    assert.equal(await (await load(path)).text(), origin + path);
    online = false;
    for (const p of paths) assert.equal(await (await load(p)).text(), origin + path);
    assert.equal((await load('/api/train/456')).type, 'error');
  }
});
