import { z } from "zod";
const text = z.string().min(1);
const report = z.object({
  title: text,
  summary: text,
  tasks: z.array(
    z.object({
      title: text,
      source: text,
      assignee: text.nullable(),
      deadline: text.nullable(),
    }),
  ),
});
export type Meeting = z.infer<typeof report> & {
  id: string;
  date: number;
  text: string;
};
export const examples = [
  [
    "Запуск новой версии",
    "Мария: Решили выпустить каталог в пятницу.\nАня: Я подготовлю макет каталога.\nБорис: Я проверю форму заказа до четверга.\nИлья: Я настрою события для воронки оплаты.",
  ],
  [
    "Без задач",
    "Аня: Понравились живые примеры на демо?\nБорис: Да, и на вопросы времени хватило.\nАня: Отлично, оставляем такой формат.",
  ],
  [
    "Без исполнителя",
    "В январе займёмся онбордингом. Нужно собрать отзывы новых пользователей. Кто возьмёт, решим позже.",
  ],
  [
    "Пример из ТЗ",
    "Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму.",
  ],
];
export function validate(value: string) {
  if (!value.trim()) return "Введите текст встречи или выберите пример.";
  if ([...value].length > 30000)
    return "Сократите расшифровку до 30 000 символов.";
  return "";
}
const messages: Record<number, string> = {
  400: "Проверьте текст встречи.",
  402: "Провайдер отклонил запрос. Проверьте в личном кабинете, активирован ли API и хватает ли средств.",
  429: "Лимит запросов исчерпан. Повторите позже.",
  502: "Не удалось получить проверяемое резюме. Попробуйте ещё раз.",
  503: "Проверьте настройки провайдера и доступ по API-ключу на сервере.",
  504: "Модель не успела ответить. Попробуйте ещё раз.",
};
export async function summarize(value: string): Promise<Meeting> {
  const error = validate(value);
  if (error) throw new Error(error);
  let res: Response;
  try {
    res = await fetch("/api/summarize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: value }),
      signal: AbortSignal.timeout(65000),
    });
  } catch {
    throw new Error(
      "Сервер не ответил. Проверьте соединение и повторите запрос.",
    );
  }
  if (!res.ok)
    throw new Error(
      messages[res.status] ?? "Ошибка сервера. Повторите запрос.",
    );
  const data = report.safeParse(await res.json().catch(() => null));
  if (!data.success || data.data.tasks.some((t) => !value.includes(t.source)))
    throw new Error("Не удалось проверить ответ. Повторите запрос.");
  return {
    ...data.data,
    text: value,
    date: Date.now(),
    id: crypto.randomUUID(),
  };
}
export function markdown(m: Meeting) {
  return [
    "# " + m.title,
    "## Резюме встречи",
    m.summary,
    "## Задачи",
    m.tasks
      .map(
        (t) =>
          "- " + [t.assignee, t.title, t.deadline].filter(Boolean).join(" — "),
      )
      .join("\n") || "На встрече задачи не обсуждали.",
  ].join("\n\n");
}
