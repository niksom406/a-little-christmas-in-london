"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { AVATARS, type AvatarId } from "@/worlds/MiniatureLondon/avatar/builds";
import { useLondon } from "@/store/london-store";

/** Who walks through London. Kept on this device only. */
export const useAvatar = create<{ who: AvatarId | null; choose: (who: AvatarId) => void }>()(
  persist(
    (set) => ({
      who: null,
      choose: (who) => {
        set({ who });
        useLondon.getState().engine?.be(who);
      },
    }),
    {
      name: "christmas-in-london:avatar",
      version: 1,
      partialize: ({ who }) => ({ who }),
      merge: (kept, now) => ({ ...now, who: AVATARS.find((a) => a === (kept as { who?: unknown } | undefined)?.who) ?? null }),
    }
  )
);
