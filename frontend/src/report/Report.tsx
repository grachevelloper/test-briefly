import { useState, useRef } from "react";
import type { Meeting } from "../meeting/model";
import { toMarkdown } from "./markdown";
import css from "./Report.module.css";

export function Report({
  meeting,
  edit,
}: {
  meeting: Meeting;
  edit: () => void;
}) {
  const [selected, select] = useState<number | null>(null);
  const [filter, setFilter] = useState("");
  const [status, setStatus] = useState("");
  const quote = useRef<HTMLElement>(null);
  const active = selected === null ? null : meeting.tasks[selected];
  const offset = active ? meeting.text.indexOf(active.source) : 0;
  const owner = (task: Meeting["tasks"][number]) =>
    task.assignee ?? "Без исполнителя";
  const tasks = meeting.tasks
    .map((task, index) => ({ ...task, index }))
    .filter((task) => !filter || owner(task) === filter);
  function focus(index: number) {
    select(index);
    requestAnimationFrame(() =>
      quote.current?.scrollIntoView({ block: "nearest" }),
    );
  }
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("Скопировано");
    } catch {
      setStatus("Браузер запретил копирование");
    }
    setTimeout(() => setStatus(""), 2000);
  }
  function download() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([toMarkdown(meeting)], { type: "text/markdown" }),
    );
    link.download = meeting.title + ".md";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  const words = meeting.title.split(" ");
  return (
    <>
      <div className="hero">
        <div className="grow">
          <h1>
            {words.slice(0, -1).join(" ")} <em>{words.at(-1)}</em>
          </h1>
          <div className="meta">
            {new Date(meeting.date).toLocaleString("ru", {
              dateStyle: "long",
              timeStyle: "short",
            })}
          </div>
        </div>
        <div className="actions">
          <button onClick={() => copy(toMarkdown(meeting))}>
            Копировать итоги
          </button>
          <button onClick={download}>Скачать .md</button>
        </div>
      </div>
      <div className="board">
        <section className="left">
          <div className="row head">
            <h2 className="grow">Расшифровка</h2>
            <button className="flat" onClick={edit}>
              Изменить
            </button>
          </div>
          <div className={"talk " + css.text}>
            {active ? (
              <>
                {meeting.text.slice(0, offset)}
                <mark ref={quote}>{active.source}</mark>
                <button
                  className="return flat"
                  onClick={() =>
                    document.getElementById("task" + selected)?.focus()
                  }
                >
                  ↑ К задаче
                </button>
                {meeting.text.slice(offset + active.source.length)}
              </>
            ) : (
              meeting.text
            )}
          </div>
        </section>
        <section className="right">
          <div className="row head">
            <h2>Резюме встречи</h2>
          </div>
          <p className={"summary " + css.text}>{meeting.summary}</p>
          <div className="tasks">
            <div className="row head">
              <h2>Задачи</h2>
              <span className="count">{tasks.length}</span>
              <span className="grow" />
              {meeting.tasks.length > 0 && (
                <select
                  id="filter"
                  aria-label="Исполнитель"
                  value={filter}
                  onChange={(e) => {
                    setFilter(e.target.value);
                    select(null);
                  }}
                >
                  <option value="">Все исполнители</option>
                  {[...new Set(meeting.tasks.map(owner))].map((name) => (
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
                className={"task " + (selected === task.index ? "active" : "")}
                onClick={() => focus(task.index)}
              >
                <span className="num">
                  {String(task.index + 1).padStart(2, "0")}
                </span>
                <div className="grow">
                  <h3>{task.title}</h3>
                  <div className="by">
                    {task.assignee && (
                      <span>
                        <i className="dot" />
                        {task.assignee}
                      </span>
                    )}
                    {task.deadline && <span>{task.deadline}</span>}
                    <button
                      id={"task" + task.index}
                      className="source"
                      aria-pressed={selected === task.index}
                    >
                      Источник ↗
                    </button>
                  </div>
                </div>
                <button
                  className="flat"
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
                </button>
              </article>
            ))}
          </div>
        </section>
      </div>
      <div className="toast" role="status">
        {status}
      </div>
    </>
  );
}
