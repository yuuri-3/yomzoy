import { useApp } from "../context/AppContext";
import { parseRecordMemo } from "../utils/recordMemoMeta";
import { linkifyReactNode } from "../utils/linkify";
import type { ReadingRecord } from "../types";
import { PhotoGrid, useAlbum } from "./Photos";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuItem,
  DropdownMenuContent,
} from "./ui/dropdown-menu";
import { Clock, Ellipsis, Pencil, Trash2 } from "./ui/reading-icons";

function duration(n: number) {
  return (
    [Math.floor(n / 3600), Math.floor(n / 60) % 60, n % 60]
      .map((v, i) => (v ? v + ["時間", "分", "秒"][i]! : ""))
      .join("") || "0秒"
  );
}
export function ReadingCard({
  record,
  open,
  setOpen,
  edit,
  remove,
}: {
  record: ReadingRecord;
  open: boolean;
  setOpen: (open: boolean) => void;
  edit: () => void;
  remove: () => void;
}) {
  const { getBook, getBookMemoById, tags } = useApp();
  const album = useAlbum(record.id);
  const date = new Date(record.startTime);
  const today = date.toDateString() === new Date().toDateString();
  const { body, meta } = parseRecordMemo(record.memo);
  const note =
    (record.bookId && record.bookMemoId
      ? getBookMemoById(record.bookId, record.bookMemoId)?.text
      : undefined) ?? record.bookMemo;
  return (
    <article className="grid grid-cols-1 gap-[14px] rounded-[12px] bg-[#e0e5ec] p-[18px] shadow-[var(--shadow-neumorphism)] [overflow-wrap:anywhere]">
      <div className="flex gap-[10px] -ml-3 -mr-[11px] -mt-[11px] min-h-[57px]">
        <div
          className="w-[46px] shrink-0 pt-2 text-center text-xs"
          style={{ color: today ? "#5e84a6" : "#78899e" }}
        >
          <div
            className="record-number text-2xl font-normal leading-[1.3]"
            style={{ color: today ? "#5e84a6" : "#525f72" }}
          >
            {date.getDate()}
          </div>
          {"日月火水木金土"[date.getDay()]}
        </div>
        <div className="min-w-0 flex-1 pt-2">
          <div className="leading-[22px]">
            {(record.bookId && getBook(record.bookId)?.title) || "書籍未選択"}
          </div>
          <div className="mt-1 flex items-center gap-1 flex-wrap text-[13px] text-[#78899e]">
            <Clock size={14} />
            {date.toLocaleTimeString("ja-JP", {
              hour: "2-digit",
              minute: "2-digit",
              hour12: false,
            })}{" "}
            開始 ·{" "}
            <span className="text-[#476f93]">{duration(record.duration)}</span>
          </div>
        </div>
        <DropdownMenu modal={false} open={open} onOpenChange={setOpen}>
          <DropdownMenuTrigger
            aria-label="記録メニュー"
            className="grid size-11 shrink-0 place-items-center rounded-full text-[#78899e] data-[state=open]:bg-[#cfdce9] data-[state=open]:shadow-[var(--shadow-neumorphism-inset)]"
          >
            <Ellipsis size={21} />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            side="top"
            sideOffset={8}
            className="reading-menu w-[169px] rounded-[16px] bg-[#f2f6fa] border-0 p-[5px] shadow-lg"
          >
            <DropdownMenuItem
              className="h-[50px] gap-3 px-3 text-[15px] font-medium text-[#435e79]"
              onSelect={edit}
            >
              <Pencil className="size-[19px] text-current" />
              記録を編集
            </DropdownMenuItem>
            <DropdownMenuItem
              className="h-[50px] gap-3 px-3 text-[15px] font-medium text-[#ab5056] border-t border-[#d6dee7]"
              onSelect={remove}
            >
              <Trash2 className="size-[19px] text-current" />
              記録を削除
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {body && (
        <p className="text-[15px] leading-[25px] whitespace-pre-wrap">
          {linkifyReactNode(body)}
        </p>
      )}
      {meta.source_url && (
        <div className="text-sm text-[#476f93]">
          {linkifyReactNode(meta.source_url)}
        </div>
      )}
      {album.photos.length > 0 && <PhotoGrid photos={album.photos} />}
      {note && (
        <p className="whitespace-pre-wrap text-sm text-[#476f93]">
          書籍メモ　{linkifyReactNode(note)}
        </p>
      )}
      {!!record.tagIds?.length && (
        <div className="flex flex-wrap gap-2">
          {record.tagIds.map((id) => (
            <span key={id} className="chip">
              {tags.find((t) => t.id === id)?.text ?? id}
            </span>
          ))}
        </div>
      )}
    </article>
  );
}
