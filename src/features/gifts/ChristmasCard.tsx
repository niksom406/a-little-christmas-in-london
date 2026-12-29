"use client";

import "@fontsource/great-vibes";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useIsPresent } from "motion/react";
import { useDialog } from "@/components/PaperDialog";
import { christmasConfig } from "@/config/christmas-config";
import { audio } from "@/lib/audio";
import { prefersReducedMotion } from "@/lib/device";
import { rng } from "@/lib/materials";
import { Bauble, BigTree, Bow, Cane, Cottage, FLAKE, FairyLights, Gingerbread, Glint, Globe, GlobeSnow, HEART, LittleTree, Parcel, Robin, STAR, Scissors, Seal, Stamp, Sticker, TreeLamps } from "./card-art";

const { card } = christmasConfig;

/**
 * The keepsake from the gold present, in the reader's hands, with the live room dimmed behind it. Real text on two real panels:
 * the ribbon falls, the seal opens, and the cover turns on its spine. All of that is CSS, set off by `data-open` (globals.css,
 * "the Christmas card"; times in docs/DIRECTION.md). Wide screens show both inside pages; a phone shows one, with a button for
 * the other. Wrap in <AnimatePresence>.
 */
export function ChristmasCard({ onClose }: { onClose: () => void }) {
  const calm = useState(prefersReducedMotion)[0];
  const [turned, setTurned] = useState(false);
  const [side, setSide] = useState<"left" | "right">("right"); // which page a phone shows
  const here = useIsPresent();
  const open = turned && (here || calm); // it folds shut again on its way out
  const text = useRef<HTMLDivElement>(null);
  const cues = useRef<number[]>([]);
  const cue = (ms: number, ...sound: Parameters<typeof audio.play>) => cues.current.push(window.setTimeout(() => audio.play(...sound), ms));
  const hush = () => cues.current.forEach(window.clearTimeout);
  useEffect(() => hush, []);
  const close = () => {
    if (!here) return;
    hush();
    audio.play(turned ? "rustle" : "swish", 0.7);
    onClose();
  };
  const sheet = useDialog(close);
  const turn = () => {
    if (turned || !here) return;
    setTurned(true);
    if (calm) return audio.play("rustle", 0.7);
    audio.play("ribbon", 0.8);
    cue(850, "pop", 0.45);
    cue(1350, "rustle", 0.7);
    cue(2200, "sparkle", 0.5);
  };
  // the "Open card" button has just turned away: the message takes the focus, so the arrow keys scroll it
  useEffect(() => {
    if (turned) text.current?.focus({ preventScroll: true });
  }, [turned]);

  return (
    <motion.div
      ref={sheet}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={card.title}
      className="card-room fixed inset-0 z-50 flex flex-col items-center overflow-hidden text-[#3b2a1a] outline-none"
      data-open={open}
      data-side={side}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.45, delay: turned && !calm ? 0.65 : 0 } }}
      transition={{ duration: 0.6 }}
    >
      <Scissors />
      <Motes />
      <div className="card-stage flex w-full flex-1 items-center justify-center">
        <span className="card-halo" aria-hidden="true" />
        <Spiral />
        <motion.div
          className="card-book"
          initial={calm ? false : { y: "38%", scale: 0.25, rotateX: 38, rotateZ: -9 }}
          animate={{ y: 0, scale: 1, rotateX: 0, rotateZ: 0 }}
          transition={{ type: "spring", damping: 18, stiffness: 70 }}
        >
          {/* inside, right: the message */}
          <div className="card-page card-right" inert={!open}>
            <Paper className="card-flakes" />
            <span className="card-ring card-trim" aria-hidden="true" />
            <div ref={text} tabIndex={0} role="region" aria-label="The message" className="card-text">
              <p className="my-auto whitespace-pre-line">{card.message.trim()}</p>
              <p className="card-signed">
                <span className="whitespace-pre-line">{card.signature.trim()}</span>
                <span className="wax-seal card-mark" aria-hidden="true">
                  ★
                </span>
              </p>
            </div>
            <span className="card-warmth" aria-hidden="true" />
          </div>
          <div className="card-cover">
            {/* the front */}
            <div className="card-page card-front" inert={open} onClick={turn}>
              <Paper className="card-stars" />
              <span className="card-ribbon" aria-hidden="true" />
              <div className="card-clasp">
                <Bow />
                <Seal />
              </div>
              <div className="card-label">
                <span className="card-ring card-trim" aria-hidden="true" />
                <h2 className="card-title">{card.title}</h2>
                <p className="card-line">{card.coverLine}</p>
              </div>
              <button className="card-open">Open card</button>
              <Sticker className="at-gingerbread">
                <Gingerbread />
              </Sticker>
              <Sticker className="at-parcel" over={<Glint x={80} y={24} wait={4} />}>
                <Parcel />
              </Sticker>
              <Sticker className="at-cane">
                <Cane />
              </Sticker>
              <Sticker className="at-bauble" over={<Glint x={31} y={36} wait={1.5} />}>
                <Bauble />
              </Sticker>
              <Sticker className="at-robin">
                <Robin />
              </Sticker>
              <Sticker className="at-tree" over={<Glint x={50} y={12} wait={6.5} />}>
                <LittleTree />
              </Sticker>
              <span className="card-sweep" aria-hidden="true" />
            </div>
            {/* inside, left: the scrapbook page */}
            <div className="card-page card-left">
              <Paper />
              <FairyLights />
              <div className="card-collage">
                <figure className="card-photo">
                  <i aria-hidden="true" />
                  {/* eslint-disable-next-line @next/next/no-img-element -- a local file named in the config */}
                  {card.photo ? <img src={card.photo.src} alt={card.photo.caption || "A photograph"} className="min-h-0 w-full flex-1 object-cover" /> : <Cottage />}
                  <figcaption>{card.photo?.caption}</figcaption>
                </figure>
                <Sticker className="in-stamp" view="0 0 100 78">
                  <Stamp />
                </Sticker>
                <Sticker className="in-tree" view="0 0 100 130" over={<TreeLamps />}>
                  <BigTree />
                </Sticker>
                <Sticker className="in-globe" view="0 0 100 108" over={<GlobeSnow />}>
                  <Globe />
                </Sticker>
                <Sticker className="in-gingerbread">
                  <Gingerbread />
                </Sticker>
                <Sticker className="in-cane">
                  <Cane />
                </Sticker>
                <Sticker className="in-heart" view="-14 -14 28 28">
                  <path d={HEART} fill="#A92332" />
                  <path d="M-7,-3 Q-7,-6 -4,-6.4" fill="none" stroke="#f0a0a8" strokeWidth="1.4" strokeLinecap="round" />
                </Sticker>
                {[[59, 32, 6], [4, 52, 5], [36, 90, 6], [91, 37, 4.5], [50, 60, 4]].map(([x, y, w], i) => (
                  <Sticker key={i} className="in-star" view="-12 -12 24 24" style={{ left: `${x}%`, top: `${y}%`, width: `${w}%` }} over={<g transform="scale(0.55)"><Glint x={5} y={-5} wait={i * 1.9 + 3} /></g>}>
                    <path d={STAR} fill="#E8BD75" stroke="#b98436" strokeWidth="0.6" />
                  </Sticker>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
        <Confetti />
      </div>
      <div className="relative z-10 mb-[max(18px,env(safe-area-inset-bottom))] flex shrink-0 gap-2">
        {turned && (
          <button className={`${BAR} min-[720px]:!hidden`} onClick={() => setSide(side === "right" ? "left" : "right")}>
            {side === "right" ? "See the pictures" : "Read the message"}
          </button>
        )}
        <button className={BAR} onClick={close}>
          Close card
        </button>
      </div>
    </motion.div>
  );
}

const BAR = "xmas-chip-sm !min-h-11 !border-[#F4D9A0]/60 bg-[#0e1529]/80 !px-5 font-serif !text-[17px] whitespace-nowrap";

/** Velvet, gold foil on it, and a sheet of cream paper on that: the foil is the edge that still shows. */
const Paper = ({ className = "" }: { className?: string }) => (
  <>
    <span className="card-ring card-velvet" aria-hidden="true" />
    <span className="card-ring card-foil" aria-hidden="true" />
    <span className={`card-sheet ${className}`} aria-hidden="true" />
  </>
);

/** A little snow and gold dust between the card and the room. */
export function Motes({ n = 26, seed = 1225 }: { n?: number; seed?: number }) {
  const motes = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: n }, (_, i) => ({
      gold: i % 3 === 0,
      style: { left: `${r() * 100}%`, width: 2 + r() * 4, animationDuration: `${11 + r() * 12}s`, animationDelay: `${-r() * 23}s`, opacity: 0.35 + r() * 0.5 },
    }));
  }, [n, seed]);
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      {motes.map((m, i) => (
        <span key={i} className={`card-mote ${m.gold ? "bg-[#F4D9A0] shadow-[0_0_8px_#E8BD75]" : "bg-[#F7F5F0]"}`} style={m.style} />
      ))}
    </div>
  );
}

