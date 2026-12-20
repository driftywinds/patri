import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/lib/Marquee.svelte', import.meta.url), 'utf8');

test('font readiness after cleanup cannot measure a removed result', async () => {
  const script = source.split('<script>')[1].split('</script>')[0];
  let effect, calls = 0;
  const box = { querySelector: () => { calls++; return null; } };
  const mount = vm.runInNewContext(script + '\n(node) => { box = node; }', {
    $props: () => ({}), $state: (v) => v, $derived: (v) => v,
    $effect: (fn) => (effect = fn),
    document: { fonts: { ready: Promise.resolve() } },
    addEventListener() {}, removeEventListener() {},
  });
  mount(box);
  const cleanup = effect();
  cleanup();
  await Promise.resolve();
  assert.equal(calls, 1);
});

test('a single wrapped name is the default for focused links and reduced motion', () => {
  const [base, motion] = source.split('@media (prefers-reduced-motion: no-preference)');
  assert.match(base, /overflow-wrap: anywhere/);
  assert.match(base, /\.seg \+ \.seg\s*\{\s*display: none/);
  assert.doesNotMatch(base.split('<style>')[1], /nowrap|animation:/);
  assert.match(motion, /:global\(a:not\(:focus\)\) \.over \.run\s*\{[^}]*nowrap[^}]*animation:/);
});
