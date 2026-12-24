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
  const newMeeting = page
    .getByRole("banner")
    .getByRole("button", { name: /Новая встреча/ });
  await expect(newMeeting).toHaveCount(0);
  const example = page.getByRole("button", { name: "Попробовать на примере" });
  await example.click();
  await expect(page.getByLabel("Текст встречи")).toHaveValue(
    "Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму.",
  );
  await expect(example).toBeHidden();
  await page.getByText("Создать резюме").click();
  await expect(newMeeting).toBeVisible();
  const filter = page.getByRole("combobox", { name: "Исполнитель" });
  await filter.press("Enter");
  await page.getByRole("option", { name: "Аня" }).click();
  await expect(filter).toHaveText("Аня");
  await filter.press("Enter");
  await page.keyboard.press("Home");
  await page.getByRole("option", { name: "Все исполнители" }).press("Enter");
  await expect(filter).toHaveText("Все исполнители");
  await page.getByText("Источник ↗").click();
  await expect(page.locator("mark")).toHaveText("Аня подготовит макет");
  await expect(page.getByRole("button", { name: /История/ })).toContainText(
    "1",
  );
  await page.reload();
  await page.getByRole("button", { name: /История/ }).click();
  await expect(
    page.getByRole("dialog").getByRole("button", { name: /Новая встреча/ }),
  ).toBeVisible();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /^Релиз/ })
    .click();
  await expect(
    page.getByText("Подготовить макет", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Изменить", exact: true }).click();
  await newMeeting.click();
  await expect(newMeeting).toHaveCount(0);
  await expect(example).toBeVisible();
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
  await page
    .getByRole("button", { name: "Переименовать", exact: true })
    .click();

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

for (const privateMode of [false, true]) {
  test(`rename a ${privateMode ? "private" : "saved"} meeting from the report`, async ({
    page,
  }) => {
    await page.route("**/api/summarize", (route) =>
      route.fulfill({
        json: { title: "Релиз", summary: "Выпуск в пятницу.", tasks: [] },
      }),
    );
    await page.goto("/");
    await page.getByText("Попробовать на примере").click();
    if (privateMode) await page.getByRole("checkbox").check();
    await page.getByText("Создать резюме").click();
    const rename = page.getByRole("button", { name: "Переименовать встречу" });
    const input = page.getByRole("textbox", { name: "Название встречи" });
    await rename.click();
    await input.fill("   ");
    await expect(
      page.getByRole("button", { name: "Сохранить" }),
    ).toBeDisabled();
    await input.press("Escape");
    await rename.click();
    await expect(input).toHaveValue("Релиз");
    await input.fill("  План запуска  ");
    await input.press("Enter");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "План запуска",
    );
    const downloading = page.waitForEvent("download");
    await page.getByText("Скачать .md").click();
    const file = await downloading;
    expect(file.suggestedFilename()).toBe("План запуска.md");
    const history = page.getByRole("button", { name: /История/ });
    await expect(history).toContainText(privateMode ? "0" : "1");
    await page.reload();
    await history.click();
    const drawer = page.getByRole("dialog");
    if (privateMode) {
      await expect(
        drawer.getByText("Здесь появятся сохранённые встречи"),
      ).toBeVisible();
    } else {
      await expect(
        drawer.getByRole("button", { name: /^План запуска/ }),
      ).toBeVisible();
    }
  });
}

test("long report titles keep the edit action beside the final line", async ({
  page,
}) => {
  const title = "Обсуждение обновления дизайна главной страницы";
  await page.route("**/api/summarize", (route) =>
    route.fulfill({
      json: { title, summary: "Обсудили макет.", tasks: [] },
    }),
  );
  await page.goto("/");
  await page.getByText("Попробовать на примере").click();
  await page.getByText("Создать резюме").click();
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toHaveText(title);
  await expect(heading).toHaveCSS("text-transform", "none");
  const pencil = page.getByRole("button", { name: "Переименовать встречу" });
  for (const width of [1366, 960, 390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    const last = await heading.evaluate((el) => {
      const rect = Array.from(el.getClientRects()).at(-1)!;
      return { right: rect.right, mid: rect.y + rect.height / 2 };
    });
    const button = await pencil.boundingBox();
    if (!button) throw new Error("Missing edit button");
    expect(Math.abs(button.y + button.height / 2 - last.mid)).toBeLessThan(8);
    expect(Math.abs(button.x - last.right)).toBeLessThan(16);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
});
