import { useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Camera, Images, Plus, X } from "./ui/reading-icons";
import { Dialog, DialogContent, DialogTitle } from "./ui/dialog";
import {
  DRAFT,
  MAX_PHOTOS,
  readAlbum,
  resizePhoto,
  writeAlbum,
} from "../repositories/photos";
import { useAuth } from "../auth/AuthContext";

export function useAlbum(id: string | null) {
  const uid = useAuth().user?.uid ?? "anon";
  const key = JSON.stringify([uid, id]);
  const [album, setAlbum] = useState({ key: "", photos: [] as Blob[] });
  const [version, refresh] = useState(0);
  useEffect(() => {
    const listener = () => refresh((v) => v + 1);
    const event = "photos:" + key;
    window.addEventListener(event, listener);
    return () => window.removeEventListener(event, listener);
  }, [key]);
  const [processing, setProcessing] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    if (!id) {
      setAlbum({ key, photos: [] });
      return;
    }
    readAlbum(uid, id)
      .then((photos) => {
        if (!cancelled) setAlbum({ key, photos });
      })
      .catch(() => {
        if (!cancelled) {
          setAlbum({ key, photos: [] });
          setFailed(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [uid, id, key, version]);
  const photos = album.key === key ? album.photos : [];
  async function change(next: Blob[]) {
    if (id === DRAFT) await writeAlbum(uid, DRAFT, next);
    setAlbum({ key, photos: next });
  }
  async function edit(task: () => Promise<Blob[]>) {
    setProcessing(true);
    try {
      await change(await task());
    } catch {
      toast.error("写真を処理できません。形式や端末の空き容量をご確認ください");
    } finally {
      setProcessing(false);
    }
  }
  return {
    uid,
    photos,
    failed,
    busy: processing || album.key !== key,
    edit,
    clear: () => setAlbum({ key, photos: [] }),
  };
}
function Photo({ blob }: { blob: Blob }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return url ? (
    <img
      src={url}
      className="h-full w-full rounded-[inherit] object-cover"
      alt="記録の写真"
    />
  ) : null;
}
export function PhotoGrid({
  photos,
  album,
  disabled,
}: {
  photos: Blob[];
  album?: ReturnType<typeof useAlbum>;
  disabled?: boolean;
}) {
  const [index, setIndex] = useState<number | null>(null);
  const [choose, setChoose] = useState(false);
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  function pick(el: HTMLInputElement) {
    const files = Array.from(el.files ?? []);
    el.value = "";
    if (!files.length || !album) return;
    setChoose(false);
    if (files.length + photos.length > MAX_PHOTOS) {
      toast.error("写真は合計10枚まで選択できます");
      return;
    }
    void album.edit(async () => {
      const next = [...photos];
      for (const file of files) next.push(await resizePhoto(file));
      return next;
    });
  }
  if (album?.failed)
    return <p className="text-xs">この端末の写真を読み込めません</p>;
  if (!album && !photos.length) return null;
  return (
    <fieldset disabled={disabled || album?.busy} className="min-w-0">
      <div
        className={album ? "grid grid-cols-3 gap-[18px] pr-1.5 pt-2" : "flex"}
      >
        {(album ? photos : photos.slice(0, 1)).map((photo, i) => (
          <div
            key={i}
            className={
              album
                ? "relative aspect-square rounded-[10px]"
                : "relative size-[72px] rounded-[9px]"
            }
          >
            <button
              type="button"
              className="block size-full rounded-[inherit]"
              onClick={() => setIndex(i)}
              aria-label={`写真${i + 1}を拡大`}
            >
              <Photo blob={photo} />
              {!album && photos.length > 1 && (
                <span className="absolute bottom-1 right-1 flex items-center gap-1 rounded-full bg-[#223347db] px-2 py-1 text-xs font-normal text-white">
                  <Images size={14} />
                  {photos.length}枚
                </span>
              )}
            </button>
            {album && (
              <button
                type="button"
                aria-label={`写真${i + 1}を削除`}
                className="absolute -top-1.5 -right-1.5 rounded-full border-2 border-white bg-[#435265] p-[3px] text-white"
                onClick={() =>
                  album.edit(async () => photos.filter((_, j) => i !== j))
                }
              >
                <X size={14} />
              </button>
            )}
          </div>
        ))}
        {album && photos.length > 0 && photos.length < MAX_PHOTOS && (
          <button
            type="button"
            className="flex aspect-square flex-col items-center justify-center gap-2 rounded-[10px] bg-[#e0e5ec] text-xs font-medium text-[#52799d] shadow-[var(--shadow-neumorphism-sm)]"
            onClick={() => setChoose(!choose)}
          >
            <Plus size={22} />
            写真を追加
          </button>
        )}
      </div>
      {album && (
        <>
          <input
            hidden
            ref={camera}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => pick(e.currentTarget)}
          />
          <input
            hidden
            ref={gallery}
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => pick(e.currentTarget)}
          />
          {(!photos.length || choose) && (
            <div className="flex flex-wrap gap-x-7 text-[#476f93]">
              <button
                type="button"
                className="inline-flex h-11 items-center gap-1.5 text-xs font-medium"
                onClick={() => camera.current?.click()}
              >
                <Camera size={20} />
                撮影する
              </button>
              <button
                type="button"
                className="inline-flex h-11 items-center gap-1.5 text-xs font-medium"
                onClick={() => gallery.current?.click()}
              >
                <Images size={20} />
                アルバムから選択
              </button>
            </div>
          )}
          {photos.length > 0 && (
            <p className="mt-2 text-xs text-[#525f72]">
              この端末のみ（{photos.length}
              /10枚）・サイトデータの消去で写真も削除されます
            </p>
          )}
        </>
      )}
      <Dialog
        open={index !== null}
        onOpenChange={(open) => {
          if (!open) setIndex(null);
        }}
      >
        <DialogContent className="max-h-[95dvh] overflow-auto">
          <DialogTitle>
            写真 {(index ?? 0) + 1} / {photos.length}
          </DialogTitle>
          {index !== null && photos[index] && (
            <div className="[&_img]:max-h-[70dvh] [&_img]:object-contain">
              <Photo blob={photos[index]} />
            </div>
          )}
          {photos.length > 1 && (
            <div className="flex justify-between">
              <button
                type="button"
                onClick={() =>
                  setIndex(((index ?? 0) + photos.length - 1) % photos.length)
                }
              >
                前の写真
              </button>
              <button
                type="button"
                onClick={() => setIndex(((index ?? 0) + 1) % photos.length)}
              >
                次の写真
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </fieldset>
  );
}
