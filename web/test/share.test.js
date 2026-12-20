import test from 'node:test';
import assert from 'node:assert/strict';
import { shareLink } from '../src/lib/share.js';

test('native sharing and cancellation stay quiet, failures offer manual copying', async () => {
  const url = 'https://example.org/#/t/12345';
  const send = (browser) => shareLink(url, 'Express', browser);
  let payload;
  assert.equal(await send({ share: (data) => (payload = data) }), '');
  assert.deepEqual(payload, { title: 'Express', url });
  assert.equal(await send({ share: () => { throw new DOMException('', 'AbortError'); } }), '');
  const denied = () => { throw new Error('Denied'); };
  assert.equal(await send({ share: denied }), 'manual');
  assert.equal(await send({ clipboard: { writeText: denied } }), 'manual');
  assert.equal(await send({}), 'manual');
  assert.equal(await send({ clipboard: { writeText: (text) => (payload = text) } }), 'copied');
  assert.equal(payload, url);
});
