// @vitest-environment jsdom
import { it, expect, vi } from "vitest";
import { summarize } from "./summarize";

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
