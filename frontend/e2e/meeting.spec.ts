import { test, expect } from "@playwright/test";
test("source and history survive a reload", async ({ page }) => {
  await page.route("**/api/summarize", (route) =>
    route.fulfill({
      json: {
        title: "Релиз",
        summary: "Выпуск в пятницу.",
        tasks: [
          {
            title: "Подготовить макет",
            assignee: "Аня",
            deadline: null,
            source: "Аня подготовит макет",
          },
        ],
      },
    }),
  );
  await page.goto("/");
  await page.getByText("Пример из ТЗ").click();
  await page.getByText("Создать резюме").click();
  await page.getByText("Источник ↗").click();
  await expect(page.locator("mark")).toHaveText("Аня подготовит макет");
  await expect(page.getByRole("button", { name: /История/ })).toContainText(
    "1",
  );
  await page.reload();
  await page.getByRole("button", { name: /История/ }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /^Релиз/ })
    .click();
  await expect(
    page.getByText("Подготовить макет", { exact: true }),
  ).toBeVisible();
});

test("dragging a title selection outside the rename popup keeps it open", async ({
  page,
}) => {
  await page.route("**/api/summarize", (route) =>
    route.fulfill({
      json: {
        title: "Релиз продукта",
        summary: "Выпуск в пятницу.",
        tasks: [],
      },
    }),
  );
  await page.goto("/");
  await page
    .getByLabel("Текст встречи")
    .fill("Выпуск продукта запланирован на пятницу.");
  await page.getByText("Создать резюме").click();
  await page.getByRole("button", { name: /История.*1/ }).click();
  await page.getByLabel("Действия — Релиз продукта").click();
  await page.getByRole("button", { name: "Переименовать" }).click();

  const title = page.getByLabel("Название встречи");
  await title.hover();
  const box = await title.boundingBox();
  if (!box) throw new Error("Missing title input");
  const y = box.y + box.height / 2;
  for (const end of [box.x - 35, box.x + box.width + 80]) {
    await page.mouse.move(box.x + 55, y);
    await page.mouse.down();
    await page.mouse.move(end, y, { steps: 8 });
    await page.mouse.up();
    await expect(title).toBeFocused({ timeout: 1500 });
    expect(
      await title.evaluate(
        (input: HTMLInputElement) =>
          input.selectionStart !== input.selectionEnd,
      ),
    ).toBe(true);
  }

  await page.getByRole("heading", { name: "История встреч" }).click();
  await expect(title).toBeHidden();
  await expect(page.getByRole("dialog")).toBeVisible();
});
