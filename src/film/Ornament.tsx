import type { OrnamentKind } from "@/store/experience-store";

/** One ornament as a picture: 3D models rendered in the room's light (films/ornaments), or a visitor's photo as a polaroid. */
export function Ornament({ kind, photoUrl, className = "w-full" }: { kind: OrnamentKind; photoUrl?: string; className?: string }) {
  /* eslint-disable @next/next/no-img-element -- small sprites and local blobs */
  if (kind !== "photo") return <img src={`/ornaments/${kind}.webp`} alt="" draggable={false} className={`${className} aspect-square`} />;
  return (
    <div className={`relative ${className}`}>
      <div className="rotate-[-3deg] bg-gradient-to-br from-[#efe0c4] to-[#cfae83] p-[7%] pb-[20%] shadow-[0_3px_8px_rgba(0,0,0,0.55)]">
        {photoUrl ? <img src={photoUrl} alt="" draggable={false} className="aspect-square w-full object-cover" /> : <div className="aspect-square w-full bg-[#b9a688]" />}
      </div>
      <img src="/ornaments/bow.webp" alt="" draggable={false} className="absolute -top-[24%] left-1/2 w-[56%] max-w-none -translate-x-1/2" />
    </div>
  );
}
