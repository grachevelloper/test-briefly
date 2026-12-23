export function validate(value: string) {
  if (!value.trim()) return "Введите текст встречи или выберите пример.";
  if ([...value].length > 30000)
    return "Сократите расшифровку до 30 000 символов.";
  return "";
}
