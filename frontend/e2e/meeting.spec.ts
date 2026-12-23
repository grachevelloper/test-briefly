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
