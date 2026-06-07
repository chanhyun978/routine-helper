const DB_NAME = "routine-pwa-db";
const DB_VERSION = 1;
const FALLBACK_KEY = "routine-pwa-fallback-v1";

const DEFAULT_SETTINGS = {
  id: "settings",
  schemaVersion: 1,
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Seoul",
  seeded: false,
  sortMode: "priority",
  customPresets: [],
  createdAt: new Date().toISOString(),
};

let dbPromise;
let idbAvailable = "indexedDB" in window;

function fallbackState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(FALLBACK_KEY) || "{}");
    return {
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
      routines: Array.isArray(parsed.routines) ? parsed.routines : [],
      checkins: Array.isArray(parsed.checkins) ? parsed.checkins : [],
    };
  } catch {
    return { settings: { ...DEFAULT_SETTINGS }, routines: [], checkins: [] };
  }
}

function writeFallback(state) {
  localStorage.setItem(FALLBACK_KEY, JSON.stringify(state));
}

function openDb() {
  if (!idbAvailable) {
    return Promise.reject(new Error("IndexedDB is unavailable"));
  }

  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains("settings")) {
          db.createObjectStore("settings", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("routines")) {
          db.createObjectStore("routines", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("checkins")) {
          const checkins = db.createObjectStore("checkins", { keyPath: "id" });
          checkins.createIndex("byDate", "date");
          checkins.createIndex("byRoutine", "routineId");
          checkins.createIndex("byRoutineDate", ["routineId", "date"], {
            unique: true,
          });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error("IndexedDB upgrade blocked"));
    }).catch((error) => {
      idbAvailable = false;
      console.warn("Falling back to localStorage", error);
      return null;
    });
  }

  return dbPromise;
}

function requestToPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore(storeName, mode, callback) {
  const db = await openDb();
  if (!db) {
    throw new Error("IndexedDB is unavailable");
  }

  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    let result;

    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);

    result = callback(store);
  });
}

async function withStores(storeNames, mode, callback) {
  const db = await openDb();
  if (!db) {
    throw new Error("IndexedDB is unavailable");
  }

  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeNames, mode);
    const stores = Object.fromEntries(
      storeNames.map((name) => [name, tx.objectStore(name)])
    );
    let result;

    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);

    result = callback(stores);
  });
}

export async function initStorage() {
  try {
    await openDb();
  } catch (error) {
    idbAvailable = false;
    console.warn("Falling back to localStorage", error);
  }
  const settings = await getSettings();
  if (!settings.createdAt) {
    await saveSettings({ ...settings, createdAt: new Date().toISOString() });
  }
}

export async function getSettings() {
  if (!idbAvailable) {
    return fallbackState().settings;
  }

  try {
    const result = await withStore("settings", "readonly", (store) =>
      requestToPromise(store.get("settings"))
    );
    return { ...DEFAULT_SETTINGS, ...(result || {}) };
  } catch {
    return fallbackState().settings;
  }
}

export async function saveSettings(settings) {
  const next = { ...DEFAULT_SETTINGS, ...settings, id: "settings" };
  if (!idbAvailable) {
    const state = fallbackState();
    writeFallback({ ...state, settings: next });
    return next;
  }

  try {
    await withStore("settings", "readwrite", (store) => store.put(next));
  } catch {
    const state = fallbackState();
    writeFallback({ ...state, settings: next });
  }
  return next;
}

export async function getRoutines() {
  if (!idbAvailable) {
    return fallbackState().routines;
  }

  try {
    return await withStore("routines", "readonly", (store) =>
      requestToPromise(store.getAll())
    );
  } catch {
    return fallbackState().routines;
  }
}

export async function saveRoutine(routine) {
  const next = { ...routine, updatedAt: new Date().toISOString() };
  if (!idbAvailable) {
    const state = fallbackState();
    const routines = state.routines.filter((item) => item.id !== next.id);
    writeFallback({ ...state, routines: [...routines, next] });
    return next;
  }

  try {
    await withStore("routines", "readwrite", (store) => store.put(next));
  } catch {
    const state = fallbackState();
    const routines = state.routines.filter((item) => item.id !== next.id);
    writeFallback({ ...state, routines: [...routines, next] });
  }
  return next;
}

