import type { CSSProperties, ReactNode } from "react";

/** The cut-paper art of the Christmas card: stickers, bow, wax seal, stamp and fairy lights. All drawn here, no pictures. Movement is in globals.css. */

const RED = "#A92332";
const WINE = "#6F1020";
const GOLD = "#E8BD75";
const PINE = "#123C32";
const SNOW = "#F7F5F0";
export const STAR = "M0,-10 L2.6,-3.4 L9.5,-3.1 L4,1.2 L5.9,8.1 L0,4.2 L-5.9,8.1 L-4,1.2 L-9.5,-3.1 L-2.6,-3.4 Z";
export const HEART = "M0,8 C-13,-1 -9,-10 -4,-9 C-1.5,-8.6 0,-6 0,-4.6 C0,-6 1.5,-8.6 4,-9 C9,-10 13,-1 0,8 Z";
export const FLAKE = "M0,-10V10M-8.7,-5L8.7,5M-8.7,5L8.7,-5M-2.6,-8.4L0,-5.8L2.6,-8.4M-2.6,8.4L0,5.8L2.6,8.4M-8.6,-1.9L-5,-2.9L-6,-6.5M8.6,1.9L5,2.9L6,6.5M-8.6,1.9L-5,2.9L-6,6.5M8.6,-1.9L5,-2.9L6,-6.5";

/** The white edge scissors leave, and the shadow under it. Rendered once per card. */
export const Scissors = () => (
  <svg width="0" height="0" className="absolute" aria-hidden="true">
    <filter id="card-cut" x="-20%" y="-20%" width="140%" height="145%">
      <feMorphology in="SourceAlpha" operator="dilate" radius="2.4" result="wide" />
      <feFlood floodColor="#fffaf0" />
      <feComposite in2="wide" operator="in" result="edge" />
      <feMerge result="cut">
        <feMergeNode in="edge" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
      <feDropShadow in="cut" dx="0.8" dy="2" stdDeviation="1.5" floodColor="#3a1408" floodOpacity="0.42" />
    </filter>
    <radialGradient id="card-warm">
      <stop offset="0" stopColor="#fff6d8" />
      <stop offset="0.35" stopColor="#ffcf7a" stopOpacity="0.75" />
      <stop offset="1" stopColor="#ff9b45" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="card-wax" cx="0.36" cy="0.3" r="0.8">
      <stop offset="0" stopColor="#fdebbd" />
      <stop offset="0.35" stopColor={GOLD} />
      <stop offset="0.75" stopColor="#b98436" />
      <stop offset="1" stopColor="#7c5219" />
    </radialGradient>
    <linearGradient id="card-satin" x1="0" y1="0" x2="0.6" y2="1">
      <stop offset="0" stopColor="#d4485a" />
      <stop offset="0.45" stopColor={RED} />
      <stop offset="1" stopColor={WINE} />
    </linearGradient>
  </svg>
);

/** One sticker. `over` is drawn on top of the cut paper and may glow; keeping it apart means the paper is only painted once. */
export function Sticker({ children, over, view = "0 0 100 100", className = "", style }: { children: ReactNode; over?: ReactNode; view?: string; className?: string; style?: CSSProperties }) {
  return (
    <span className={`card-sticker ${className}`} style={style} aria-hidden="true">
      <svg viewBox={view} overflow="visible">
        <g filter="url(#card-cut)">{children}</g>
      </svg>
      {over && (
        <svg viewBox={view} overflow="visible" className="absolute inset-0">
          {over}
        </svg>
      )}
    </span>
  );
}

