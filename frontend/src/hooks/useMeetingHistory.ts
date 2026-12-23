import { useEffect, useState } from "react";
import type { Meeting } from "@/models/meeting";
import { records } from "@/storage/meetingStorage";

export function useMeetingHistory() {
  const [items, setItems] = useState<Meeting[]>([]);
  const [warning, setWarning] = useState("");

  useEffect(() => {
    let cancelled = false;
    records().then(
      (meetings) => {
        if (!cancelled) setItems(meetings);
      },
      () => {
        if (!cancelled) setWarning("Не удалось загрузить историю встреч.");
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  async function refresh(action: Meeting | string) {
    try {
      const meetings = await records(action);
      setItems(meetings);
      setWarning("");
      return true;
    } catch {
      setWarning(
        "Браузер не разрешил доступ к истории. Изменения не сохранены.",
      );
      return false;
    }
  }

  return { items, refresh, warning };
}