export async function saveRoutines(routines) {
  if (!idbAvailable) {
    const state = fallbackState();
    writeFallback({ ...state, routines });
    return routines;
  }

  try {
    await withStore("routines", "readwrite", (store) => {
      store.clear();
      routines.forEach((routine) => store.put(routine));
    });
  } catch {
    const state = fallbackState();
    writeFallback({ ...state, routines });
  }
  return routines;
}

export async function deleteRoutine(id) {
  if (!idbAvailable) {
    const state = fallbackState();
    writeFallback({
      ...state,
      routines: state.routines.filter((routine) => routine.id !== id),
      checkins: state.checkins.filter((checkin) => checkin.routineId !== id),
    });
    return;
  }

  try {
    const checkins = await getCheckins();
    await withStores(["routines", "checkins"], "readwrite", (stores) => {
      stores.routines.delete(id);
      checkins
        .filter((checkin) => checkin.routineId === id)
        .forEach((checkin) => stores.checkins.delete(checkin.id));
    });
  } catch {
    const state = fallbackState();
    writeFallback({
      ...state,
      routines: state.routines.filter((routine) => routine.id !== id),
      checkins: state.checkins.filter((checkin) => checkin.routineId !== id),
    });
  }
}

export async function getCheckins() {
  if (!idbAvailable) {
    return fallbackState().checkins;
  }

  try {
    return await withStore("checkins", "readonly", (store) =>
      requestToPromise(store.getAll())
    );
  } catch {
    return fallbackState().checkins;
  }
}

export async function saveCheckin(checkin) {
  const next = { ...checkin, updatedAt: new Date().toISOString() };
  if (!idbAvailable) {
    const state = fallbackState();
    const checkins = state.checkins.filter((item) => item.id !== next.id);
    writeFallback({ ...state, checkins: [...checkins, next] });
    return next;
  }

  try {
    await withStore("checkins", "readwrite", (store) => store.put(next));
  } catch {
    const state = fallbackState();
    const checkins = state.checkins.filter((item) => item.id !== next.id);
    writeFallback({ ...state, checkins: [...checkins, next] });
  }
  return next;
}

export async function deleteCheckin(id) {
  if (!idbAvailable) {
    const state = fallbackState();
    writeFallback({
      ...state,
      checkins: state.checkins.filter((checkin) => checkin.id !== id),
    });
    return;
  }

  try {
    await withStore("checkins", "readwrite", (store) => store.delete(id));
  } catch {
    const state = fallbackState();
    writeFallback({
      ...state,
      checkins: state.checkins.filter((checkin) => checkin.id !== id),
    });
  }
}

export async function exportData() {
  const [settings, routines, checkins] = await Promise.all([
    getSettings(),
    getRoutines(),
    getCheckins(),
  ]);
  return {
    exportedAt: new Date().toISOString(),
    settings,
    routines,
    checkins,
  };
}

export async function importData(payload) {
  const settings = { ...DEFAULT_SETTINGS, ...(payload.settings || {}) };
  const routines = Array.isArray(payload.routines) ? payload.routines : [];
  const checkins = Array.isArray(payload.checkins) ? payload.checkins : [];

  if (!idbAvailable) {
    writeFallback({ settings, routines, checkins });
    return;
  }

  try {
    await withStores(["settings", "routines", "checkins"], "readwrite", (stores) => {
      stores.settings.clear();
      stores.routines.clear();
      stores.checkins.clear();
      stores.settings.put(settings);
      routines.forEach((routine) => stores.routines.put(routine));
      checkins.forEach((checkin) => stores.checkins.put(checkin));
    });
  } catch {
    writeFallback({ settings, routines, checkins });
  }
}

export async function clearAll() {
  if (!idbAvailable) {
    writeFallback({
      settings: { ...DEFAULT_SETTINGS, seeded: true },
      routines: [],
      checkins: [],
    });
    return;
  }

  try {
    await withStores(["settings", "routines", "checkins"], "readwrite", (stores) => {
      stores.settings.clear();
      stores.routines.clear();
      stores.checkins.clear();
      stores.settings.put({ ...DEFAULT_SETTINGS, seeded: true });
    });
  } catch {
    writeFallback({
      settings: { ...DEFAULT_SETTINGS, seeded: true },
      routines: [],
      checkins: [],
    });
  }
}
