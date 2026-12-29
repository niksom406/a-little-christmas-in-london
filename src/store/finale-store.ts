"use client";

import { create } from "zustand";
import type { Finale } from "@/worlds/Finale/Finale";
import type { BeatId } from "@/worlds/Finale/timeline";

/** Which part of the ending is playing. Nothing is saved here. */
export const useFinale = create<{ engine: Finale | null; beat: BeatId | null }>(() => ({ engine: null, beat: null }));
