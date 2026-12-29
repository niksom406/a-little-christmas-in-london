"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { START_PURSE, STALLS, TIP, purchase, stallsVisited, type Purse } from "@/worlds/ChristmasMarket/goods";
import type { Market } from "@/worlds/ChristmasMarket/Market";
import { useExperience } from "./experience-store";

/** Whoever is speaking to the visitor just now. */
export type Speaker = { keeper: number } | { kind: "visitor" | "skater" | "singer" | "rider" };
/** What the visitor is doing: arriving, walking (or skating), at a counter, or on one of the rides. */
export type MarketMode = "arrive" | "walk" | "stall" | "carousel" | "train" | "seat";
export type Ride = "carousel" | "train" | "skate";
export interface MarketSnapshot {
  mode: MarketMode;
  skating: boolean;
  /** Which counter you are at, and which product you are holding. */
  stall: number | null;
  product: string | null;
  /** The attraction or stall within reach, by id. */
  near: string | null;
  /** What the pointer is on, as words. */
  hover: string | null;
}
export const MARKET_START: MarketSnapshot = { mode: "arrive", skating: false, stall: null, product: null, near: null, hover: null };

interface MarketState extends MarketSnapshot, Purse {
  engine: Market | null;
  says: Speaker | null;
  /** Rides finished at least once. */
  rides: Ride[];
  /** Buys one. False when there are not enough coins. */
  buy: (id: string) => boolean;
  /** A ride is over: pays its coins. */
  rode: (r: Ride) => void;
  forget: () => void;
}

export const useMarket = create<MarketState>()(
  persist(
    (set, get) => ({
      ...MARKET_START,
      ...START_PURSE,
      engine: null,
      says: null,
      rides: [],
      buy: (id) => {
        const after = purchase(get(), id);
        if (!after) return false;
        set(after);
        if (stallsVisited(after.bag) === STALLS.length) useExperience.getState().complete("market");
        return true;
      },
      rode: (r) => {
        const rides = get().rides.includes(r) ? get().rides : [...get().rides, r];
        set({ rides, coins: get().coins + TIP });
        if (rides.length === 3) useExperience.getState().complete("fairground");
      },
      forget: () => set({ ...START_PURSE, rides: [] }),
    }),
    { name: "christmas-in-london:market", version: 1, partialize: ({ coins, bag, rides }) => ({ coins, bag, rides }) }
  )
);
