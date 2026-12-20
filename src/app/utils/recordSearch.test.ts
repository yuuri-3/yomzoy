import { expect, it } from "vitest";
import { searchRecords } from "./recordSearch";
it("deduplicates record hits but includes standalone notes and unread books", () => {
  const createdAt = "2026-12-12T12:00:00Z";
  const records = [
    {
      id: "r",
      createdAt,
      startTime: createdAt,
      endTime: createdAt,
      duration: 42,
      bookId: "b",
      bookMemoId: "m",
      memo: "Ocean",
      tagIds: ["t"],
    },
  ];
  const books = [
    {
      id: "b",
      createdAt,
      title: "Ocean",
      memos: [
        { id: "m", createdAt, text: "mapped" },
        { id: "n", createdAt, text: "ocean" },
      ],
    },
    { id: "a", createdAt, title: "ocean", memos: [] },
  ];
  const search = (q: string) =>
    searchRecords(q, records, books, [
      { id: "t", text: "Blue", description: "", createdAt },
    ]);
  expect(search("OCEAN").count).toBe(3);
  expect(search("blue").count).toBe(1);
  expect(search("mapped").groups.get("2026年12月")?.[0]?.key).toBe("r");
  expect(search("other").count).toBe(0);
});
