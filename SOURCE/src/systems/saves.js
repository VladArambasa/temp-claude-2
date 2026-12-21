// Save games. When the desktop launcher is running, saves go to real files in
// the user's data folder through its little API; otherwise to localStorage.
const PREFIX = 'woz.save.';

class LocalBackend {
  async list() {
    const out = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(PREFIX)) {
          try { const d = JSON.parse(localStorage.getItem(k)); out.push({ slot: k.slice(PREFIX.length), meta: d.meta || {} }); } catch (_) { /* skip broken */ }
        }
      }
    } catch (_) { /* storage blocked */ }
    return out;
  }
  async read(slot) { try { const s = localStorage.getItem(PREFIX + slot); return s ? JSON.parse(s) : null; } catch (_) { return null; } }
  async write(slot, data) { try { localStorage.setItem(PREFIX + slot, JSON.stringify(data)); return true; } catch (e) { console.warn('save failed', e); return false; } }
  async remove(slot) { try { localStorage.removeItem(PREFIX + slot); } catch (_) { /* ignore */ } }
  async getSetting(k) { try { const s = localStorage.getItem('woz.settings.' + k); return s ? JSON.parse(s) : null; } catch (_) { return null; } }
  async setSetting(k, v) { try { localStorage.setItem('woz.settings.' + k, JSON.stringify(v)); } catch (_) { /* ignore */ } }
}

class LauncherBackend {
  async list() { const r = await fetch('/api/saves', { cache: 'no-store' }); return r.ok ? r.json() : []; }
  async read(slot) { const r = await fetch('/api/saves/' + encodeURIComponent(slot), { cache: 'no-store' }); return r.ok ? r.json() : null; }
  async write(slot, data) {
    const r = await fetch('/api/saves/' + encodeURIComponent(slot), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    return r.ok;
  }
  async remove(slot) { await fetch('/api/saves/' + encodeURIComponent(slot), { method: 'DELETE' }); }
  async getSetting(k) { const r = await fetch('/api/settings/' + encodeURIComponent(k), { cache: 'no-store' }); return r.ok ? r.json() : null; }
  async setSetting(k, v) { await fetch('/api/settings/' + encodeURIComponent(k), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) }); }
}

export async function detectStorage() {
  if (location.protocol.startsWith('http')) {
    try {
      const r = await fetch('/api/ping', { cache: 'no-store' });
      if (r.ok) { const j = await r.json(); if (j && j.app === 'world-of-zacusca') return { backend: new LauncherBackend(), kind: 'launcher', info: j }; }
    } catch (_) { /* not running under the launcher */ }
  }
  return { backend: new LocalBackend(), kind: 'browser', info: null };
}
