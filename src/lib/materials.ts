import * as THREE from "three";

/** Deterministic PRNG so procedural scenes look identical on every visit. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An HDR colour (>1) for emissive bulbs so they bloom. */
export function glow(hex: string, intensity = 3) {
  return new THREE.Color(hex).multiplyScalar(intensity);
}

let woodTex: THREE.CanvasTexture | null = null;
/** Procedural wooden floorboards (no image asset needed). */
export function woodFloorTexture() {
  if (woodTex || typeof document === "undefined") return woodTex;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d")!;
  const r = rng(7);
  const plankH = 64;
  for (let y = 0; y < 512; y += plankH) {
    let x = -Math.floor(r() * 300);
    while (x < 512) {
      const w = 220 + r() * 220;
      const base = 70 + r() * 25;
      g.fillStyle = `hsl(${24 + r() * 6}, ${45 + r() * 10}%, ${base / 4.2}%)`;
      g.fillRect(x, y, w, plankH);
      g.globalAlpha = 0.12;
      for (let i = 0; i < 14; i++) {
        g.strokeStyle = r() > 0.5 ? "#000" : "#d9a46b";
        g.beginPath();
        const yy = y + r() * plankH;
        g.moveTo(x, yy);
        g.bezierCurveTo(x + w * 0.3, yy + (r() - 0.5) * 8, x + w * 0.6, yy + (r() - 0.5) * 8, x + w, yy);
        g.stroke();
      }
      g.globalAlpha = 1;
      g.fillStyle = "rgba(0,0,0,0.55)";
      g.fillRect(x, y, 2, plankH);
      x += w;
    }
    g.fillStyle = "rgba(0,0,0,0.6)";
    g.fillRect(0, y, 512, 2);
  }
  woodTex = new THREE.CanvasTexture(c);
  woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
  woodTex.repeat.set(4, 4);
  woodTex.colorSpace = THREE.SRGBColorSpace;
  woodTex.anisotropy = 8;
  return woodTex;
}

/** Vertical gradient sky dome material (ignores fog). */
export function skyMaterial(top: string, horizon: string, glowColor = "#3a3550") {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: new THREE.Color(top) },
      uHorizon: { value: new THREE.Color(horizon) },
      uGlow: { value: new THREE.Color(glowColor) },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 uTop, uHorizon, uGlow; varying vec3 vDir;
      void main(){
        float h = clamp(vDir.y, -0.2, 1.0);
        vec3 c = mix(uHorizon, uTop, smoothstep(-0.05, 0.55, h));
        c += uGlow * pow(1.0 - abs(h), 6.0) * 0.6; // city glow on the horizon
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
}

let radial: THREE.CanvasTexture | null = null;
/** Soft round falloff, for glows, dust and pools of light. */
export function radialTexture() {
  if (radial) return radial;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  q.addColorStop(0, "rgba(255,255,255,1)");
  q.addColorStop(0.35, "rgba(255,255,255,0.45)");
  q.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = q;
  g.fillRect(0, 0, 128, 128);
  return (radial = new THREE.CanvasTexture(c));
}

function tile(size: number, draw: (g: CanvasRenderingContext2D) => void, repeat = 1) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function star(g: CanvasRenderingContext2D, x: number, y: number, r: number, points = 5, inner = 0.42) {
  g.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const k = i % 2 ? r * inner : r;
    g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  g.closePath();
  g.fill();
}

export function flake(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  g.lineWidth = r * 0.16;
  g.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    g.save();
    g.translate(x, y);
    g.rotate((i * Math.PI) / 3);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -r);
    g.moveTo(0, -r * 0.6);
    g.lineTo(r * 0.24, -r * 0.84);
    g.moveTo(0, -r * 0.6);
    g.lineTo(-r * 0.24, -r * 0.84);
    g.stroke();
    g.restore();
  }
}

/** Printed wrapping paper, a different design per present. */
export function wrapTexture(id: string, base: string, accent: string) {
  return tile(512, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 512, 512);
    g.fillStyle = g.strokeStyle = accent;
    const spots = [0, 1, 2, 3].flatMap((r) => [0, 1, 2, 3].map((k) => [64 + k * 128 + (r % 2 ? 64 : 0), 64 + r * 128, r + k] as const));
    const wrapped = (fn: (x: number, y: number, i: number) => void) => spots.forEach(([x, y, i]) => [x, x - 512].forEach((X) => fn(X, y, i)));
    switch (id) {
      case "red":
        g.globalAlpha = 0.85;
        wrapped((x, y, i) => star(g, x, y, i % 2 ? 24 : 13));
        break;
      case "blue":
        g.globalAlpha = 0.8;
        wrapped((x, y, i) => flake(g, x, y, i % 2 ? 34 : 20));
        break;
      case "gold":
        g.globalAlpha = 0.55;
        for (let x = 0; x < 512; x += 64) g.fillRect(x, 0, 10, 512), g.fillRect(x + 18, 0, 3, 512);
        break;
      case "silver":
        g.globalAlpha = 0.4;
        g.lineWidth = 5;
        for (let i = -4; i < 9; i++) {
          g.beginPath();
          g.moveTo(i * 128, 0);
          g.lineTo(i * 128 + 512, 512);
          g.moveTo(i * 128, 512);
          g.lineTo(i * 128 + 512, 0);
          g.stroke();
        }
        break;
      default:
        g.globalAlpha = 0.9;
        wrapped((x, y, i) => star(g, x, y, i % 3 ? 7 : 20, 4, 0.22));
    }
  });
}

