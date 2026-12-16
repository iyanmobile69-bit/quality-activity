const LOCAL_STORE_EVENT = "qa-local-store-update";
const memoryFallback = new Map<string, string>();

export function subscribeLocalStore(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(LOCAL_STORE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(LOCAL_STORE_EVENT, callback);
  };
}

export function getLocalSnapshot(key: string): string | null {
  return memoryFallback.get(key) ?? window.localStorage.getItem(key);
}

export function getServerSnapshotNull(): null {
  return null;
}

export function writeLocalStore<T>(key: string, value: T): boolean {
  const serialized = JSON.stringify(value);
  memoryFallback.set(key, serialized);
  try {
    window.localStorage.setItem(key, serialized);
    window.dispatchEvent(new Event(LOCAL_STORE_EVENT));
    return true;
  } catch {
    window.dispatchEvent(new Event(LOCAL_STORE_EVENT));
    return false;
  }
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

export function compressImageFile(
  file: File,
  maxDimension = 900,
  quality = 0.72
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!dataUrl) {
        reject(new Error("File gambar kosong."));
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