/** Gold sparks that wind up round the card as it arrives, once. */
const Spiral = () => (
  <div className="card-spiral" aria-hidden="true">
    {Array.from({ length: 16 }, (_, i) => (
      <span key={i} style={{ animationDelay: `${0.15 + i * 0.09}s` }}>
        <i style={{ animationDelay: `${0.15 + i * 0.09}s` }} />
      </span>
    ))}
  </div>
);

/** Stars, snowflakes and hearts that drift out of the fold as it opens, once. */
function Confetti() {
  const bits = useMemo(() => {
    const r = rng(214);
    return Array.from({ length: 27 }, (_, i) => {
      const a = -Math.PI / 2 + (r() - 0.5) * 3.6;
      const far = 0.35 + r() * 0.65;
      return {
        kind: i % 3,
        style: {
          width: 9 + r() * 10,
          animationDelay: `${2.15 + r() * 0.8}s`,
          animationDuration: `${2.6 + r() * 1.4}s`,
          "--x": `${(Math.cos(a) * far * 46).toFixed(1)}vmin`,
          "--y": `${(Math.sin(a) * far * 40).toFixed(1)}vmin`,
          "--turn": `${Math.round((r() - 0.5) * 320)}deg`,
        } as React.CSSProperties,
      };
    });
  }, []);
  return (
    <div className="card-confetti" aria-hidden="true">
      {bits.map((b, i) => (
        <svg key={i} viewBox="-11 -11 22 22" style={b.style}>
          {b.kind === 1 ? <path d={FLAKE} stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" /> : <path d={b.kind ? HEART : STAR} fill={b.kind ? "#c9384a" : "#F4D9A0"} />}
        </svg>
      ))}
    </div>
  );
}
