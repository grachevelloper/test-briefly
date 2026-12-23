import { useRef, useState } from "react";
import type { Meeting } from "../meeting/model";
import type { useHistory } from "./useHistory";

type Props = {
  history: ReturnType<typeof useHistory>;
  current?: string;
  disabled: boolean;
  open: (meeting: Meeting) => void;
  reset: () => void;
};
export function HistoryDrawer({
  history,
  current,
  disabled,
  open,
  reset,
}: Props) {
  const drawer = useRef<HTMLDialogElement>(null);
  const [query, search] = useState("");
  const [menu, setMenu] = useState<{
    id: string;
    top: number;
    mode: "menu" | "rename" | "remove";
  }>();
  const [title, rename] = useState("");
  function close() {
    const el = drawer.current!;
    el.classList.remove("visible");
    el.classList.add("closing");
    setTimeout(
      () => {
        el.close();
        el.classList.remove("closing");
        setMenu(undefined);
      },
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 230,
    );
  }
  const today = new Date(),
    yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const groups: Record<string, Meeting[]> = {
    Сегодня: [],
    Вчера: [],
    Ранее: [],
  };
  for (const meeting of history.items) {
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
  const item = history.items.find((meeting) => meeting.id === menu?.id);
  return (
    <>
      <button
        id="history"
        disabled={disabled}
        aria-haspopup="dialog"
        onClick={() => {
          search("");
          const el = drawer.current!;
          el.showModal();
          el.querySelector("#entries")!.scrollTop = 0;
          void el.offsetWidth;
          el.classList.add("visible");
        }}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="M3 4H21V20H3Z M9 4V20" />
        </svg>
        <span>
          История<span className="wideLabel"> встреч</span>
        </span>
        <span className="qty">{history.items.length}</span>
      </button>
      <dialog
        id="drawer"
        ref={drawer}
        aria-label="История встреч"
        onCancel={(e) => {
          e.preventDefault();
          if (menu) setMenu(undefined);
          else close();
        }}
        onClick={(e) => {
          if (
            e.target === drawer.current &&
            e.clientX >= drawer.current.getBoundingClientRect().right
          )
            close();
          else if (!(e.target as Element).closest(".options,.moreButton"))
            setMenu(undefined);
        }}
      >
        <div className="drawerHead">
          <div className="row">
            <h2 className="grow">История встреч</h2>
            <button
              className="flat"
              id="close"
              aria-label="Закрыть"
              onClick={close}
            >
              ✕
            </button>
          </div>
          <label className="find row">
            <input
              type="search"
              placeholder="Поиск по встречам и задачам"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
        </div>
        <div id="entries" onScroll={() => setMenu(undefined)}>
          {Object.values(groups).every((g) => !g.length) && (
            <p className="nothing">
              {query
                ? "Ничего не найдено"
                : "Здесь появятся сохранённые встречи"}
            </p>
          )}
          {Object.entries(groups).map(
            ([label, rows]) =>
              rows.length > 0 && (
                <section key={label}>
                  <h3>{label}</h3>
                  {rows.map((meeting) => (
                    <div
                      key={meeting.id}
                      className={
                        "entry row " + (current === meeting.id ? "here" : "")
                      }
                    >
                      <button
                        className="open grow"
                        onClick={() => {
                          open(meeting);
                          close();
                        }}
                      >
                        {meeting.title}
                        <small>
                          {new Date(meeting.date).toLocaleString("ru", {
                            timeStyle: "short",
                            dateStyle: label === "Ранее" ? "short" : undefined,
                          })}{" "}
                          · Задач — {meeting.tasks.length}
                        </small>
                      </button>
                      <button
                        aria-label={"Действия — " + meeting.title}
                        className="flat moreButton"
                        onClick={(e) => {
                          rename(meeting.title);
                          setMenu(
                            menu?.id === meeting.id
                              ? undefined
                              : {
                                  id: meeting.id,
                                  mode: "menu",
                                  top: Math.max(
                                    8,
                                    Math.min(
                                      window.innerHeight - 164,
                                      e.currentTarget.getBoundingClientRect()
                                        .bottom,
                                    ),
                                  ),
                                },
                          );
                        }}
                      >
                        •••
                      </button>
                    </div>
                  ))}
                </section>
              ),
          )}
        </div>
        {menu && item && (
          <div className={"row options " + menu.mode} style={{ top: menu.top }}>
            {menu.mode === "menu" ? (
              <>
                <button onClick={() => setMenu({ ...menu, mode: "rename" })}>
                  Переименовать
                </button>
                <button
                  className="danger"
                  onClick={() => setMenu({ ...menu, mode: "remove" })}
                >
                  Удалить
                </button>
              </>
            ) : (
              <>
                {menu.mode === "rename" ? (
                  <input
                    aria-label="Название встречи"
                    autoFocus
                    maxLength={100}
                    value={title}
                    onChange={(e) => rename(e.target.value)}
                  />
                ) : (
                  <p>Удалить встречу из истории?</p>
                )}
                <button
                  disabled={menu.mode === "rename" && !title.trim()}
                  onClick={async () => {
                    const next = { ...item, title: title.trim() };
                    if (
                      await history.refresh(
                        menu.mode === "rename" ? next : item.id,
                      )
                    ) {
                      if (current === item.id) {
                        if (menu.mode === "remove") reset();
                        else open(next);
                      }
                      setMenu(undefined);
                    }
                  }}
                >
                  {menu.mode === "rename" ? "Сохранить" : "Удалить"}
                </button>
                <button onClick={() => setMenu(undefined)}>Отмена</button>
              </>
            )}
          </div>
        )}
        <div className="drawerFoot">
          <button
            className="primary"
            onClick={() => {
              reset();
              close();
            }}
          >
            ＋ Новая встреча
          </button>
          {history.warning || "История хранится только в этом браузере"}
        </div>
      </dialog>
    </>
  );
}
