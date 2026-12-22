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
  await expect(page.locator("#history .qty")).toHaveText("1");
  await page.reload();
  await page.locator("#history").click();
  await page.locator(".entry .open").click();
  await expect(
    page.getByText("Подготовить макет", { exact: true }),
  ).toBeVisible();
});
