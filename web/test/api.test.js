import test from 'node:test';
import assert from 'node:assert/strict';
import { search, train } from '../src/lib/api.js';

test('bad success responses reject before a view can replace its data', async (t) => {
  let body;
  t.mock.method(globalThis, 'fetch', async () => new Response(body));
  for (body of ['<html>', 'null', '{}', '{"results":[null]}']) {
    await assert.rejects(search('ab'), /Incomplete/);
    await assert.rejects(train('123', true), /Incomplete/);
  }
  body = '{"results":[]}';
  assert.deepEqual((await search('ab')).results, []);

  const page = {
    train: { no: '123', run_date: '2026-12-20' },
    status: { state: 'running' },
    fetched_at: 123,
    stops: [{ arr: { sch: { t: '12:00', d: 0 } }, dep: { exp: null } }],
  };
  for (const patch of [{ status: null }, { train: {} }, { stops: [null] },
    { stops: [{ arr: { exp: {} }, dep: {} }] }]) {
    body = JSON.stringify({ ...page, ...patch });
    await assert.rejects(train('123', true), /Incomplete/);
  }
  body = JSON.stringify(page);
  assert.deepEqual(await train('123'), page);
});

test('HTTP errors retain the server message or status', async (t) => {
  let body = '{"error":"Try later"}';
  t.mock.method(globalThis, 'fetch', async () => new Response(body, { status: 503 }));
  await assert.rejects(search('ab'), /Try later/);
  body = 'unavailable';
  await assert.rejects(train('123'), /503/);
});
