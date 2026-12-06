import * as React from "react";

import { useApp } from "../context/AppContext";
import { findBookByTitle } from "../utils/bookTitle";
import { Dialog } from "./Dialog";
import { FieldItem } from "./FieldItem";
import { Input } from "./ui/input";

export type RegistBookDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * 登録完了時に呼ばれる。同名の書籍が既にある場合は新規作成せず、
   * 既存書籍の ID を渡す。
   */
  onRegistered?: (bookId: string) => void;
};

/** 書籍タイトルを入力して新規登録するモーダル */
export function RegistBookDialog({
  open,
  onOpenChange,
  onRegistered,
}: RegistBookDialogProps) {
  const { books, addBook } = useApp();
  const formId = React.useId();
  const [title, setTitle] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) {
      setTitle("");
      setErrorMessage(null);
      setIsSubmitting(false);
    }
  }, [open]);

  const trimmedTitle = title.trim();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmedTitle || isSubmitting) return;

    const existing = findBookByTitle(books, trimmedTitle);
    if (existing) {
      onRegistered?.(existing.id);
      onOpenChange(false);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const bookId = await addBook({ title: trimmedTitle, memos: [] });
      if (!bookId) {
        throw new Error("book id is missing");
      }
      onRegistered?.(bookId);
      onOpenChange(false);
    } catch {
      setErrorMessage("書籍の登録に失敗しました。もう一度お試しください");
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="書籍を登録"
      description="読書時間を記録したい書籍を追加します"
      formPatternType="RegistBook"
      cancelLabel="キャンセル"
      confirmLabel="登録"
      confirmButtonType="submit"
      confirmForm={formId}
      onCancel={() => onOpenChange(false)}
      confirmButtonProps={{ disabled: !trimmedTitle || isSubmitting }}
    >
      <form id={formId} onSubmit={handleSubmit}>
        <FieldItem
          className="w-full"
          labelProps={{ text: "書籍タイトル", showOptionalLabel: false }}
          instance={
            <Input
              id={`${formId}-title`}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="書籍名を入力"
              required
              disabled={isSubmitting}
              className="h-auto min-h-[44px] rounded-[6px] px-4 py-3 text-base leading-5"
            />
          }
        />
        {errorMessage ? (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {errorMessage}
          </p>
        ) : null}
      </form>
    </Dialog>
  );
}
