import test from 'node:test';
import assert from 'node:assert/strict';
import { following, toggleFollow, unfollow } from '../src/lib/follow.js';

test('failed reads or writes do not replace the followed list', (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
  let saved = null;
  const storage = { getItem: () => saved, setItem: (_, value) => (saved = value) };
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  const train = { no: '12345', name: 'Express' };
  assert.equal(toggleFollow(train), true);
  const fail = () => { throw new Error('Storage unavailable'); };
  const read = storage.getItem;
  storage.getItem = fail;
  assert.throws(() => toggleFollow({ no: '67890' }), /Storage unavailable/);
  storage.getItem = read;
  storage.setItem = fail;
  assert.throws(() => toggleFollow({ no: '67890' }), /Storage unavailable/);
  assert.throws(() => unfollow(train.no), /Storage unavailable/);
  assert.deepEqual(following(), [train]);
});
