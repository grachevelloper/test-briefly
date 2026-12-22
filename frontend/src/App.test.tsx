// @vitest-environment jsdom
import { it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { App } from "./App";
import { summarize, validate } from "./api";
it("limits input by code points", () => {
  expect(validate("   ")).toBeTruthy();
  expect(validate("я".repeat(30001))).toBeTruthy();
  expect(validate("Привет")).toBe("");
});
it("rejects fabricated evidence", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue(
        Response.json({
          title: "Тема",
          summary: "Итог",
          tasks: [
            {
              title: "Проверить",
              assignee: null,
              deadline: null,
              source: "придуманная цитата",
            },
          ],
        }),
      ),
  );
  await expect(summarize("Тест")).rejects.toThrow("проверить");
});
it("keeps input on failure and retries without submitting whitespace", async () => {
  vi.stubGlobal("scrollTo", () => {});
  const request = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 502 }))
    .mockResolvedValueOnce(
      Response.json({ title: "Встреча", summary: "Всё обсудили.", tasks: [] }),
    );
  vi.stubGlobal("fetch", request);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <App />
    </QueryClientProvider>,
  );
  const input = screen.getByLabelText("Текст встречи") as HTMLTextAreaElement;
  fireEvent.change(input, { target: { value: "   " } });
  fireEvent.click(screen.getByText("Создать резюме"));
  expect(request).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Без задач"));
  const value = input.value;
  fireEvent.click(screen.getByText("Создать резюме"));
  fireEvent.click(await screen.findByText("Повторить"));
  expect(input.value).toBe(value);
  expect(
    await screen.findByText("На встрече задачи не обсуждали."),
  ).toBeTruthy();
  expect(request).toHaveBeenCalledTimes(2);
});