/** A four-pointed glint that shows for a moment every now and then. */
export const Glint = ({ x, y, wait }: { x: number; y: number; wait: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0,-11 Q0.8,-0.8 11,0 Q0.8,0.8 0,11 Q-0.8,0.8 -11,0 Q-0.8,-0.8 0,-11 Z" fill="#fffbe9" className="card-glint" style={{ animationDelay: `${wait}s` }} />
  </g>
);

export const Gingerbread = () => (
  <>
    <g stroke="#a9652f" strokeLinecap="round" fill="none">
      <path d="M25,52 L75,52" strokeWidth="17" />
      <path d="M43,66 L36,86 M57,66 L64,86" strokeWidth="18" />
    </g>
    <rect x="35" y="40" width="30" height="36" rx="11" fill="#a9652f" />
    <circle cx="50" cy="26" r="19" fill="#b87238" />
    <path d="M36,38 Q50,50 64,38" fill="none" stroke="#8d5124" strokeWidth="1.4" opacity="0.6" />
    <g fill="none" stroke={SNOW} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M24,46 l3,3 -3,3 3,3 -3,3 M76,46 l-3,3 3,3 -3,3 3,3" />
      <path d="M29,82 l4,-2 3,4 4,-2 3,3 M71,82 l-4,-2 -3,4 -4,-2 -3,3" />
      <path d="M42,31 Q50,39 58,31" />
      <path d="M36,16 Q42,9 50,11 Q58,9 64,16" />
    </g>
    <circle cx="43" cy="24" r="2.5" fill="#2b170c" />
    <circle cx="57" cy="24" r="2.5" fill="#2b170c" />
    <circle cx="37.5" cy="30" r="3" fill="#e08a7c" opacity="0.8" />
    <circle cx="62.5" cy="30" r="3" fill="#e08a7c" opacity="0.8" />
    <circle cx="50" cy="51" r="3" fill={RED} />
    <circle cx="50" cy="61" r="3" fill={PINE} />
  </>
);

export const Parcel = () => (
  <>
    <rect x="17" y="44" width="66" height="44" rx="3" fill={PINE} />
    <path d="M83,47 V85 a3,3 0 0 1 -3,3 H66 V44 Z" fill="#0c2b24" opacity="0.55" />
    <rect x="12" y="33" width="76" height="15" rx="3" fill="#1b5546" />
    <path d="M44,33 H56 V88 H44 Z" fill={GOLD} />
    <path d="M52,33 H56 V88 H52 Z" fill="#c9973f" />
    <path d="M50,33 C30,6 14,16 24,27 C30,33 42,33 50,33 Z" fill={GOLD} />
    <path d="M50,33 C70,6 86,16 76,27 C70,33 58,33 50,33 Z" fill="#dcae62" />
    <path d="M48,31 C37,18 28,19 30,25 M52,31 C63,18 72,19 70,25" fill="none" stroke="#a87a33" strokeWidth="1.8" />
    <circle cx="50" cy="31" r="5.5" fill={GOLD} stroke="#a87a33" />
    <g fill={GOLD} opacity="0.75">
      <circle cx="28" cy="60" r="1.8" />
      <circle cx="35" cy="76" r="1.8" />
      <circle cx="66" cy="62" r="1.8" />
      <circle cx="74" cy="77" r="1.8" />
    </g>
  </>
);

const CANE = "M39,90 V36 a15.5,15.5 0 0 1 31,0 V44";
export const Cane = () => (
  <>
    <path d={CANE} fill="none" stroke={SNOW} strokeWidth="15" strokeLinecap="round" />
    <path d={CANE} fill="none" stroke={RED} strokeWidth="15" strokeDasharray="8.5 9" strokeDashoffset="3" />
    <path d="M35,88 V36 a19.5,19.5 0 0 1 14,-18" fill="none" stroke="#fff" strokeWidth="2" opacity="0.5" strokeLinecap="round" />
    <path d="M39,62 C24,50 18,62 27,67 Q33,69 39,64 C54,50 60,62 51,67 Q45,69 39,64 Z" fill={PINE} />
    <circle cx="39" cy="63.5" r="4" fill={GOLD} />
  </>
);

export const Bauble = () => (
  <>
    <path d="M50,20 V8 q0,-5 5,-4" fill="none" stroke="#b98436" strokeWidth="2.2" strokeLinecap="round" />
    <rect x="42" y="17" width="16" height="10" rx="2.5" fill={GOLD} stroke="#a87a33" />
    <circle cx="50" cy="58" r="33" fill={RED} />
    <path d="M50,25 a33,33 0 0 1 0,66 a42,42 0 0 0 0,-66 Z" fill={WINE} opacity="0.6" />
    <path d="M17.6,52 Q50,66 82.4,52 L82.4,64 Q50,78 17.6,64 Z" fill={GOLD} />
    <g fill={WINE}>
      {[27, 38.5, 50, 61.5, 73].map((x, i) => (
        <path key={x} d={STAR} transform={`translate(${x} ${[62, 65, 66, 65, 62][i]}) scale(0.38)`} />
      ))}
    </g>
    <path d="M28,44 Q32,33 43,31" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.55" />
  </>
);

export const Robin = () => (
  <>
    <path d="M44,82 V94 M56,82 V94 M39,94 H48 M52,94 H61" stroke="#5a3c22" strokeWidth="2.6" strokeLinecap="round" fill="none" />
    <path d="M20,60 L4,72 L10,77 L30,72 Z" fill="#5c4027" />
    <ellipse cx="50" cy="56" rx="32" ry="30" fill="#8a6440" />
    <ellipse cx="55" cy="66" rx="22" ry="19" fill={SNOW} />
    <path d="M40,31 Q66,20 80,42 Q84,62 64,68 Q42,64 40,31 Z" fill="#c8432e" />
    <path d="M22,50 Q36,42 46,58 Q42,76 24,72 Q14,62 22,50 Z" fill="#6b4a2c" />
    <path d="M25,60 Q33,57 41,61 M25,66 Q32,64 38,67" stroke="#8a6440" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    <path d="M80,40 L92,45 L80,49 Z" fill="#e2a33f" />
    <circle cx="67" cy="38" r="3.8" fill="#1d120b" />
    <circle cx="68.3" cy="36.6" r="1.3" fill="#fff" />
    {/* its hat */}
    <path d="M36,28 Q42,4 72,12 Q78,18 68,24 Z" fill={RED} />
    <path d="M33,31 Q52,17 73,24" stroke={SNOW} strokeWidth="7" strokeLinecap="round" fill="none" />
    <circle cx="77" cy="15" r="5" fill={SNOW} />
  </>
);

const Tier = ({ y, w, h, fill }: { y: number; w: number; h: number; fill: string }) => {
  const s = w / 4;
  return <path d={`M50,${y} L${50 + w / 2},${y + h} ${`q${-s / 2},7 ${-s},0 `.repeat(4)} Z`} fill={fill} strokeLinejoin="round" stroke={fill} strokeWidth="2" />;
};
export const LittleTree = () => (
  <>
    <rect x="44" y="82" width="12" height="12" rx="1.5" fill="#6b4a2a" />
    <Tier y={44} w={70} h={36} fill={PINE} />
    <Tier y={28} w={56} h={32} fill="#1b5546" />
    <Tier y={13} w={40} h={27} fill="#246a55" />
    <path d={STAR} transform="translate(50 12) scale(0.95)" fill={GOLD} stroke="#b98436" strokeWidth="0.7" />
    {[[42, 34, 0], [56, 52, 1], [40, 57, 1], [32, 74, 0], [50, 72, 1], [66, 75, 0]].map(([x, y, red]) => (
      <circle key={`${x}${y}`} cx={x} cy={y} r="3" fill={red ? "#c9384a" : GOLD} />
    ))}
  </>
);

const LAMPS = [[45, 33], [57, 41], [36, 53], [52, 57], [66, 62], [29, 75], [45, 79], [62, 82], [76, 80], [24, 99], [40, 103], [57, 104], [74, 101], [82, 97]];
/** The big tree inside the card, 100 x 130, and its lights. */
export const BigTree = () => (
  <>
    <path d="M43,108 H57 L55,123 H45 Z" fill="#6b4a2a" />
    <path d="M36,121 H64 L61,130 H39 Z" fill={RED} />
    <Tier y={62} w={86} h={46} fill="#0f3329" />
    <Tier y={44} w={70} h={42} fill={PINE} />
    <Tier y={28} w={54} h={37} fill="#1b5546" />
    <Tier y={13} w={36} h={31} fill="#246a55" />
    <g fill="none" stroke={GOLD} strokeWidth="1.5" strokeDasharray="0.2 3" strokeLinecap="round">
      <path d="M38,42 Q52,52 64,46 M30,63 Q52,76 73,66 M22,86 Q52,100 82,88" />
    </g>
    {[[49, 47, 1], [40, 67, 0], [61, 72, 1], [34, 91, 1], [51, 95, 0], [69, 93, 1]].map(([x, y, red]) => (
      <g key={`${x}${y}`}>
        <circle cx={x} cy={y} r="3.8" fill={red ? "#c9384a" : GOLD} />
        <circle cx={x - 1.2} cy={y - 1.3} r="1" fill="#fff" opacity="0.7" />
      </g>
    ))}
    <path d={STAR} transform="translate(50 11) scale(1.15)" fill={GOLD} stroke="#b98436" strokeWidth="0.7" />
  </>
);
export const TreeLamps = () => (
  <>
    {LAMPS.map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r="5.5" fill="url(#card-warm)" className="card-lamp" style={{ animationDuration: "7.7s", animationDelay: `${(i * 5) % 14 * 0.55}s` }} />
    ))}
    <circle cx="50" cy="11" r="15" fill="url(#card-warm)" opacity="0.4" />
  </>
);

