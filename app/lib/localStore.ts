const LOCAL_STORE_EVENT = "qa-local-store-update";

export function subscribeLocalStore(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(LOCAL_STORE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(LOCAL_STORE_EVENT, callback);
  };
}

export function getLocalSnapshot(key: string): string | null {
  return window.localStorage.getItem(key);
}

export function getServerSnapshotNull(): null {
  return null;
}

export function writeLocalStore<T>(key: string, value: T) {
  window.localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event(LOCAL_STORE_EVENT));
}

export function parseLocalJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function nextId(): number {
  return Date.now();
}
