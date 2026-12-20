import { expect, it } from "vitest";
import { summary } from "./readingStatistics";
it("keeps month totals independent from Monday through Sunday and sums seconds before rounding", () => {
  const records = [31, 1, 1, 2, 5].map((day, i) => ({
    id: String(i),
    startTime: new Date(2026, day === 31 ? 11 : 12, day).toISOString(),
    duration: 35,
    memo: "",
    createdAt: "",
    endTime: "",
    bookId: i === 3 ? "" : "book",
  }));
  const now = new Date(2027, 0, 3);
  const week = summary(records, now, 0);
  expect(week.days[0]?.date.getDay()).toBe(1);
  expect(week.days[4]?.seconds).toBe(70);
  expect(week.items).toHaveLength(4);
  expect(week).toMatchObject({ seconds: 140, dayCount: 3, bookCount: 1 });
  expect(summary(records, now, -1)).toMatchObject({
    seconds: 140,
    dayCount: 3,
    bookCount: 1,
    items: [],
  });
});
