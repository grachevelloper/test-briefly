import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { examples, summarize, validate, type Meeting } from "./api";
import { Report } from "./Report";
import "./style.css";

import { useHistory } from "./history";
import { HistoryDrawer } from "./HistoryDrawer";

export function App() {
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [editing, setEditing] = useState(true);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const history = useHistory();
  const [privateMode, setPrivate] = useState(false);
  const mutation = useMutation({
    mutationFn: summarize,
    retry: false,
    networkMode: "always",
    onSuccess: (m) => {
      if (!privateMode) void history.refresh(m);
      setMeeting(m);
      setEditing(false);
      window.scrollTo(0, 0);
    },
  });
  function change(text: string) {
    setValue(text);
    setError("");
    mutation.reset();
  }
  function start() {
    setPrivate(false);
    setMeeting(null);
    setEditing(true);
    change("");
  }
  function submit() {
    if (mutation.isPending) return;
    const issue = validate(value);
    if (issue) setError(issue);
    else mutation.mutate(value);
  }
  return (
    <>
      <header>
        <div className="shell row">
          <div className="brand">
            briefly<i>.</i>
          </div>
          <HistoryDrawer
            history={history}
            current={meeting?.id}
            disabled={mutation.isPending}
            reset={start}
            open={(m) => {
              setMeeting(m);
              setPrivate(false);
              setEditing(false);
              change("");
            }}
          />
          <div className="grow" />
          <button
            className="primary"
            disabled={mutation.isPending}
            onClick={start}
          >
            ＋ Новая встреча
          </button>
        </div>
      </header>
      <main className="shell">
        {history.warning && (
          <p role="status" className="notice">
            {history.warning}
          </p>
        )}
        {meeting && !editing ? (
          <Report
            key={meeting.id}
            m={meeting}
            edit={() => {
              change(meeting.text);
              setEditing(true);
            }}
          />
        ) : (
          <section className="input">
            {meeting ? (
              <button
                disabled={mutation.isPending}
                className="flat"
                onClick={() => setEditing(false)}
              >
                ← Вернуться к итогам
              </button>
            ) : (
              <div className="eyebrow">Новая встреча</div>
            )}
            <h1>
              О чём <em>договорились?</em>
            </h1>
            <p className="notice">
              Вставьте расшифровку, чтобы получить резюме и список задач с
              цитатами.
            </p>
            <div className="box">
              <textarea
                aria-label="Текст встречи"
                placeholder="Мария: Давайте обсудим запуск…"
                readOnly={mutation.isPending}
                value={value}
                onChange={(e) => change(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                    e.preventDefault();
                    submit();
                  }
                }}
              />
              <div className="error" role="alert">
                {error || mutation.error?.message}
              </div>
              <div className="foot row">
                <small className="grow">{[...value].length} / 30 000</small>
                <button
                  className="flat"
                  disabled={mutation.isPending}
                  onClick={() => change("")}
                >
                  Очистить
                </button>
                <button
                  className="primary"
                  disabled={mutation.isPending}
                  onClick={submit}
                >
                  {mutation.isPending ? (
                    <>
                      <span className="spin" />
                      Обработка…
                    </>
                  ) : mutation.isError ? (
                    "Повторить"
                  ) : (
                    "Создать резюме"
                  )}
                </button>
              </div>
            </div>
            <label className="private">
              <input
                type="checkbox"
                checked={privateMode}
                disabled={mutation.isPending}
                onChange={(e) => setPrivate(e.target.checked)}
              />
              Не сохранять встречу в истории
            </label>
            <div className="samples">
              {examples.map(([label, text]) => (
                <button
                  key={label}
                  disabled={mutation.isPending}
                  className={value === text ? "chosen" : ""}
                  onClick={() => change(text)}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="notice privacy">
              Текст отправляется выбранному провайдеру. По умолчанию это APIrf
              (DeepSeek). Удалите конфиденциальную информацию перед отправкой.
            </p>
          </section>
        )}
      </main>
    </>
  );
}
