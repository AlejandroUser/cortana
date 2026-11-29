const assert = require('node:assert/strict');
const test = require('node:test');
const { createPcEyes } = require('../src/pc-eyes.cjs');

const first = { hwnd: '47', pid: 123, identity: 'first-window-tab', foreground: '26', title: 'Informe A - Notepad', active: false };
const second = { hwnd: '48', pid: 123, identity: 'second-window-tab', foreground: '26', title: 'Informe B - Notepad', active: false };

test('returns only an opaque ID, caption and accessible control metadata for the chosen window', async () => {
  const calls = [];
  const pc = createPcEyes({ run: async (action, target) => {
    calls.push({ action, target });
    if (action === 'list') return { ok: true, windows: [first, second] };
    return {
      ok: true, window: second, controls: [
        { type: 'ControlType.Document', enabled: true, focused: false, name: 'private text', value: 'private value' },
      ],
    };
  } });
  const result = await pc.list();
  assert.notEqual(result.windows[0].id, result.windows[1].id);
  assert.equal(result.windows[1].title, second.title);
  assert.deepEqual(Object.keys(result.windows[1]).sort(), ['active', 'app', 'id', 'title']);
  assert.deepEqual(await pc.observe({ id: result.windows[1].id, hwnd: first.hwnd }), {
    ok: true,
    window: result.windows[1],
    controls: [{ type: 'ControlType.Document', enabled: true, focused: false }],
  });
  assert.deepEqual(calls[1], {
    action: 'observe',
    target: { hwnd: second.hwnd, pid: second.pid, identity: second.identity, foreground: second.foreground },
  });
});

test('rejects forged and expired selections before calling the native layer', async () => {
  const calls = [];
  let now = 2;
  const pc = createPcEyes({ now: () => now, run: async action => {
    calls.push(action);
    return { ok: true, windows: [first] };
  } });
  const { windows: [{ id }] } = await pc.list();
  assert.deepEqual(await pc.focus({ id: first.hwnd }), { ok: false, code: 'no_target' });
  now += 120_000;
  assert.deepEqual(await pc.observe({ id }), { ok: false, code: 'no_target' });
  assert.deepEqual(calls, ['list']);
});

test('rejects a changed tab identity even when the HWND and PID match', async () => {
  const changed = { ...first, identity: 'different-selected-tab' };
  const pc = createPcEyes({ run: async action => action === 'list'
    ? { ok: true, windows: [first] }
    : { ok: true, window: changed } });
  const { windows: [{ id }] } = await pc.list();
  assert.deepEqual(await pc.observe({ id }), { ok: false, code: 'target_changed' });
  assert.deepEqual(await pc.focus({ id }), { ok: false, code: 'no_target' });
});

test('serializes focus attempts and invalidates the selection after success', async () => {
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  const pc = createPcEyes({ run: async action => action === 'list'
    ? { ok: true, windows: [first] }
    : pending });
  const { windows: [{ id }] } = await pc.list();
  const focus = pc.focus({ id });
  assert.deepEqual(await pc.focus({ id }), { ok: false, code: 'focus_changed' });
  release({ ok: true, window: { ...first, active: true } });
  assert.deepEqual(await focus, { ok: true, window: { id, title: first.title, app: 'notepad', active: true } });
  assert.deepEqual(await pc.focus({ id }), { ok: false, code: 'no_target' });
});

test('distinguishes a locked desktop, a changed focus and an unexpected dialog', async () => {
  let error = 'pc_locked';
  const pc = createPcEyes({ run: async action => action === 'list'
    ? { ok: true, windows: [first] }
    : { ok: false, code: error, details: 'private native details' } });
  assert.deepEqual(await pc.status(), { available: true, session: 'locked' });
  const { windows: [dialog] } = await pc.list();
  error = 'unexpected_dialog';
  assert.deepEqual(await pc.focus({ id: dialog.id }), { ok: false, code: 'unexpected_dialog' });
  const { windows: [changedFocus] } = await pc.list();
  error = 'focus_changed';
  assert.deepEqual(await pc.observe({ id: changedFocus.id }), { ok: false, code: 'focus_changed' });
});

test('returns a closed failure for an unavailable platform or native failure', async () => {
  assert.deepEqual(await createPcEyes({ run: null }).status(), { available: false, session: 'unavailable' });
  const pc = createPcEyes({ run: async () => { throw Error('private native details'); } });
  assert.deepEqual(await pc.list(), { ok: false, code: 'pc_unavailable' });
});
