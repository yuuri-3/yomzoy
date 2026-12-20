import type { ReactNode } from "react";
import { summary } from "../utils/readingStatistics";
import { formatDurationHms } from "../utils/format";
import type { ReadingRecord } from "../types";
import {
  ChevronLeft,
  ChevronRight,
  CornerUpRight,
  BookOpen,
} from "./ui/reading-icons";

export function ReadingWeek({
  records,
  offset,
  move,
  add,
  card,
}: {
  records: ReadingRecord[];
  offset: number;
  move: (n: number) => void;
  add: ReactNode;
  card: (r: ReadingRecord) => ReactNode;
}) {
  const now = new Date();
  const { days, items, seconds, dayCount, bookCount } = summary(
    records,
    now,
    offset,
  );
  const max = Math.max(1, ...days.map((d) => d.seconds));
  const first = days[0]!.date,
    last = days[6]!.date;
  return (
    <>
      <div className="relative mt-[8px] h-[138px] text-center pt-[13px]">
        <svg
          aria-hidden="true"
          viewBox="0 0 349 138"
          className="absolute inset-0 w-full h-full"
        >
          {[-1, 1].map((side) => (
            <g key={side} transform={`translate(174.5 69) scale(${side} 1)`}>
              {Array.from({ length: 9 }, (_, i) => (
                <path
                  key={i}
                  transform={`rotate(${(i - 4) * 5})`}
                  d={i === 4 ? "M141 0h11" : "M146 0h5"}
                  stroke={i === 4 ? "#9eb0c4" : "#c4cfdb"}
                  strokeWidth={i === 4 ? 2.5 : 1.4}
                />
              ))}
            </g>
          ))}
        </svg>
        <div className="text-sm">
          {now.getFullYear()}年{now.getMonth() + 1}月の読書時間
        </div>
        <div className="record-number mt-1 font-medium text-[min(11.71vw,46px)] leading-[1.3] text-[var(--blue)]">
          {formatDurationHms(seconds)}
        </div>
        <div className="mt-[9px] text-[13px] text-[#78899e]">
          読書日数 {dayCount}日　/　{bookCount}冊
        </div>
      </div>
      <section
        aria-label="週間の読書時間"
        className="mt-1 flex h-[154px] items-center justify-between rounded-[18px] bg-gradient-to-b from-[#e7ecf1] to-[#e6ebf1] text-[#52799d] shadow-[var(--chart-shadow)]"
      >
        <button
          className="grid size-11 place-items-center"
          aria-label="前週"
          onClick={() => move(offset - 1)}
        >
          <ChevronLeft />
        </button>
        <div className="grid grid-cols-7 flex-1 h-full">
          {days.map(({ date, seconds, today }, i) => (
            <div
              key={i}
              className="flex flex-col items-center text-[11px] text-[#78899e]"
            >
              <div className="h-[88px] flex flex-col items-center justify-end relative">
                {seconds > 0 ? (
                  <>
                    <span className="mb-1 whitespace-nowrap">
                      {Math.floor(seconds / 60)}分
                    </span>
                    <div
                      className="w-[21px] rounded-[5px] shadow-[var(--shadow-neumorphism-sm)]"
                      style={{
                        height: Math.max(3, (seconds / max) * 53),
                        background: today ? "#5e84a6" : "#a5b9cd",
                      }}
                    />
                  </>
                ) : (
                  <div className="absolute top-full h-[3px] w-[21px] rounded bg-[#cad3de]" />
                )}
              </div>
              <span className="mt-[7px]">{"月火水木金土日"[i]}</span>
              <span
                aria-current={today ? "date" : undefined}
                className="record-number grid size-[26px] place-items-center rounded-full text-sm text-[#525f72] aria-[current=date]:bg-[#5e84a6] aria-[current=date]:text-white aria-[current=date]:shadow-[var(--shadow-neumorphism-sm)]"
              >
                {date.getDate()}
              </span>
            </div>
          ))}
        </div>
        <button
          className="grid size-11 place-items-center"
          aria-label="翌週"
          onClick={() => move(offset + 1)}
        >
          <ChevronRight />
        </button>
      </section>
      <div className="my-[22px] flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#78899e]">
        <h2 className="text-[17px] text-[#5a6372]">
          {offset === 0
            ? "今週"
            : offset === -1
            ? "先週"
            : offset === 1
            ? "来週"
            : "この週"}
          の記録
        </h2>
        <span>{items.length}件</span>
        <span className={offset === 0 ? "ml-auto" : ""}>
          {first.getMonth() + 1}月{first.getDate()}日 〜{" "}
          {last.getMonth() !== first.getMonth() && last.getMonth() + 1 + "月"}
          {last.getDate()}日
        </span>
        {offset !== 0 && (
          <button
            className="flex items-center gap-2 text-sm font-normal text-[#476f93]"
            onClick={() => move(0)}
          >
            <CornerUpRight size={16} />
            今週に戻る
          </button>
        )}
      </div>
      {items.length ? (
        <div className="grid gap-[22px] grid-cols-1">{items.map(card)}</div>
      ) : (
        <div className="flex flex-col items-center pt-7 text-[#525f72]">
          <div className="recessed grid size-[67px] place-items-center rounded-full">
            <BookOpen color="#819cb7" size={30} />
          </div>
          <p className="mt-6 text-[17px]">この週の記録はありません</p>
          <p className="mt-3 mb-8 text-sm text-[#667c94]">
            読み終えた分も、あとから記録できます。
          </p>
          {add}
        </div>
      )}
    </>
  );
}
