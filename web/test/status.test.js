import test from 'node:test';
import assert from 'node:assert/strict';
import { headline, tone, chip } from '../src/lib/status.js';

test('banner and following agree on reported status', () => {
  for (const [status, banner, label, style] of [
    [{ delay: null }, 'Running · delay unavailable', 'running', 'muted'],
    [{ delay: 0 }, 'Running on time', 'on time', 'ok'],
    [{ delay: -3 }, '3 min early', '-3m', 'ok'],
    [{ delay: 65 }, 'Running 1 h 5 min late', '+65m', 'late'],
    [{ state: 'unknown', delay: 0 }, 'Status unavailable', '—', 'muted'],
    [{ message: 'Cancelled', delay: 0 }, 'Cancelled', 'alert', 'muted'],
  ]) {
    const st = { state: 'running', ...status };
    assert.deepEqual([headline(st), chip(st), tone(st)], [banner, label, style]);
  }
});
