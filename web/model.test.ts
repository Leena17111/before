import { test, expect } from "vitest";
import {
  next,
  demo,
  complete,
  rank,
  forecast,
  today,
  shift,
} from "./app/model";
test("calendar boundaries", () => {
  expect(next("2024-01-31", "Monthly")).toBe("2024-02-29");
  expect(next("2024-02-29", "Yearly")).toBe("2025-02-28");
});
test("demo isolation and recurrence", () => {
  const d = demo(),
    x = complete(d, d.tasks[1], 0);
  expect(x.logs.length).toBe(d.logs.length + 1);
  expect(x.tasks[1].date).toBe(next(today(), "Monthly"));
  expect(demo().logs.length).toBe(5);
});
test("priority and usage", () => {
  const d = demo();
  expect(rank(d.tasks[0], d).score).toBeGreaterThan(rank(d.tasks[7], d).score);
  expect(forecast(d.assets[0], 45000)?.date).toBe(shift(today(), 29));
  expect(forecast(d.assets[1], 10)).toBeUndefined();
});
