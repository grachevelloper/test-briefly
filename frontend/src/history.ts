import { useEffect, useState } from "react";
import type { Meeting } from "./api";
function connect() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("briefly", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("meetings", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function records(action?: Meeting | string) {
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
export function useHistory() {
  const [items, setItems] = useState<Meeting[]>([]);
  const [warning, warn] = useState("");
  async function refresh(action?: Meeting | string) {
    try {
      setItems(await records(action));
      warn("");
      return true;
    } catch {
      warn("Браузер не разрешил доступ к истории. Изменения не сохранены.");
      return false;
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  return { items, refresh, warning };
}
