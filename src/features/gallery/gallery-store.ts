"use client";

import { create } from "zustand";
import type { Gallery } from "@/worlds/Interiors/Gallery";

/** What the gallery's room and its controls tell each other. */
interface GalleryState {
  engine: Gallery | null;
  /** The picture being looked at, counted through all of them; null is the whole room. */
  at: number | null;
  /** Under the pointer: a picture, null for an empty frame, undefined for nothing. */
  hover: number | null | undefined;
  /** An empty frame was pressed this many times. */
  asked: number;
}
export const useGallery = create<GalleryState>(() => ({ engine: null, at: null, hover: undefined, asked: 0 }));
