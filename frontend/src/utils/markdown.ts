import type { Meeting } from "@/models/meeting";

export function toMarkdown(meeting: Meeting) {
  return [
    "# " + meeting.title,
    "## Резюме встречи",
    meeting.summary,
    "## Задачи",
    meeting.tasks
      .map(
        (task) =>
          "- " +
          [task.assignee, task.title, task.deadline]
            .filter(Boolean)
            .join(" — "),
      )
      .join("\n") || "На встрече задачи не обсуждали.",
  ].join("\n\n");
}
