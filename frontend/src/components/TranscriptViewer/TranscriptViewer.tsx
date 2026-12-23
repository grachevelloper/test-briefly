import type { Ref } from "react";
import { Button } from "@/components/ui/Button";
import type { Task } from "@/models/task";
import styles from "./TranscriptViewer.module.css";

type Props = {
  text: string;
  tasks: Task[];
  quoteRef: Ref<HTMLElement>;
  selected: number | null;
  edit: () => void;
};

export function TranscriptViewer({
  text,
  tasks,
  quoteRef,
  selected,
  edit,
}: Props) {
  const active = selected === null ? null : tasks[selected];
  const offset = active ? text.indexOf(active.source) : 0;
  return (
    <section className={styles.left}>
      <div className={"row " + styles.head}>
        <h2 className="grow">Расшифровка</h2>
        <Button variant="flat" className={styles.edit} onClick={edit}>
          Изменить
        </Button>
      </div>
      <div className={styles.talk}>
        {active ? (
          <>
            {text.slice(0, offset)}
            <mark ref={quoteRef}>{active.source}</mark>
            <Button
              variant="flat"
              className={styles.return}
              onClick={() =>
                document.getElementById("task" + selected)?.focus()
              }
            >
              ↑ К задаче
            </Button>
            {text.slice(offset + active.source.length)}
          </>
        ) : (
          text
        )}
      </div>
    </section>
  );
}
