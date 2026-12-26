/**
 * Memoria del navegador para el borrador y los estilos propios.
 *
 * Se escribe en dos lugares y al abrir gana la copia más reciente:
 * - IndexedDB es la confiable. En páginas abiertas desde un archivo,
 *   Chromium puede perder lo guardado en localStorage al recargar.
 * - localStorage guarda al instante, útil si la pestaña se cierra enseguida.
 */
export interface KeyValue {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

interface Entry {
  /** Momento en que se guardó. 0 si es texto sin sello. */
  t: number;
  v: string;
}

const PREFIX = 'eternal-roses:';
const TABLE = 'datos';

/** null si el navegador no permite guardar nada. */
export async function openStorage(): Promise<KeyValue | null> {
  const quick = safeLocal();
  const db = await openDb();
  if (!quick && !db) return null;

  const cache = new Map<string, Entry>();
  const keep = (key: string, e: Entry): void => {
    const old = cache.get(key);
    if (!old || e.t > old.t) cache.set(key, e);
  };
  if (quick) {
    for (let i = 0; i < quick.length; i++) {
      const key = quick.key(i);
      if (key?.startsWith(PREFIX)) keep(key, unpack(quick.getItem(key) ?? ''));
    }
  }
  if (db) for (const [key, e] of await readAll(db)) keep(key, e);

  return {
    getItem: (key) => cache.get(key)?.v ?? null,
    setItem(key, v) {
      const last = cache.get(key);
      // El reloj puede atrasarse: lo nuevo siempre lleva un sello mayor.
      const e: Entry = { t: Math.max(Date.now(), (last?.t ?? 0) + 1), v };
      cache.set(key, e);
      const saved = db ? write(db, key, e) : false;
      try {
        if (!quick) throw new Error('sin localStorage');
        quick.setItem(key, JSON.stringify(e));
      } catch (error) {
        if (!saved) throw error;
      }
    },
  };
}

/** Lee una entrada con sello; un texto cualquiera cuenta como antiguo. */
export function unpack(raw: string): Entry {
  try {
    const e = JSON.parse(raw) as Partial<Entry> | null;
    if (typeof e?.t === 'number' && typeof e.v === 'string') return { t: e.t, v: e.v };
  } catch { /* no es una entrada */ }
  return { t: 0, v: raw };
}

/** localStorage puede lanzar un error con sólo mencionarlo. */
function safeLocal(): Storage | null {
  try {
    const s = globalThis.localStorage;
    s.setItem(`${PREFIX}test`, '1');
    s.removeItem(`${PREFIX}test`);
    return s;
  } catch {
    return null;
  }
}

/** Nunca bloquea el arranque: si no responde pronto, se sigue sin ella. */
function openDb(): Promise<IDBDatabase | null> {
  return new Promise((done) => {
    const timer = setTimeout(() => done(null), 1500);
    const end = (db: IDBDatabase | null): void => {
      clearTimeout(timer);
      done(db);
    };
    try {
      const r = indexedDB.open('eternal-roses', 1);
      r.onupgradeneeded = () => r.result.createObjectStore(TABLE);
      r.onsuccess = () => end(r.result);
      r.onerror = () => end(null);
      r.onblocked = () => end(null);
    } catch {
      end(null);
    }
  });
}

function readAll(db: IDBDatabase): Promise<[string, Entry][]> {
  return new Promise((done) => {
    try {
      const table = db.transaction(TABLE).objectStore(TABLE);
      const keys = table.getAllKeys();
      const values = table.getAll();
      values.transaction!.oncomplete = () => done(keys.result.map((k, i) => [String(k), values.result[i] as Entry]));
      values.transaction!.onerror = () => done([]);
      values.transaction!.onabort = () => done([]);
    } catch {
      done([]);
    }
  });
}

/** Devuelve false si ni siquiera se pudo iniciar. */
function write(db: IDBDatabase, key: string, e: Entry): boolean {
  try {
    const t = db.transaction(TABLE, 'readwrite', { durability: 'strict' });
    t.objectStore(TABLE).put(e, key);
    // Confirma sin esperar: así alcanza a guardarse aunque se cierre la pestaña.
    t.commit?.();
    return true;
  } catch {
    return false;
  }
}
