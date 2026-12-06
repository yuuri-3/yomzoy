import type { Book } from "../types";

/** 書籍タイトルの重複判定用に正規化する（前後空白・全半角・大文字小文字の差を吸収） */
export function normalizeBookTitle(title: string): string {
  return title.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
}

/** 正規化後のタイトルが一致する既存書籍を返す */
export function findBookByTitle<T extends Pick<Book, "title">>(
  books: readonly T[],
  title: string,
): T | undefined {
  const normalized = normalizeBookTitle(title);
  if (!normalized) return undefined;
  return books.find((book) => normalizeBookTitle(book.title) === normalized);
}
