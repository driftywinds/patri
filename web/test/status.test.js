import test from 'node:test';
import assert from 'node:assert/strict';
import { headline, tone, chip, updates, routeRows, runLabel } from '../src/lib/status.js';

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

test('elapsed estimates stay forecasts until each event is confirmed', () => {
  const stop = {
    served: true,
    arr: { exp: { t: '00:01' } },
    dep: { exp: { t: '00:05' } },
  };
  assert.deepEqual(updates(stop), [['exp', '00:01–00:05']]);
  stop.arrived = true;
  assert.deepEqual(updates(stop), [['act', '00:01'], ['exp', '00:05']]);
  stop.departed = true;
  assert.deepEqual(updates(stop), [['act', '00:01–00:05']]);
});

test('only the current or next route step is exposed as current', () => {
  const data = {
    status: { state: 'running' },
    train: { run_date: '2026-12-20' },
    stops: [{ departed: true }, { arrived: true, dep: { sch: { t: '12:00' } } }, { arr: {}, dep: {} }],
  };
  const steps = () => routeRows(data, 0).map((row) => row.current);
  assert.deepEqual(steps(), [undefined, 'step', undefined]);
  data.stops[1].departed = true;
  assert.deepEqual(steps(), [undefined, undefined, 'step']);
  data.status.state = 'yet_to_start';
  assert.deepEqual(steps(), [undefined, undefined, undefined]);
});

test('the schedule fallback date never impersonates a confirmed next run', () => {
  const train = { run_date: '2026-12-20' };
  const status = { state: 'not_running' };
  assert.equal(runLabel({ train, status }), 'Next run unavailable');
  status.next_run = '2026-12-22';
  assert.equal(runLabel({ train, status }), 'next run · 22 Dec 2026');
  status.state = 'running';
  assert.equal(runLabel({ train, status }), 'run of 20 Dec 2026');
});
