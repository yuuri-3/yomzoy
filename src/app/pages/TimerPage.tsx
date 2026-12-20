import { PhotoGrid, useAlbum } from "../components/Photos";
import { DRAFT } from "../repositories/photos";
import { useCallback, useEffect, useMemo, useState } from "react";

import { TimerSection } from "../components/TimerSection";
import { IconBook } from "../components/icons/IconBook";
import { NeumorphicSelectTrigger } from "../components/NeumorphicSelectTrigger";
import { NeumorphicTextarea } from "../components/NeumorphicTextarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectNoneItem,
  SelectSeparator,
  fromSelectValue,
  toSelectValue,
} from "../components/ui/select";
import { TagMultiSelectInput } from "../components/TagMultiSelectInput";
import { RegistBookDialog } from "../components/RegistBookDialog";
import { IconAdd } from "../components/icons/IconAdd";
import { Button } from "../components/ui/button";
import { useApp } from "../context/AppContext";
import { useAuth } from "../auth/AuthContext";

type PersistedTimerInputsV1 = {
  v: 1;
  memo: string;
  selectedBookId: string;
  bookMemo: string;
  tagIds: string[];
};

type TimerPageProps = {
  showOcrEntry?: boolean;
  onOpenOcr?: () => void;
};

const TIMER_INPUTS_STORAGE_VERSION = 1 as const;

// 書籍プルダウンの「書籍を新規追加」項目用の予約値（選択値としては保持しない）
const CREATE_BOOK_SELECT_VALUE = "__create_book__";

function getTimerInputsStorageKey(uid: string | undefined) {
  return `yomzoy:timerInputs:v${TIMER_INPUTS_STORAGE_VERSION}:${uid ?? "anon"}`;
}

function loadPersistedTimerInputs(
  storageKey: string
): PersistedTimerInputsV1 | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedTimerInputsV1>;
    if (parsed.v !== TIMER_INPUTS_STORAGE_VERSION) return null;

    const memo = typeof parsed.memo === "string" ? parsed.memo : "";
    const selectedBookId =
      typeof parsed.selectedBookId === "string" ? parsed.selectedBookId : "";
    const bookMemo = typeof parsed.bookMemo === "string" ? parsed.bookMemo : "";
    const tagIds = Array.isArray(parsed.tagIds)
      ? parsed.tagIds.filter(
          (value): value is string => typeof value === "string"
        )
      : [];

    return {
      v: TIMER_INPUTS_STORAGE_VERSION,
      memo,
      selectedBookId,
      bookMemo,
      tagIds,
    };
  } catch {
    return null;
  }
}

function savePersistedTimerInputs(
  storageKey: string,
  state: PersistedTimerInputsV1
) {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // ignore (e.g. storage full / disabled)
  }
}

function clearPersistedTimerInputs(storageKey: string) {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    // ignore
  }
}

function getDefaultTimerInputs() {
  return {
    memo: "",
    selectedBookId: "",
    bookMemo: "",
    tagIds: [] as string[],
  };
}

