// Async, JSON, namespaced save — localStorage today, Supabase later.
// Keep these signatures when swapping the backend: every game awaits them.
const PREFIX = '3dbridge:';

export function createSave(namespace) {
  const key = (k) => PREFIX + namespace + ':' + k;

  return {
    async get(k, fallback = null) {
      try {
        const raw = localStorage.getItem(key(k));
        return raw == null ? fallback : JSON.parse(raw);
      } catch {
        return fallback;
      }
    },
    async set(k, value) {
      try { localStorage.setItem(key(k), JSON.stringify(value)); } catch { /* quota */ }
    },
    async remove(k) {
      try { localStorage.removeItem(key(k)); } catch { /* ignore */ }
    },
    async all() {
      const out = {};
      const p = PREFIX + namespace + ':';
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(p)) {
          try { out[k.slice(p.length)] = JSON.parse(localStorage.getItem(k)); } catch { /* skip */ }
        }
      }
      return out;
    }
  };
}