/** 100 x 108. Its snow is in `GlobeSnow`. */
export const Globe = () => (
  <>
    <circle cx="50" cy="44" r="38" fill="#24407a" />
    <circle cx="50" cy="44" r="38" fill="#a9c4ea" opacity="0.35" />
    <path d="M14.5,58 Q34,48 52,56 Q70,48 85.5,58 A38,38 0 0 1 14.5,58 Z" fill={SNOW} />
    <rect x="38" y="42" width="23" height="18" fill={RED} />
    <path d="M34,44 L49.5,29 L65,44 Z" fill={SNOW} />
    <rect x="54" y="29" width="5" height="9" fill="#7d3a2a" />
    <rect x="46.5" y="49" width="7" height="11" rx="3" fill={PINE} />
    <rect x="40.5" y="47" width="4.5" height="5" fill="#ffd792" />
    <rect x="55" y="47" width="4.5" height="5" fill="#ffd792" />
    <path d="M27,59 L20,59 L27,42 L34,59 Z M73,61 L66,61 L73,44 L80,61 Z" fill={PINE} />
    <path d="M22,30 Q28,16 42,12" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
    <path d="M22,78 H78 L85,98 H15 Z" fill={WINE} />
    <path d="M22,78 H78 L79.5,83 H20.5 Z" fill={GOLD} />
    <rect x="12" y="96" width="76" height="9" rx="3" fill={RED} />
    <path d={HEART} transform="translate(50 90.5) scale(0.5)" fill={GOLD} />
  </>
);
export const GlobeSnow = () => (
  <>
    {[[28, 0], [38, 1.4], [47, 0.5], [57, 2], [66, 0.9], [74, 2.6], [33, 2.9]].map(([x, wait]) => (
      <circle key={x} cx={x} cy="20" r="1.5" fill="#fff" className="card-globe-snow" style={{ animationDelay: `${3.2 + wait}s` }} />
    ))}
  </>
);

