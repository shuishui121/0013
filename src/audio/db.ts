import type { Marker, TrackMeta, TrackRecord } from "./types";

const DB_NAME = "liyun_player";
const DB_VERSION = 1;
const TRACKS = "tracks";
const MARKERS = "markers";

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(TRACKS)) {
        const store = db.createObjectStore(TRACKS, { keyPath: "id" });
        store.createIndex("createdAt", "createdAt", { unique: false });
      }
      if (!db.objectStoreNames.contains(MARKERS)) {
        const store = db.createObjectStore(MARKERS, { keyPath: "id" });
        store.createIndex("trackId", "trackId", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function run<T>(
  store: string,
  mode: IDBTransactionMode,
  fn: (s: IDBObjectStore) => IDBRequest,
): Promise<T> {
  return openDB().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(store, mode);
        const req = fn(t.objectStore(store));
        req.onsuccess = () => resolve(req.result as T);
        req.onerror = () => reject(req.error);
      }),
  );
}

export function putTrack(track: TrackRecord): Promise<void> {
  return run(TRACKS, "readwrite", (s) => s.put(track)).then(() => undefined);
}

export function getAllTracks(): Promise<TrackRecord[]> {
  return run<TrackRecord[]>(TRACKS, "readonly", (s) => s.getAll()).then((list) =>
    list.sort((a, b) => b.createdAt - a.createdAt),
  );
}

export function getTrack(id: string): Promise<TrackRecord | undefined> {
  return run<TrackRecord | undefined>(TRACKS, "readonly", (s) => s.get(id));
}

export function deleteTrack(id: string): Promise<void> {
  return run(TRACKS, "readwrite", (s) => s.delete(id)).then(() => undefined);
}

export function updateTrackMeta(id: string, patch: Partial<TrackMeta>): Promise<void> {
  return getTrack(id).then((t) => {
    if (!t) return;
    return run(TRACKS, "readwrite", (s) =>
      s.put({ ...t, ...patch } as TrackRecord),
    ).then(() => undefined);
  });
}

export function getMarkers(trackId: string): Promise<Marker[]> {
  return run<Marker[]>(MARKERS, "readonly", (s) => s.getAll()).then((list) =>
    list.filter((m) => m.trackId === trackId).sort((a, b) => a.time - b.time),
  );
}

export function putMarker(m: Marker): Promise<void> {
  return run(MARKERS, "readwrite", (s) => s.put(m)).then(() => undefined);
}

export function deleteMarker(id: string): Promise<void> {
  return run(MARKERS, "readwrite", (s) => s.delete(id)).then(() => undefined);
}
