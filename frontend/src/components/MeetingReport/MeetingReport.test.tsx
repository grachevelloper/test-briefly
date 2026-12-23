// @vitest-environment jsdom
import { it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MeetingReport } from "./MeetingReport";

it("keeps the original source after filtering tasks and clears it on a new filter", () => {
  const meeting = {
    id: "example",
    date: 0,
    title: "Релиз",
    summary: "Выпуск в пятницу.",
    text: "Аня подготовит макет. Борис проверит форму.",
    tasks: [
      {
        title: "Подготовить макет",
        source: "Аня подготовит макет",
        assignee: "Аня",
        deadline: null,
      },
      {
        title: "Проверить форму",
        source: "Борис проверит форму",
        assignee: "Борис",
        deadline: null,
      },
    ],
  };
  const { container } = render(
    <MeetingReport meeting={meeting} edit={vi.fn()} />,
  );
  const filter = screen.getByRole("combobox", { name: "Исполнитель" });
  fireEvent.change(filter, { target: { value: "Борис" } });
  fireEvent.click(screen.getByRole("button", { name: /Источник/ }));
  expect(container.querySelector("mark")?.textContent).toBe(
    "Борис проверит форму",
  );
  fireEvent.change(filter, { target: { value: "Аня" } });
  expect(container.querySelector("mark")).toBeNull();
});