/** A postage stamp, 100 x 78, with a postmark across its corner. */
export function Stamp() {
  const bite = (dx: number, dy: number, n: number) => `l${dx * 1.6},${dy * 1.6} a1.7,1.7 0 0 0 ${dx * 3.4},${dy * 3.4} `.repeat(n);
  return (
    <>
      <path d={`M0,0 ${bite(1, 0, 20)} ${bite(0, 1, 15)} ${bite(-1, 0, 20)} Z`} fill={SNOW} />
      <rect x="6" y="6" width="88" height="63" fill={RED} />
      <rect x="8.5" y="8.5" width="83" height="58" fill="none" stroke={GOLD} strokeWidth="0.9" />
      <text textAnchor="middle" fill={GOLD} fontFamily='"Great Vibes", cursive' fontSize="25">
        <tspan x="48" y="34">Merry</tspan>
        <tspan x="50" y="56">Christmas</tspan>
      </text>
      {[[17, 18], [83, 18]].map(([x, y]) => (
        <path key={x} d={STAR} transform={`translate(${x} ${y}) scale(0.42)`} fill={GOLD} />
      ))}
      <g fill="none" stroke="#2c1a12" strokeWidth="1.1" opacity="0.38">
        <circle cx="92" cy="66" r="14" />
        <circle cx="92" cy="66" r="10" />
        <path d="M44,60 q5,-4 10,0 t10,0 t10,0 M44,66 q5,-4 10,0 t10,0 t10,0 M44,72 q5,-4 10,0 t10,0 t10,0" />
      </g>
    </>
  );
}