export function TimerPage({ showOcrEntry, onOpenOcr }: TimerPageProps) {
  const album = useAlbum(DRAFT);
  const { books, tags, createTag } = useApp();
  const { user } = useAuth();
  const storageKey = useMemo(
    () => getTimerInputsStorageKey(user?.uid),
    [user?.uid]
  );
  const [values, setValues] = useState(getDefaultTimerInputs);
  const [isRegistBookDialogOpen, setIsRegistBookDialogOpen] = useState(false);

  useEffect(() => {
    const restored = loadPersistedTimerInputs(storageKey);
    if (restored) {
      setValues({
        memo: restored.memo,
        selectedBookId: restored.selectedBookId,
        bookMemo: restored.bookMemo,
        tagIds: restored.tagIds,
      });
      return;
    }
    setValues(getDefaultTimerInputs());
  }, [storageKey]);

  useEffect(() => {
    const payload: PersistedTimerInputsV1 = {
      v: TIMER_INPUTS_STORAGE_VERSION,
      memo: values.memo,
      selectedBookId: values.selectedBookId,
      bookMemo: values.bookMemo,
      tagIds: values.tagIds,
    };
    savePersistedTimerInputs(storageKey, payload);
  }, [
    storageKey,
    values.bookMemo,
    values.memo,
    values.selectedBookId,
    values.tagIds,
  ]);

  const handleClearInputs = useCallback(() => {
    setValues(getDefaultTimerInputs());
    clearPersistedTimerInputs(storageKey);
  }, [storageKey]);

  const tagOptions = useMemo(() => {
    return [...tags].sort((a, b) => a.text.localeCompare(b.text, "ja"));
  }, [tags]);

  return (
    <div className="w-full">
      <div className="reading">
        <div className="flex flex-col gap-[19px]">
          <TimerSection
            album={album}
            memo={values.memo}
            selectedBookId={values.selectedBookId}
            bookMemo={values.bookMemo}
            tagIds={values.tagIds}
            onClearInputs={handleClearInputs}
          />

          {showOcrEntry ? (
            <div className="flex w-full justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  onOpenOcr?.();
                }}
                disabled={!onOpenOcr}
              >
                手書きメモを読み取る（OCR）
              </Button>
            </div>
          ) : null}

          <div className="grid min-w-0 grid-cols-1 gap-[22px]">
            <Select
              value={toSelectValue(values.selectedBookId)}
              onValueChange={(next) => {
                if (next === CREATE_BOOK_SELECT_VALUE) {
                  setIsRegistBookDialogOpen(true);
                  return;
                }
                setValues((prev) => ({
                  ...prev,
                  selectedBookId: fromSelectValue(next),
                }));
              }}
            >
              <NeumorphicSelectTrigger
                id="book"
                style={{ color: "#5a6372" }}
                aria-label="本を選ぶ"
                className="data-[size=default]:h-14 rounded-[8px] gap-3 [&>svg:last-child]:-rotate-90 [&>svg:last-child]:opacity-100 [&>svg:last-child]:text-[#5e84a6]"
              >
                <IconBook color="#5e84a6" size={5} />
                <span className="flex-1 text-left truncate">
                  {books.find((b) => b.id === values.selectedBookId)?.title ||
                    "本を選ぶ"}
                </span>
                {!values.selectedBookId && (
                  <span className="text-xs text-[#78899e]">任意</span>
                )}
              </NeumorphicSelectTrigger>
              <SelectContent>
                <SelectItem value={CREATE_BOOK_SELECT_VALUE}>
                  <IconAdd size={4} />
                  書籍を新規追加
                </SelectItem>
                <SelectSeparator />
                <SelectNoneItem />
                {books.map((book) => (
                  <SelectItem key={book.id} value={book.id}>
                    {book.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <RegistBookDialog
              open={isRegistBookDialogOpen}
              onOpenChange={setIsRegistBookDialogOpen}
              onRegistered={(bookId) =>
                setValues((prev) => ({ ...prev, selectedBookId: bookId }))
              }
            />
            <div className="grid gap-[11px]">
              <label className="text-[15px] leading-5" htmlFor="memo">
                記録メモ
                {!values.memo && (
                  <span className="ml-3 text-xs font-normal text-[#78899e]">任意</span>
                )}
              </label>
              <div className="recessed rounded-[8px] px-[14px] pt-[14px] pb-2 focus-within:ring-2 focus-within:ring-blue-300">
                <NeumorphicTextarea
                  className="min-h-10 resize-none border-none bg-transparent p-0 [box-shadow:none] focus-visible:ring-0 text-base leading-[1.3] placeholder:text-[#78899e]"
                  id="memo"
                  placeholder="例）10ページまで読んだ"
                  value={values.memo}
                  onChange={(e) =>
                    setValues((prev) => ({ ...prev, memo: e.target.value }))
                  }
                  rows={2}
                  autoResize
                />{" "}
                <PhotoGrid album={album} photos={album.photos} />
              </div>
            </div>
            <div className="grid gap-[11px]">
              <label className="text-[15px] leading-5" htmlFor="bookMemo">
                書籍メモ
                {!values.bookMemo && (
                  <span className="ml-3 text-xs font-normal text-[#78899e]">任意</span>
                )}
              </label>
              <NeumorphicTextarea
                className="recessed min-h-[72px] rounded-[8px] p-[14px] text-base leading-[1.3] placeholder:text-[#78899e]"
                id="bookMemo"
                placeholder="例）第2章に具体的な例が多い"
                value={values.bookMemo}
                onChange={(e) =>
                  setValues((prev) => ({ ...prev, bookMemo: e.target.value }))
                }
                rows={2}
                autoResize
              />
            </div>
            <div className="grid gap-3 text-[15px] font-medium">
              タグ
              <TagMultiSelectInput
                compact
                id="tags"
                value={values.tagIds}
                onChange={(tagIds) =>
                  setValues((prev) => ({ ...prev, tagIds }))
                }
                options={tagOptions}
                onCreateOption={async (text) => {
                  return await createTag({ text });
                }}
                placeholder="タグを選択もしくは追加してください"
              />
            </div>{" "}
          </div>
        </div>
      </div>
    </div>
  );
}
