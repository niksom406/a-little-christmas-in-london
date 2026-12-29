"use client";

import type { ReactNode } from "react";
import { usePhotos, type Photo } from "./photo-store";

/** A styled native file picker. Photos stay on this device (see photo-store). */
export function AddPhotos({ className, children, onAdded }: { className: string; children: ReactNode; onAdded?: (p: Photo[]) => void }) {
  const add = usePhotos((s) => s.add);
  return (
    <label className={`${className} cursor-pointer focus-within:ring-2 focus-within:ring-[#F4D9A0]`}>
      {children}
      <input
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        onChange={async (e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = ""; // so the same photo can be chosen again
          if (files.length) onAdded?.(await add(files));
        }}
      />
    </label>
  );
}