/** The satin bow. Its two loops loosen first (`.card-loop`). 200 x 130. */
export const Bow = () => (
  <svg viewBox="0 0 200 130" overflow="visible" className="card-bow" aria-hidden="true">
    <path d="M97,60 C88,86 74,108 60,124 L76,121 L84,131 C95,110 104,88 108,64 Z" fill={WINE} />
    <path d="M103,60 C112,86 126,108 140,124 L124,121 L116,131 C105,110 96,88 92,64 Z" fill="#8a1829" />
    <path d="M112,78 Q120,98 131,113" stroke="#d4485a" strokeWidth="2" fill="none" opacity="0.6" />
    {[1, -1].map((s) => (
      <g key={s} transform={`translate(100 60) scale(${s} 1)`}>
        <g className="card-loop">
          <path d="M0,0 C-24,-42 -76,-56 -90,-30 C-100,-6 -52,26 0,6 Z" fill="url(#card-satin)" />
          <path d="M-4,1 C-28,-20 -58,-30 -72,-20 C-78,-6 -44,10 -4,4 Z" fill="#5d0c1a" />
          <path d="M-14,-18 C-34,-42 -66,-48 -82,-32" fill="none" stroke="#f0a0a8" strokeWidth="2.4" strokeLinecap="round" opacity="0.6" />
          <path d="M-8,6 C-30,14 -52,12 -70,4" fill="none" stroke="#e07a86" strokeWidth="1.6" strokeLinecap="round" opacity="0.5" />
        </g>
      </g>
    ))}
    <rect x="86" y="46" width="28" height="29" rx="10" fill="url(#card-satin)" />
    <path d="M93,49 Q90,60 94,72 M103,48 Q106,60 102,73" stroke="#6F1020" strokeWidth="1.5" fill="none" opacity="0.7" />
    <path d="M92,52 Q98,48 106,51" stroke="#f4b3ba" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.65" />
  </svg>
);

