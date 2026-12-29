"use client";

import { newId } from "@/lib/device";
import { create } from "zustand";
import { openDB, type DBSchema } from "idb";
import { christmasConfig } from "@/config/christmas-config";
import { useFilm } from "@/film/film-store";
import { useExperience } from "@/store/experience-store";

export type PhotoStyle = "bauble" | "polaroid" | "frame";

interface StoredPhoto {
  id: string;
  blob: Blob;
  caption: string;
  style: PhotoStyle;
  createdAt: number;
}
export type Photo = Omit<StoredPhoto, "blob"> & { url: string };

interface PhotoDB extends DBSchema {
  photos: { key: string; value: StoredPhoto };
}

/** Photographs live only in this browser's IndexedDB. Nothing is ever uploaded. */
const db = () =>
  openDB<PhotoDB>("christmas-in-london", 1, {
    upgrade: (d) => void d.createObjectStore("photos", { keyPath: "id" }),
  });

const MAX_SIDE = 1200;

/** Shrinks a photo so a phone can hold dozens; the browser applies the camera's rotation. */
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("encode failed"))), "image/jpeg", 0.88));
}

interface PhotoState {
  photos: Photo[];
  notice: string | null; // something the visitor should know about their last upload
  viewing: string | null; // photo open in the viewer
  load: () => Promise<void>;
  add: (files: Iterable<File>) => Promise<Photo[]>;
  update: (id: string, patch: Partial<Pick<Photo, "caption" | "style">>) => void;
  remove: (id: string) => void;
  view: (id: string | null) => void;
}

let loading: Promise<void> | null = null;

export const usePhotos = create<PhotoState>((set, get) => ({
  photos: [],
  notice: null,
  viewing: null,

  load: () =>
    (loading ??= (async () => {
      try {
        const rows = await (await db()).getAll("photos");
        rows.sort((a, b) => a.createdAt - b.createdAt);
        set({ photos: rows.map(({ blob, ...p }) => ({ ...p, url: URL.createObjectURL(blob) })) });
      } catch {
        // private windows can block IndexedDB; uploads then last for this visit only, and add() says so
      }
    })()),

  add: async (files) => {
    await get().load();
    const added: Photo[] = [];
    const unreadable: string[] = [];
    let unsaved = false;
    for (const file of files) {
      let blob: Blob;
      try {
        blob = await shrink(file);
      } catch {
        unreadable.push(file.name);
        continue;
      }
      const meta = {
        id: newId(),
        caption: christmasConfig.photoCaptions[file.name] ?? "",
        style: (["bauble", "polaroid", "frame"] as const)[get().photos.length % 3],
        createdAt: Date.now(),
      };
      try {
        await (await db()).put("photos", { ...meta, blob });
      } catch {
        unsaved = true;
      }
      const photo = { ...meta, url: URL.createObjectURL(blob) };
      added.push(photo);
      set({ photos: [...get().photos, photo] });
    }
    set({
      notice: unreadable.length
        ? `This browser can’t open ${unreadable.join(", ")}. Try a JPG or PNG.`
        : unsaved
        ? "This browser won’t store photos, so they’ll be gone when you close the page."
        : null,
    });
    return added;
  },

  update: (id, patch) => {
    set({ photos: get().photos.map((p) => (p.id === id ? { ...p, ...patch } : p)) });
    void (async () => {
      const d = await db();
      const row = await d.get("photos", id);
      if (row) await d.put("photos", { ...row, ...patch });
    })().catch(() => set({ notice: "That change couldn’t be saved on this device." }));
  },

  remove: (id) => {
    const gone = get().photos.find((p) => p.id === id);
    set({ photos: get().photos.filter((p) => p.id !== id), viewing: null });
    useExperience.getState().removePhotoOrnaments(id);
    useFilm.getState().removePhoto(id);
    if (gone) URL.revokeObjectURL(gone.url);
    void db()
      .then((d) => d.delete("photos", id))
      .catch(() => set({ notice: "That photo couldn’t be deleted from this device. Please try again." }));
  },

  view: (viewing) => set({ viewing }),
}));
