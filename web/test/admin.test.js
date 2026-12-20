import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

test('typeface controls lock during save and a new choice clears feedback', async () => {
  const source = readFileSync(new URL('../src/lib/Admin.svelte', import.meta.url), 'utf8');
  assert.match(source, /<input type="radio"[^>]*disabled=\{busy\}[^>]*onchange=\{clearFeedback\}/);
  assert.match(source, /onclick=\{logout\} disabled=\{busy\}/);
  const document = { documentElement: { dataset: {} } };
  let resolve;
  const fetch = () => new Promise((done) => (resolve = done));
  const script = source.split('<script>')[1].split('</script>')[0].replace(/import .*;/, '');
  const admin = vm.runInNewContext(script + '\n({save, clearFeedback, state: () => [busy, note, error]})',
    { document, fetch, $state: (v) => v, onMount() {}, $effect() {} });
  for (const ok of [true, false]) {
    const pending = admin.save();
    assert.equal(admin.state()[0], true);
    resolve(Response.json({ font: 'inter' }, { status: ok ? 200 : 503 }));
    await pending;
    assert.equal(admin.state()[0], false);
    assert.ok(admin.state()[ok ? 1 : 2]);
    admin.clearFeedback();
    assert.deepEqual([...admin.state()], [false, '', '']);
  }
});
