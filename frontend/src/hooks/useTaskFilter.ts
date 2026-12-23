import { useState } from "react";
import type { Task } from "@/models/task";

function owner(task: Task) {
  return task.assignee ?? "Без исполнителя";
}

export function useTaskFilter(items: Task[]) {
  const [filter, setFilter] = useState("");
  const owners = [...new Set(items.map(owner))];
  const tasks = items
    .map((task, index) => ({ ...task, index }))
    .filter((task) => !filter || owner(task) === filter);
  return { tasks, owners, filter, setFilter };
}
