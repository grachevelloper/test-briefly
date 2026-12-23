import { useEffect, useState } from "react";
import type { Meeting } from "@/models/meeting";
import { records } from "@/storage/meetingStorage";

export function useMeetingHistory() {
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
