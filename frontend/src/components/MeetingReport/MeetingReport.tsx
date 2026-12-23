import { useState, useRef } from "react";
import type { Meeting } from "@/models/meeting";
import { Button } from "@/components/ui/Button";
import { toMarkdown } from "@/utils/markdown";
import { TranscriptViewer } from "@/components/TranscriptViewer";
import { TaskList } from "@/components/TaskList";
import styles from "./MeetingReport.module.css";

export function MeetingReport({
  meeting,
  edit,
}: {
  meeting: Meeting;
  edit: () => void;
}) {
  const [selected, select] = useState<number | null>(null);
  const quote = useRef<HTMLElement>(null);
  function focusTask(index: number | null) {
    select(index);
    if (index !== null)
      requestAnimationFrame(() =>
        quote.current?.scrollIntoView?.({ block: "nearest" }),
      );
  }

  const [status, setStatus] = useState("");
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
      <div className={styles.hero}>
        <div className="grow">
          <h1>
            {words.slice(0, -1).join(" ")} <em>{words.at(-1)}</em>
          </h1>
          <div className={styles.meta}>
            {new Date(meeting.date).toLocaleString("ru", {
              dateStyle: "long",
              timeStyle: "short",
            })}
          </div>
        </div>
        <div className={styles.actions}>
          <Button onClick={() => copy(toMarkdown(meeting))}>
            Копировать итоги
          </Button>
          <Button onClick={download}>Скачать .md</Button>
        </div>
      </div>
      <div className={styles.board}>
        <TranscriptViewer
          text={meeting.text}
          quoteRef={quote}
          tasks={meeting.tasks}
          selected={selected}
          edit={edit}
        />
        <section className={styles.right}>
          <div className={"row " + styles.head}>
            <h2>Резюме встречи</h2>
          </div>
          <p className={styles.summary}>{meeting.summary}</p>
          <TaskList
            items={meeting.tasks}
            selected={selected}
            onSelect={focusTask}
            copy={copy}
          />
        </section>
      </div>
      <div className={styles.toast} role="status">
        {status}
      </div>
    </>
  );
}
