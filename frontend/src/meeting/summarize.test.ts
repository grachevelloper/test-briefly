// @vitest-environment jsdom
import { it, expect, vi } from "vitest";
import { summarize, validate } from "./summarize";

it("limits input by code points", () => {
  expect(validate("   ")).toBeTruthy();
  expect(validate("я".repeat(30001))).toBeTruthy();
  expect(validate("Привет")).toBe("");
});
it("rejects fabricated evidence", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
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
