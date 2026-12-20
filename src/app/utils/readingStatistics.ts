import type { ReadingRecord } from "../types";
export function summary(records: ReadingRecord[], now: Date, offset: number) {
  const start = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - ((now.getDay() + 6) % 7) + 7 * offset,
  );
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(
      start.getFullYear(),
      start.getMonth(),
      start.getDate() + i,
    );
    return {
      date,
      seconds: 0,
      today: date.toDateString() === now.toDateString(),
    };
  });
  const byDate = new Map(days.map((day) => [day.date.toDateString(), day]));
  const dates = new Set<number>(),
    books = new Set<string>();
  let seconds = 0;
  const items: ReadingRecord[] = [];
  for (const record of records) {
    const date = new Date(record.startTime);
    if (
      date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth()
    ) {
      dates.add(date.getDate());
      if (record.bookId) books.add(record.bookId);
      seconds += record.duration;
    }
    const day = byDate.get(date.toDateString());
    if (day) {
      day.seconds += record.duration;
      items.push(record);
    }
  }
  items.sort((a, b) => Date.parse(b.startTime) - Date.parse(a.startTime));
  return { days, seconds, dayCount: dates.size, bookCount: books.size, items };
}
