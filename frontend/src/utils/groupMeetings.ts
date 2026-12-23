import type { Meeting } from "@/models/meeting";

export function groupMeetings(items: Meeting[], query: string) {
  const today = new Date(),
    yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const groups: Record<string, Meeting[]> = {
    Сегодня: [],
    Вчера: [],
    Ранее: [],
  };
  for (const meeting of items) {
    if (
      ![
        meeting.title,
        meeting.summary,
        meeting.text,
        ...meeting.tasks.map((task) => task.title),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase())
    )
      continue;
    const date = new Date(meeting.date).toDateString();
    groups[
      date === today.toDateString()
        ? "Сегодня"
        : date === yesterday.toDateString()
          ? "Вчера"
          : "Ранее"
    ].push(meeting);
  }
  return groups;
}
