import type { Task } from "@/models/task";
import { Button } from "@/components/ui/Button";
import { useTaskFilter } from "@/hooks/useTaskFilter";
import styles from "./TaskList.module.css";

type Props = {
  items: Task[];
  selected: number | null;
  onSelect: (index: number | null) => void;
  copy: (value: string) => void;
};

export function TaskList({ items, selected, onSelect, copy }: Props) {
  const { tasks, owners, filter, setFilter } = useTaskFilter(items);
  return (
    <div className={styles.tasks}>
      <div className={"row " + styles.head}>
        <h2>Задачи</h2>
        <span className={styles.count}>{tasks.length}</span>
        <span className="grow" />
        {items.length > 0 && (
          <select
            className={styles.filter}
            aria-label="Исполнитель"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              onSelect(null);
            }}
          >
            <option value="">Все исполнители</option>
            {owners.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        )}
      </div>
      {tasks.length === 0 && (
        <p className="notice">На встрече задачи не обсуждали.</p>
      )}
      {tasks.map((task) => (
        <article
          key={task.index}
          className={
            styles.task + " " + (selected === task.index ? styles.active : "")
          }
          onClick={() => onSelect(task.index)}
        >
          <span className={styles.num}>
            {String(task.index + 1).padStart(2, "0")}
          </span>
          <div className="grow">
            <h3>{task.title}</h3>
            <div className={styles.by}>
              {task.assignee && (
                <span>
                  <i className={styles.dot} />
                  {task.assignee}
                </span>
              )}
              {task.deadline && <span>{task.deadline}</span>}
              <Button
                id={"task" + task.index}
                className={styles.source}
                aria-pressed={selected === task.index}
              >
                Источник ↗
              </Button>
            </div>
          </div>
          <Button
            variant="flat"
            className={styles.copy}
            aria-label="Копировать задачу"
            onClick={(e) => {
              e.stopPropagation();
              copy(
                [task.assignee, task.title, task.deadline]
                  .filter(Boolean)
                  .join(" — "),
              );
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
            >
              <path d="M9 9h12v12H9z M15 6V3H3v12h3" />
            </svg>
          </Button>
        </article>
      ))}
    </div>
  );
}
