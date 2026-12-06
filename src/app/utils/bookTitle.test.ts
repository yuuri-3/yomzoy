import { describe, expect, it } from "vitest";

import { findBookByTitle, normalizeBookTitle } from "./bookTitle";

describe("normalizeBookTitle", () => {
  it("trims and collapses whitespace", () => {
    expect(normalizeBookTitle("  リーダブル　 コード  ")).toBe("リーダブル コード");
  });

  it("absorbs full-width / half-width and case differences", () => {
    expect(normalizeBookTitle("ＪａｖａＳｃｒｉｐｔ")).toBe("javascript");
  });
});

describe("findBookByTitle", () => {
  const books = [
    { id: "1", title: "リーダブルコード" },
    { id: "2", title: "Clean Architecture" },
  ];

  it("returns the existing book when titles match after normalization", () => {
    expect(findBookByTitle(books, " clean  architecture ")?.id).toBe("2");
  });

  it("returns undefined when no book matches", () => {
    expect(findBookByTitle(books, "達人プログラマー")).toBeUndefined();
  });

  it("returns undefined for blank input", () => {
    expect(findBookByTitle(books, "   ")).toBeUndefined();
  });
});
