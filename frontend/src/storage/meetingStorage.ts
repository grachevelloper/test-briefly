import type { Meeting } from "@/models/meeting";

function connect() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("briefly", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("meetings", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
export async function records(action?: Meeting | string) {
  const db = await connect();
  try {
    return await new Promise<Meeting[]>((resolve, reject) => {
      const tx = db.transaction("meetings", action ? "readwrite" : "readonly");
      const store = tx.objectStore("meetings");
      if (typeof action === "string") store.delete(action);
      else if (action) store.put(action);
      const read = store.getAll();
      tx.oncomplete = () =>
        resolve(read.result.sort((a, b) => b.date - a.date));
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
