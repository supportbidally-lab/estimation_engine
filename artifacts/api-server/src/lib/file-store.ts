import crypto from "crypto";

interface StoredFile {
  data: Buffer;
  mimeType: string;
  fileName: string;
  createdAt: number;
}

const store = new Map<string, StoredFile>();

const MAX_AGE_MS = 30 * 60 * 1000;

export function storeFile(data: Buffer, mimeType: string, fileName: string): string {
  cleanup();
  const id = crypto.randomUUID();
  store.set(id, { data, mimeType, fileName, createdAt: Date.now() });
  return id;
}

export function getFile(id: string): StoredFile | undefined {
  const file = store.get(id);
  if (!file) return undefined;
  if (Date.now() - file.createdAt > MAX_AGE_MS) {
    store.delete(id);
    return undefined;
  }
  return file;
}

function cleanup() {
  const now = Date.now();
  for (const [id, file] of store) {
    if (now - file.createdAt > MAX_AGE_MS) {
      store.delete(id);
    }
  }
}
