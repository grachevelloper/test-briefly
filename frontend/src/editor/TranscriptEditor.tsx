import { examples } from "./examples";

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
    <section className="input">
      {onBack ? (
        <button disabled={pending} className="flat" onClick={onBack}>
          ← Вернуться к итогам
        </button>
      ) : (
        <div className="eyebrow">Новая встреча</div>
      )}
      <h1>Расшифровка встречи</h1>
      <p className="notice">
        Вставьте текст, чтобы получить резюме и задачи с цитатами.
      </p>
      <div className="box">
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
        <div className="error" role="alert">
          {error}
        </div>
        <div className="foot row">
          <small className="grow">{[...value].length} / 30 000</small>
          <button
            className="flat"
            disabled={pending}
            onClick={() => change("")}
          >
            Очистить
          </button>
          <button className="primary" disabled={pending} onClick={submit}>
            {pending ? (
              <>
                <span className="spin" />
                Обработка…
              </>
            ) : failed ? (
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
          disabled={pending}
          onChange={(e) => setPrivate(e.target.checked)}
        />
        Не сохранять встречу в истории
      </label>
      <div className="samples">
        {examples.map(([label, text]) => (
          <button
            key={label}
            disabled={pending}
            className={value === text ? "chosen" : ""}
            onClick={() => change(text)}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="notice privacy">
        Перед отправкой текста ИИ-провайдеру удалите конфиденциальные данные.
      </p>
    </section>
  );
}
