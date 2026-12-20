import type { Book, ReadingRecord, Tag } from "../types";
import { parseRecordMemo } from "./recordMemoMeta";
type Hit =
  | { key: string; timestamp: string; record: ReadingRecord }
  | { key: string; timestamp: string; title: string; text: string };
export function searchRecords(
  query: string,
  records: ReadingRecord[],
  books: Book[],
  tags: Tag[],
) {
  const term = query.trim().toLocaleLowerCase();
  const matches = (s?: string) => s?.toLocaleLowerCase().includes(term);
  const results: Hit[] = [];
  const titles = new Map(books.map((b) => [b.id, b.title]));
  const labels = new Map(tags.map((t) => [t.id, t.text]));
  const notes = new Map(
    books.flatMap((b) =>
      b.memos.map((m) => [b.id + "/" + m.id, m.text] as const),
    ),
  );
  const linked = new Set<string>(),
    represented = new Set<string>();
  for (const r of records) {
    const note = r.bookId + "/" + r.bookMemoId;
    if (r.bookId) represented.add(r.bookId);
    if (r.bookMemoId) linked.add(note);
    if (
      matches(titles.get(r.bookId ?? "")) ||
      matches(parseRecordMemo(r.memo).body) ||
      matches(r.bookMemo) ||
      matches(notes.get(note)) ||
      r.tagIds?.some((id) => matches(labels.get(id)))
    ) {
      results.push({ key: r.id, record: r, timestamp: r.startTime });
    }
  }
  for (const b of books) {
    const titleMatch = matches(b.title);
    let found = false;
    for (const m of b.memos) {
      const key = b.id + "/" + m.id;
      if (!linked.has(key) && (matches(m.text) || titleMatch)) {
        results.push({
          key,
          timestamp: m.createdAt,
          title: b.title,
          text: m.text,
        });
        found = true;
      }
    }
    if (titleMatch && !found && !represented.has(b.id))
      results.push({
        key: "book:" + b.id,
        timestamp: b.createdAt,
        title: b.title,
        text: "",
      });
  }
  const groups = new Map<string, Hit[]>();
  for (const item of results.sort(
    (a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp),
  )) {
    const date = new Date(item.timestamp);
    const month = date.getFullYear() + "年" + (date.getMonth() + 1) + "月";
    const list = groups.get(month) ?? [];
    list.push(item);
    groups.set(month, list);
  }
  return { count: results.length, groups };
}
