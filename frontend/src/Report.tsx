import { useState, useRef } from "react";
import { markdown, type Meeting } from "./api";
import css from "./Report.module.css";
export function Report({ m, edit }: { m: Meeting; edit: () => void }) {
  const [selected, select] = useState<number | null>(null);
  const [filter, setFilter] = useState("");
  const [status, setStatus] = useState("");
  const quote = useRef<HTMLElement>(null);
  const active = selected === null ? null : m.tasks[selected];
  const offset = active ? m.text.indexOf(active.source) : 0;
  const owner = (t: Meeting["tasks"][number]) =>
    t.assignee ?? "Без исполнителя";
  const tasks = m.tasks
    .map((t, i) => ({ ...t, i }))
    .filter((t) => !filter || owner(t) === filter);
  function focus(i: number) {
    select(i);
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
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([markdown(m)], { type: "text/markdown" }),
    );
    a.download = m.title + ".md";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const words = m.title.split(" ");
  return (
    <>
      <div className="hero">
        <div className="grow">
          <h1>
            {words.slice(0, -1).join(" ")} <em>{words.at(-1)}</em>
          </h1>
          <div className="meta">
            {new Date(m.date).toLocaleString("ru", {
              dateStyle: "long",
              timeStyle: "short",
            })}
          </div>
        </div>
        <div className="actions">
          <button onClick={() => copy(markdown(m))}>Копировать итоги</button>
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
                {m.text.slice(0, offset)}
                <mark ref={quote}>{active.source}</mark>
                <button
                  className="return flat"
                  onClick={() =>
                    document.getElementById("task" + selected)?.focus()
                  }
                >
                  ↑ К задаче
                </button>
                {m.text.slice(offset + active.source.length)}
              </>
            ) : (
              m.text
            )}
          </div>
        </section>
        <section className="right">
          <div className="row head">
            <h2>Резюме встречи</h2>
          </div>
          <p className={"summary " + css.text}>{m.summary}</p>
          <div className="tasks">
            <div className="row head">
              <h2>Задачи</h2>
              <span className="count">{tasks.length}</span>
              <span className="grow" />
              {m.tasks.length > 0 && (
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
                  {[...new Set(m.tasks.map(owner))].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              )}
            </div>
            {tasks.length === 0 && (
              <p className="notice">На встрече задачи не обсуждали.</p>
            )}
            {tasks.map((t) => (
              <article
                key={t.i}
                className={"task " + (selected === t.i ? "active" : "")}
                onClick={() => focus(t.i)}
              >
                <span className="num">{String(t.i + 1).padStart(2, "0")}</span>
                <div className="grow">
                  <h3>{t.title}</h3>
                  <div className="by">
                    {t.assignee && (
                      <span>
                        <i className="dot" />
                        {t.assignee}
                      </span>
                    )}
                    {t.deadline && <span>{t.deadline}</span>}
                    <button
                      id={"task" + t.i}
                      className="source"
                      aria-pressed={selected === t.i}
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
                      [t.assignee, t.title, t.deadline]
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
