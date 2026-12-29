"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { SLOTS, type Vec3 } from "@/features/ornaments/tree-geometry";

export type SceneId =
  | "intro"
  | "livingRoom"
  | "winterWonderland"
  | "winterVillage"
  | "christmasMarket"
  | "london"
  | "selfie"
  | "gallery"
  | "finale";

export type OrnamentKind = "red" | "gold" | "silver" | "snowflake" | "glass" | "candy" | "bell" | "star" | "present" | "bow" | "pinecone" | "photo";

export interface PlacedOrnament {
  id: string;
  kind: OrnamentKind;
  pos: Vec3; // where its hook sits, in tree space
  rot: number; // turn around its hook
  photo?: string; // photo id, for kind "photo"
}

export type TreatKind = "candy" | "orange" | "bear" | "present";
export type StockingPattern = "plain" | "stripes" | "snowflakes" | "tartan";
export interface Stocking {
  name: string;
  color: string;
  pattern: StockingPattern;
  treats: TreatKind[];
}
/** A stocking counts as finished once it has a name and this many treats. */
export const TREATS_GOAL = 2;
export const stockingDone = (s?: Stocking | null) => !!s && s.name.trim() !== "" && s.treats.length >= TREATS_GOAL;

/** Every world, by the name in `?world=`. The site opens over Little London. */
export const WORLDS: Record<string, SceneId> = { home: "livingRoom", village: "winterVillage", market: "christmasMarket", london: "london", studio: "selfie", gallery: "gallery", finale: "finale" };

export type ActivityId =
  | "tree"
  | "stockings"
  | "presents"
  | "baking"
  | "hotChocolate"
  | "letter"
  | "snowman"
  | "snowGlobe"
  | "village"
  | "train"
  | "market"
  | "fairground"
  | "lightUpLondon"
  | "selfie"
  | "gallery";

interface ExperienceState {
  // navigation (not persisted)
  scene: SceneId;
  transitioning: boolean;
  /** The picture cannot be drawn any more: a world failed to load, or the device took the graphics away. */
  broken: boolean;
  goTo: (scene: SceneId) => void;
  setTransitioning: (v: boolean) => void;

  // settings
  musicOn: boolean;
  sfxOn: boolean;
  volume: number;
  audioUnlocked: boolean;
  toggleMusic: () => void;
  toggleSfx: () => void;
  setVolume: (v: number) => void;
  setAudioUnlocked: () => void;

  // progress
  hasEntered: boolean;
  setEntered: () => void;
  completed: ActivityId[];
  complete: (id: ActivityId) => void;
  stars: string[];
  collectStar: (id: string) => void;
  openedGifts: string[];
  openGift: (id: string) => void;

  // tree
  ornaments: PlacedOrnament[];
  starPlaced: boolean;
  lightsOn: boolean;
  placeOrnament: (o: PlacedOrnament) => void;
  removeOrnament: (id: string) => void;
  removePhotoOrnaments: (photo: string) => void;
  setStar: (v: boolean) => void;
  setLights: (v: boolean) => void;
  ribbon: string | null;
  setRibbon: (color: string | null) => void;
  resetTree: () => void;

  // stockings, by hook
  stockings: Record<number, Stocking>;
  setStocking: (hook: number, patch: Partial<Stocking>) => void;

  // ui
  journalOpen: boolean;
  setJournalOpen: (v: boolean) => void;
  hintsOn: boolean;
  toggleHints: () => void;
  prompt: string | null;
  setPrompt: (p: string | null) => void;

  resetAll: () => void;
}

export const useExperience = create<ExperienceState>()(
  persist(
    (set, get) => ({
      scene: "london",
      transitioning: false,
      broken: false,
      goTo: (scene) => set({ scene }),
      setTransitioning: (transitioning) => set({ transitioning }),

      musicOn: true,
      sfxOn: true,
      volume: 0.6,
      audioUnlocked: false,
      toggleMusic: () => set({ musicOn: !get().musicOn }),
      toggleSfx: () => set({ sfxOn: !get().sfxOn }),
      setVolume: (volume) => set({ volume }),
      setAudioUnlocked: () => set({ audioUnlocked: true }),

      hasEntered: false,
      setEntered: () => set({ hasEntered: true }),
      completed: [],
      complete: (id) => {
        if (!get().completed.includes(id)) set({ completed: [...get().completed, id] });
      },
      stars: [],
      collectStar: (id) => {
        if (!get().stars.includes(id)) set({ stars: [...get().stars, id] });
      },
      openedGifts: [],
      openGift: (id) => {
        if (!get().openedGifts.includes(id)) set({ openedGifts: [...get().openedGifts, id] });
      },

      ornaments: [],
      starPlaced: false,
      lightsOn: false,
      placeOrnament: (o) =>
        set({ ornaments: [...get().ornaments.filter((x) => x.id !== o.id), o] }),
      removeOrnament: (id) => set({ ornaments: get().ornaments.filter((x) => x.id !== id) }),
      removePhotoOrnaments: (photo) => set({ ornaments: get().ornaments.filter((x) => x.photo !== photo) }),
      setStar: (starPlaced) => set({ starPlaced }),
      setLights: (lightsOn) => set({ lightsOn }),
      ribbon: null,
      setRibbon: (ribbon) => set({ ribbon }),
      resetTree: () => set({ ornaments: [], starPlaced: false, lightsOn: false, ribbon: null }),

      stockings: {},
      setStocking: (hook, patch) =>
        set({ stockings: { ...get().stockings, [hook]: { ...get().stockings[hook], ...patch } } }),

      journalOpen: false,
      setJournalOpen: (journalOpen) => set({ journalOpen }),
      hintsOn: true,
      toggleHints: () => set({ hintsOn: !get().hintsOn }),
      prompt: null,
      setPrompt: (prompt) => set({ prompt }),

      resetAll: () =>
        set({
          hasEntered: false,
          completed: [],
          stars: [],
          openedGifts: [],
          ornaments: [],
          starPlaced: false,
          lightsOn: false,
          ribbon: null,
          stockings: {},
          // back to the beginning: the city from above
          transitioning: get().scene !== "london",
          scene: "london",
        }),
    }),
    {
      name: "christmas-in-london:v1",
      storage: createJSONStorage(() => localStorage),
      // Navigation and transient UI state are deliberately not persisted.
      partialize: (s) => ({
        musicOn: s.musicOn,
        sfxOn: s.sfxOn,
        volume: s.volume,
        hasEntered: s.hasEntered,
        completed: s.completed,
        stars: s.stars,
        openedGifts: s.openedGifts,
        ornaments: s.ornaments,
        starPlaced: s.starPlaced,
        lightsOn: s.lightsOn,
        ribbon: s.ribbon,
        stockings: s.stockings,
      }),
      // v0 stored a branch-slot number per ornament; v1 stores a free position
      version: 1,
      migrate: (saved, version) => {
        const s = saved as ExperienceState;
        if (version > 0) return s;
        const old = (s.ornaments ?? []) as unknown as { slot: number; kind: OrnamentKind }[];
        return {
          ...s,
          ornaments: old.flatMap((o) => (SLOTS[o.slot] ? [{ id: `slot-${o.slot}`, kind: o.kind, pos: SLOTS[o.slot], rot: 0 }] : [])),
        };
      },
    }
  )
);
