import { useState, useRef, useMemo, type ReactNode } from "react";
import { useAuth } from "../auth/AuthContext";
import { useApp } from "../context/AppContext";
import { searchRecords } from "../utils/recordSearch";
import { linkifyReactNode } from "../utils/linkify";
import type { ReadingRecord } from "../types";
import {
  CalendarDays,
  Search,
  History,
  ArrowUpLeft,
  CircleX,
} from "./ui/reading-icons";

export function RecordSearch({
  close,
  card,
  query,
  setQuery,
}: {
  close: () => void;
  card: (r: ReadingRecord) => ReactNode;
  query: string;
  setQuery: (q: string) => void;
}) {
  const { tags, records, books } = useApp();
  const uid = useAuth().user?.uid ?? "anon";
  const key = "yomzoy:history:v1:" + uid;
  const input = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(query);
  const [history, save] = useState<string[]>(() => {
    try {
      const raw: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
      if (Array.isArray(raw)) return raw.filter((x) => typeof x === "string");
    } catch {}
    return [];
  });
  function search(value: string) {
    const q = value.trim();
    if (!q) return;
    setDraft(q);
    setQuery(q);
    input.current?.blur();
    const next = [q, ...history.filter((x) => x !== q)].slice(0, 20);
    save(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {}
    window.scrollTo(0, 0);
  }
  function change(value: string) {
    setDraft(value);
    setQuery("");
    input.current?.focus();
  }
  const results = useMemo(
    () => (query ? searchRecords(query, records, books, tags) : null),
    [query, records, books, tags],
  );
  return (
    <section data-record-search="" className="text-[#525f72]">
      <header className="flex h-[62px] items-center justify-between">
        <h1 className="text-[21px]">記録を検索</h1>
        <button className="h-11 text-[15px] font-normal text-[#476f93]" onClick={close}>
          キャンセル
        </button>
      </header>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          search(draft);
        }}
        className="recessed mt-1 flex items-center rounded-[14px] h-12 px-3 gap-2 focus-within:ring-1 ring-[#a5b9cd]"
      >
        <button aria-label="検索する" className="h-11 text-[#52799d]">
          <Search size={20} />
        </button>
        <input
          ref={input}
          autoFocus={!query}
          value={draft}
          onChange={(e) => change(e.target.value)}
          enterKeyHint="search"
          aria-label="検索語"
          placeholder="本のタイトル、メモ、タグ"
          className="min-w-0 flex-1 text-base outline-none placeholder:text-[#78899e]"
        />
        {draft && (
          <button
            type="button"
            aria-label="検索語を消去"
            onClick={() => change("")}
            className="grid size-11 place-items-center text-[#78899e]"
          >
            <CircleX size={20} />
          </button>
        )}
      </form>
      {results ? (
        <>
          <div className="flex items-center gap-3 mt-7 text-[13px] text-[#667c94]">
            <h2 className="text-[17px] text-[#525f72]">検索結果</h2>
            {results.count}件<span className="ml-auto">全期間</span>
          </div>
          {!results.count && (
            <p className="mt-12 text-center">該当する項目が見つかりません</p>
          )}
          {Array.from(results.groups, ([month, hits]) => (
            <div key={month}>
              <h3 className="mt-5 mb-4 text-sm font-normal text-[#476f93]">{month}</h3>
              <div className="grid grid-cols-1 gap-[22px]">
                {hits.map((h) =>
                  "record" in h ? (
                    card(h.record)
                  ) : (
                    <article
                      key={h.key}
                      className="rounded-[12px] p-[18px] bg-[#e0e5ec] shadow-[var(--shadow-neumorphism)] [overflow-wrap:anywhere]"
                    >
                      <span className="text-xs text-[#667c94]">
                        {h.text ? "書籍メモ" : "書籍"}　
                        {new Date(h.timestamp).toLocaleDateString("ja-JP")}
                      </span>
                      <h4>{h.title}</h4>
                      <p className="whitespace-pre-wrap text-[15px]">
                        {linkifyReactNode(h.text)}
                      </p>
                    </article>
                  ),
                )}
              </div>
            </div>
          ))}
        </>
      ) : (
        <>
          <p className="mt-4 flex items-center gap-2 text-[13px] text-[#667c94]">
            <CalendarDays size={16} />
            すべての期間が対象です
          </p>
          {!!tags.length && (
            <>
              <h2 className="mt-8 mb-4 text-[15px]">タグから探す</h2>
              <div className="flex gap-2 flex-wrap">
                {tags.map((t) => (
                  <button
                    key={t.id}
                    className="chip"
                    onClick={() => search(t.text)}
                  >
                    {t.text}
                  </button>
                ))}
              </div>
            </>
          )}
          {!!history.length && (
            <>
              <h2 className="mt-10 mb-3 text-[15px]">最近の検索</h2>
              {history.map((h) => (
                <div
                  key={h}
                  className="flex items-center border-b border-[#ced8e1]"
                >
                  <button
                    className="flex flex-1 min-h-[49px] items-center gap-3 text-left text-[15px] font-normal [overflow-wrap:anywhere]"
                    onClick={() => search(h)}
                  >
                    <History className="shrink-0" color="#78899e" size={18} />
                    {h}
                  </button>
                  <button
                    aria-label={h + "を入力"}
                    className="grid size-11 place-items-center"
                    onClick={() => change(h)}
                  >
                    <ArrowUpLeft size={18} />
                  </button>
                </div>
              ))}
            </>
          )}
        </>
      )}
    </section>
  );
}