/** Knitted stocking wool with a woven-in pattern. */
export function knitTexture(base: string, pattern: "plain" | "stripes" | "snowflakes" | "tartan") {
  return tile(
    256,
    (g) => {
      g.fillStyle = base;
      g.fillRect(0, 0, 256, 256);
      const cream = "#f3ead8";
      if (pattern === "stripes") {
        g.fillStyle = cream;
        for (let y = 16; y < 256; y += 64) g.fillRect(0, y, 256, 26);
      } else if (pattern === "snowflakes") {
        g.strokeStyle = cream;
        for (const [x, y, r] of [[64, 64, 36], [192, 192, 36], [192, 64, 14], [64, 192, 14]]) flake(g, x, y, r);
      } else if (pattern === "tartan") {
        for (const [c, o, w] of [["#0d2b22", 20, 44], ["#e8bd75", 92, 7], ["#f3ead8", 150, 12], ["#0d2b22", 196, 26]] as const) {
          g.globalAlpha = 0.5;
          g.fillStyle = c;
          g.fillRect(o, 0, w, 256);
          g.fillRect(0, o, 256, w);
        }
        g.globalAlpha = 1;
      }
      // rows of little V stitches
      g.lineWidth = 2;
      for (let y = 0; y < 256; y += 12.8)
        for (let x = 0; x < 256; x += 12.8) {
          g.strokeStyle = "rgba(0,0,0,0.2)";
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + 6.4, y + 9);
          g.lineTo(x + 12.8, y);
          g.stroke();
          g.strokeStyle = "rgba(255,255,255,0.1)";
          g.beginPath();
          g.moveTo(x, y + 3);
          g.lineTo(x + 6.4, y + 12);
          g.stroke();
        }
    },
    2.4
  );
}

/** A round woven rug: border bands, a ring of flakes and a central star. */
export function rugTexture() {
  return tile(1024, (g) => {
    const ring = (r: number, color: string) => {
      g.fillStyle = color;
      g.beginPath();
      g.arc(512, 512, r, 0, 7);
      g.fill();
    };
    ring(512, "#e3d3b3");
    ring(496, "#5e1620");
    ring(440, "#d8b06a");
    ring(430, "#1d4a3a");
    ring(346, "#d8b06a");
    ring(336, "#7e1d27");
    g.strokeStyle = "#ead9b6";
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      flake(g, 512 + Math.cos(a) * 388, 512 + Math.sin(a) * 388, 30);
    }
    g.fillStyle = "#c9973f";
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      star(g, 512 + Math.cos(a) * 468, 512 + Math.sin(a) * 468, 11, 4, 0.4);
    }
    g.fillStyle = "#d8b06a";
    star(g, 512, 512, 210, 8, 0.5);
    g.fillStyle = "#5e1620";
    star(g, 512, 512, 150, 8, 0.5);
    g.strokeStyle = "#ead9b6";
    flake(g, 512, 512, 84);
    // the weave
    const r = rng(4);
    for (let y = 0; y < 1024; y += 3) {
      g.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.09})`;
      g.fillRect(0, y, 1024, 1);
    }
  });
}

/** The painting over the sofa: the Thames, a clock tower and a large moon. */
export function paintingTexture() {
  return tile(1024, (g) => {
    const r = rng(19);
    const sky = g.createLinearGradient(0, 0, 0, 660);
    sky.addColorStop(0, "#111c3c");
    sky.addColorStop(1, "#7a5f7c");
    g.fillStyle = sky;
    g.fillRect(0, 0, 1024, 1024);
    g.fillStyle = "#f6e6bd";
    g.beginPath();
    g.arc(700, 240, 74, 0, 7);
    g.fill();
    for (let i = 0; i < 60; i++) {
      g.globalAlpha = 0.3 + r() * 0.6;
      g.fillRect(r() * 1024, r() * 420, 3, 4);
    }
    g.globalAlpha = 1;
    g.fillStyle = "#1a2143";
    for (let x = -20; x < 1024; ) {
      const w = 46 + r() * 70;
      const h = 90 + r() * 150;
      g.fillRect(x, 660 - h, w, h);
      x += w;
    }
    g.fillRect(300, 270, 74, 390);
    g.beginPath();
    g.moveTo(290, 275);
    g.lineTo(337, 130);
    g.lineTo(384, 275);
    g.fill();
    g.fillStyle = "#f6d28c";
    g.beginPath();
    g.arc(337, 325, 27, 0, 7);
    g.fill();
    for (let i = 0; i < 70; i++) g.fillRect(r() * 1024, 520 + r() * 125, 8, 12);
    const water = g.createLinearGradient(0, 660, 0, 1024);
    water.addColorStop(0, "#4b466c");
    water.addColorStop(1, "#101a36");
    g.fillStyle = water;
    g.fillRect(0, 660, 1024, 364);
    // moon and city lights broken up on the river
    for (let i = 0; i < 170; i++) {
      const y = 670 + r() * 340;
      const spread = (y - 640) * 0.35;
      const x = i % 2 ? 700 + (r() - 0.5) * spread : r() * 1024;
      g.fillStyle = `rgba(246,214,150,${0.15 + r() * 0.4})`;
      g.fillRect(x, y, 16 + r() * 40, 4);
    }
  });
}