const WAX = "M50,3 C60,1 66,8 75,10 C86,13 88,24 93,33 C99,43 95,51 96,61 C96,73 86,77 80,85 C72,95 61,93 51,96 C40,99 32,92 23,87 C12,82 11,71 6,62 C1,51 5,43 7,33 C9,22 18,18 26,11 C34,4 41,6 50,3 Z";
/** Gold wax with a heart pressed into it. Two halves, so that it can open. */
export const Seal = () => (
  <span className="card-seal" aria-hidden="true">
    <span className="card-seal-glow" />
    {["is-left", "is-right"].map((half) => (
      <svg key={half} viewBox="0 0 100 100" className={`card-half ${half}`}>
        <path d={WAX} fill="url(#card-wax)" />
        <path d={WAX} fill="none" stroke="#fff3cf" strokeWidth="1.6" opacity="0.55" transform="translate(1.6 2) scale(0.965)" />
        <circle cx="50" cy="50" r="32" fill="#c08c3d" />
        <circle cx="50" cy="50" r="32" fill="none" stroke="#7c5219" strokeWidth="2" opacity="0.7" />
        <path d="M22,62 A32,32 0 0 0 78,62" fill="none" stroke="#fdebbd" strokeWidth="2.2" opacity="0.85" />
        <path d={HEART} transform="translate(49 50) scale(2.15)" fill="#fdebbd" />
        <path d={HEART} transform="translate(51.4 53) scale(2.15)" fill="#7c5219" />
        <path d={HEART} transform="translate(50.2 51.5) scale(2.12)" fill="#d9a955" />
        <path d="M39,42 Q41,36 46,37" fill="none" stroke="#fff6db" strokeWidth="2" strokeLinecap="round" opacity="0.9" />
      </svg>
    ))}
  </span>
);

/** Warm bulbs on a wire along the top of the page; they brighten one after another. */
export function FairyLights() {
  const sag = (x: number) => 9 + 24 * Math.abs(Math.sin((Math.PI * x) / 133.4));
  const bulbs = Array.from({ length: 12 }, (_, i) => 17 + i * 33.3);
  return (
    <svg viewBox="0 0 400 62" className="card-wire" overflow="visible" aria-hidden="true">
      <path d={`M0,9 ${Array.from({ length: 81 }, (_, i) => `L${i * 5},${sag(i * 5).toFixed(1)}`).join(" ")}`} fill="none" stroke={PINE} strokeWidth="1.8" />
      {bulbs.map((x, i) => (
        <g key={x} transform={`translate(${x} ${sag(x)})`}>
          <rect x="-2.8" y="-1" width="5.6" height="6" rx="1.4" fill={PINE} />
          <path d="M0,18 C-6,13 -5,5 0,4.5 C5,5 6,13 0,18 Z" fill={i % 3 === 1 ? "#d8505f" : "#ffd27f"} stroke="#b98436" strokeWidth="0.5" />
          <circle cy="11" r="15" fill="url(#card-warm)" className="card-lamp" style={{ animationDuration: `${bulbs.length * 0.75}s`, animationDelay: `${i * 0.75}s` }} />
        </g>
      ))}
    </svg>
  );
}

/** What the little frame shows until a photograph is chosen: a cottage in the snow. */
export const Cottage = () => (
  <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className="min-h-0 w-full flex-1" aria-hidden="true">
    <rect width="100" height="100" fill="#1d3160" />
    <rect y="45" width="100" height="55" fill="#51679d" opacity="0.6" />
    <circle cx="76" cy="21" r="8" fill={GOLD} />
    <g fill="#fff">
      {[[12, 14], [27, 27], [41, 11], [55, 24], [90, 40], [9, 42], [62, 8]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="1" />
      ))}
    </g>
    <path d="M0,70 Q25,52 52,66 T100,60 V100 H0 Z" fill="#cfd9ee" />
    <path d="M14,72 L22,44 L30,72 Z M80,70 L87,46 L94,70 Z" fill={PINE} />
    <rect x="37" y="52" width="29" height="24" fill="#8d3a2a" />
    <path d="M32,55 L51.5,36 L71,55 Z" fill={SNOW} />
    <rect x="47.5" y="62" width="8" height="14" rx="4" fill={PINE} />
    <rect x="40" y="59" width="5" height="6" fill="#ffd792" />
    <rect x="58" y="59" width="5" height="6" fill="#ffd792" />
    <path d="M0,82 Q30,70 60,79 T100,76 V100 H0 Z" fill={SNOW} />
  </svg>
);
