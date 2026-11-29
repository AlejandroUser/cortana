const { execFile } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const path = require('node:path');

const maxWindows = 16;
const selectionLifetime = 120_000;
const allowedErrors = new Set([
  'pc_unavailable', 'pc_locked', 'target_changed', 'focus_changed',
  'unexpected_dialog', 'focus_denied',
]);

function runWindows(action, target) {
  return new Promise((resolve, reject) => {
    const powershell = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32',
      'WindowsPowerShell', 'v1.0', 'powershell.exe');
    const script = path.join(__dirname, '..', 'scripts', 'pc-eyes.ps1');
    const child = execFile(powershell, ['-NoProfile', '-NonInteractive', '-File', script, action],
      { windowsHide: true, timeout: 12000, maxBuffer: 65536 }, (error, stdout) => {
        if (error) return reject(error);
        try { resolve(JSON.parse(stdout)); } catch (parseError) { reject(parseError); }
      });
    child.stdin.on('error', () => {});
    child.stdin.end(target ? JSON.stringify(target) : '');
  });
}

function createPcEyes({ run = process.platform === 'win32' ? runWindows : null, now = Date.now } = {}) {
  const selections = new Map();
  let busy = false;

  async function call(action, target) {
    try {
      if (run) {
        const result = await run(action, target);
        if (result?.ok === true) return result;
        if (allowedErrors.has(result?.code)) return { ok: false, code: result.code };
      }
    } catch {
      // Never return process errors or native diagnostics to the mobile client.
    }
    return { ok: false, code: 'pc_unavailable' };
  }

  function publicWindow(raw, id) {
    return { id, title: raw.title.slice(0, 240), app: 'notepad', active: raw.active === true };
  }

  async function status() {
    const result = await call('status');
    if (result.ok) return { available: true, session: 'interactive' };
    if (result.code === 'pc_locked') return { available: true, session: 'locked' };
    return { available: false, session: 'unavailable' };
  }

  async function list() {
    const result = await call('list');
    if (!result.ok) return result;
    if (!Array.isArray(result.windows)) return { ok: false, code: 'pc_unavailable' };
    const expires = now() + selectionLifetime;
    for (const [id, entry] of selections) {
      if (entry.expires <= now()) selections.delete(id);
    }
    const windows = [];
    for (const raw of result.windows.slice(0, maxWindows)) {
      if (typeof raw.identity !== 'string' || typeof raw.title !== 'string' ||
          !/^\d{1,20}$/.test(raw.hwnd) || !Number.isSafeInteger(raw.pid) ||
          !/^\d{1,20}$/.test(raw.foreground)) continue;
      const id = randomUUID();
      const target = { hwnd: raw.hwnd, pid: raw.pid, identity: raw.identity, foreground: raw.foreground };
      selections.set(id, { target, expires });
      windows.push(publicWindow(raw, id));
    }
    while (selections.size > maxWindows * 4) selections.delete(selections.keys().next().value);
    return { ok: true, windows };
  }

  async function select(action, { id } = {}) {
    const entry = selections.get(id);
    if (!entry || entry.expires <= now()) return { ok: false, code: 'no_target' };
    if (action === 'focus' && busy) return { ok: false, code: 'focus_changed' };
    if (action === 'focus') busy = true;
    try {
      const result = await call(action, entry.target);
      if (!result.ok) {
        if (result.code !== 'focus_denied') selections.delete(id);
        return result;
      }
      if (result.window?.identity !== entry.target.identity || typeof result.window.title !== 'string') {
        selections.delete(id);
        return { ok: false, code: 'target_changed' };
      }
      const window = publicWindow(result.window, id);
      if (action === 'focus') {
        selections.delete(id);
        return { ok: true, window };
      }
      const controls = (Array.isArray(result.controls) ? result.controls : []).slice(0, 40)
        .filter(control => /^ControlType\.[A-Za-z]{1,25}$/.test(control?.type))
        .map(control => ({ type: control.type, enabled: control.enabled === true, focused: control.focused === true }));
      return { ok: true, window, controls };
    } finally {
      if (action === 'focus') busy = false;
    }
  }

  return { status, list, observe: input => select('observe', input), focus: input => select('focus', input) };
}

module.exports = { createPcEyes };
