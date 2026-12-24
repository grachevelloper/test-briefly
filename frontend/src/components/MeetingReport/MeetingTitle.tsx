import { useState } from "react";
import { Button } from "@/components/ui/Button";
import styles from "./MeetingTitle.module.css";

type Props = {
  title: string;
  rename: (title: string) => Promise<boolean>;
};

export function MeetingTitle({ title, rename }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const words = title.split(" ");
  if (draft === null) {
    return (
      <div className="row">
        <h1>
          {words.slice(0, -1).join(" ")} <em>{words.at(-1)}</em>
        </h1>
        <Button
          variant="flat"
          aria-label="Переименовать встречу"
          title="Переименовать встречу"
          onClick={() => setDraft(title)}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 16 16.5 3.5a2.83 2.83 0 0 1 4 4L8 20l-5 1zM14 6l4 4" />
          </svg>
        </Button>
      </div>
    );
  }
  const next = draft.trim();
  return (
    <form
      className={styles.form}
      onSubmit={async (event) => {
        event.preventDefault();
        if (!next || saving) return;
        setSaving(true);
        if (next === title || (await rename(next))) setDraft(null);
        setSaving(false);
      }}
    >
      <input
        autoFocus
        aria-label="Название встречи"
        maxLength={100}
        value={draft}
        disabled={saving}
        onFocus={(event) => event.currentTarget.select()}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && !event.nativeEvent.isComposing)
            setDraft(null);
        }}
      />
      <Button type="submit" variant="primary" disabled={!next || saving}>
        Сохранить
      </Button>
      <Button
        type="button"
        variant="flat"
        disabled={saving}
        onClick={() => setDraft(null)}
      >
        Отмена
      </Button>
    </form>
  );
}
