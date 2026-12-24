import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { exampleTranscript } from "@/constants/exampleTranscript";
import styles from "./TranscriptEditor.module.css";

type Props = {
  value: string;
  error?: string;
  pending: boolean;
  failed: boolean;
  privateMode: boolean;
  setPrivate: (enabled: boolean) => void;
  change: (text: string) => void;
  submit: () => void;
  onBack?: () => void;
};

export function TranscriptEditor({
  value,
  error,
  pending,
  failed,
  privateMode,
  setPrivate,
  change,
  submit,
  onBack,
}: Props) {
  return (
    <section className={styles.input}>
      {onBack && (
        <Button disabled={pending} variant="flat" onClick={onBack}>
          ← Вернуться к итогам
        </Button>
      )}
      <h1>Расшифровка встречи</h1>
      <p className="notice">
        Вставьте текст, чтобы получить резюме и задачи с цитатами.
      </p>
      <div className={styles.box}>
        <textarea
          aria-label="Текст встречи"
          placeholder="Мария: Давайте обсудим запуск…"
          readOnly={pending}
          value={value}
          onChange={(e) => change(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
              e.preventDefault();
              submit();
            }
          }}
        />
        <div className={styles.error} role="alert">
          {error}
        </div>
        <div className={styles.foot + " row"}>
          <small className="grow">{[...value].length} / 30 000</small>
          <Button variant="flat" disabled={pending} onClick={() => change("")}>
            Очистить
          </Button>
          <Button variant="primary" disabled={pending} onClick={submit}>
            {pending ? (
              <>
                <Spinner />
                Обработка…
              </>
            ) : failed ? (
              "Повторить"
            ) : (
              "Создать резюме"
            )}
          </Button>
        </div>
      </div>
      <div className={styles.options}>
        <label className={styles.private}>
          <input
            type="checkbox"
            checked={privateMode}
            disabled={pending}
            onChange={(e) => setPrivate(e.target.checked)}
          />
          Не сохранять встречу в истории
        </label>
        {!value.trim() && (
          <Button
            className={styles.example}
            disabled={pending}
            onClick={() => change(exampleTranscript)}
          >
            Попробовать на примере
          </Button>
        )}
      </div>
      <p className={"notice " + styles.privacy}>
        Перед отправкой текста ИИ-провайдеру удалите конфиденциальные данные.
      </p>
    </section>
  );
}
