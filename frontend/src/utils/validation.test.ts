import { it, expect } from "vitest";
import { validate } from "./validation";

it("limits input by code points", () => {
  expect(validate("   ")).toBeTruthy();
  expect(validate("я".repeat(30001))).toBeTruthy();
  expect(validate("Привет")).toBe("");
});
