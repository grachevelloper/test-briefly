import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { groupMeetings } from "@/utils/groupMeetings";
import type { Meeting } from "@/models/meeting";
import type { useMeetingHistory } from "@/hooks/useMeetingHistory";
import styles from "./HistoryDrawer.module.css";

export type HistoryDrawerProps = {
  history: ReturnType<typeof useMeetingHistory>;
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
}: HistoryDrawerProps) {
  const entries = useRef<HTMLDivElement>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  const startedInMenu = useRef(false);
  const [query, search] = useState("");
  const [menu, setMenu] = useState<{
    id: string;
    top: number;
    mode: "menu" | "rename" | "remove";
  }>();
  const [title, rename] = useState("");
  function close() {
    const el = drawer.current!;
    el.classList.remove(styles.visible);
    el.classList.add(styles.closing);
    setTimeout(
      () => {
        el.close();
        el.classList.remove(styles.closing);
        setMenu(undefined);
      },
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 230,
    );
  }
  const groups = groupMeetings(history.items, query);
  const item = history.items.find((meeting) => meeting.id === menu?.id);
  return (
    <>
      <Button
        className={styles.history}
        disabled={disabled}
        aria-haspopup="dialog"
        onClick={() => {
          search("");
          const el = drawer.current!;
          el.showModal();
          if (entries.current) entries.current.scrollTop = 0;
          void el.offsetWidth;
          el.classList.add(styles.visible);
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
          История<span className={styles.wideLabel}> встреч</span>
        </span>
        <span className={styles.qty}>{history.items.length}</span>
      </Button>
      <dialog
        className={styles.drawer}
        ref={drawer}
        aria-label="История встреч"
        onCancel={(e) => {
          e.preventDefault();
          if (menu) setMenu(undefined);
          else close();
        }}
        onPointerDownCapture={(e) => {
          startedInMenu.current = !!(e.target as Element).closest(
            "[data-history-menu]",
          );
        }}
        onClick={(e) => {
          // A drag from the title input can dispatch a click on the dialog.
          if (e.detail > 0 && startedInMenu.current) return;
          if (
            e.target === drawer.current &&
            e.clientX >= drawer.current.getBoundingClientRect().right
          )
            close();
          else if (!(e.target as Element).closest("[data-history-menu]"))
            setMenu(undefined);
        }}
      >
        <div className={styles.drawerHead}>
          <div className="row">
            <h2 className="grow">История встреч</h2>
            <Button
              variant="flat"

              aria-label="Закрыть"
              onClick={close}
            >
              ✕
            </Button>
          </div>
          <label className={styles.find + " row"}>
            <input
              type="search"
              placeholder="Поиск по встречам и задачам"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
        </div>
        <div
          className={styles.entries}
          ref={entries}
          onScroll={() => setMenu(undefined)}
        >
          {Object.values(groups).every((g) => !g.length) && (
            <p className={styles.nothing}>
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
                        styles.entry +
                        " row " +
                        (current === meeting.id ? styles.here : "")
                      }
                    >
                      <Button
                        className={styles.open + " grow"}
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
                      </Button>
                      <Button
                        aria-label={"Действия — " + meeting.title}
                        variant="flat"
                        data-history-menu
                        className={styles.moreButton}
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
                      </Button>
                    </div>
                  ))}
                </section>
              ),
          )}
        </div>
        {menu && item && (
          <div
            data-history-menu
            className={
              "row " +
              styles.options +
              (menu.mode === "menu" ? " " + styles.menu : "")
            }
            style={{ top: menu.top }}
          >
            {menu.mode === "menu" ? (
              <>
                <Button onClick={() => setMenu({ ...menu, mode: "rename" })}>
                  Переименовать
                </Button>
                <Button
                  className={styles.danger}
                  onClick={() => setMenu({ ...menu, mode: "remove" })}
                >
                  Удалить
                </Button>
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
                <Button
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
                </Button>
                <Button onClick={() => setMenu(undefined)}>Отмена</Button>
              </>
            )}
          </div>
        )}
        <div className={styles.drawerFoot}>
          <Button
            variant="primary"
            onClick={() => {
              reset();
              close();
            }}
          >
            ＋ Новая встреча
          </Button>
          {history.warning || "История хранится только в этом браузере"}
        </div>
      </dialog>
    </>
  );
}
