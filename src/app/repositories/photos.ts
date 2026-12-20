import { openDB, type DBSchema } from "idb";

interface PhotoDB extends DBSchema {
  albums: { key: [string, string]; value: Blob[] };
}
export const DRAFT = "timer-draft";
export const MAX_PHOTOS = 10;
let connection: ReturnType<typeof openDB<PhotoDB>> | undefined;
function database() {
  return (connection ??= openDB<PhotoDB>("yomzoy-photos", 1, {
    upgrade(db) {
      db.createObjectStore("albums");
    },
  }));
}
export async function readAlbum(uid: string, id: string) {
  return (await (await database()).get("albums", [uid, id])) ?? [];
}
export async function writeAlbum(
  uid: string,
  id: string,
  photos: Blob[],
  fromDraft = false,
) {
  const tx = (await database()).transaction("albums", "readwrite");
  if (photos.length) await tx.store.put(photos, [uid, id]);
  else await tx.store.delete([uid, id]);
  if (fromDraft) await tx.store.delete([uid, DRAFT]);
  await tx.done;
  if (id !== DRAFT)
    window.dispatchEvent(new Event("photos:" + JSON.stringify([uid, id])));
}

export async function transferAlbums(uid: string, target?: string) {
  if (typeof indexedDB === "undefined" || uid === target) return;
  const tx = (await database()).transaction("albums", "readwrite");
  let cursor = await tx.store.openCursor(IDBKeyRange.bound([uid], [uid, []]));
  while (cursor) {
    const id = cursor.key[1];
    if (target) {
      const prior = await tx.store.get([target, id]);
      await tx.store.put(
        [...(prior ?? []), ...cursor.value].slice(0, MAX_PHOTOS),
        [target, id],
      );
    }
    await cursor.delete();
    cursor = await cursor.continue();
  }
  await tx.done;
}

export async function resizePhoto(file: File) {
  const bitmap = await createImageBitmap(file);
  try {
    const ratio = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("画像を処理できません");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("画像を変換できません"))),
        "image/jpeg",
        0.88,
      ),
    );
  } finally {
    bitmap.close();
  }
}
