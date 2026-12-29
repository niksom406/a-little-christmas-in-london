"use client";

/**
 * Audio engine.
 * - If a file path is set in christmasConfig.audio, it is played: effects with Howler, music as a stream.
 * - Otherwise a procedural (Web Audio) sound is synthesised, so the experience
 *   is never silent and ships with no unlicensed assets.
 * Nothing plays until `unlock()` is called from a user gesture.
 */
import { Howl, Howler } from "howler";
import { christmasConfig } from "@/config/christmas-config";

type Sfx =
  | "bell" | "ornament" | "sparkle" | "whoosh" | "pop" | "crackle"
  | "rustle" | "ribbon" | "thud" | "swish" | "flare" | "jingle" | "step" | "whistle" | "coin" | "glide";

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private songs: HTMLAudioElement | null = null;
  private rest = 0; // the songs stop once they have faded out
  private musicTimer: number | null = null;
  private musicPlaying = false;
  private howls: Partial<Record<Sfx, Howl>> = {};
  private level = 1;
  private air: { gain: GainNode; timer: number; stop: () => void } | null = null;
  private sfxOn = true;
  get sfxEnabled() {
    return this.sfxOn;
  }
  set sfxEnabled(on: boolean) {
    this.sfxOn = on;
    if (this.air) this.air.gain.gain.setTargetAtTime(on ? 1 : 0, this.ctx!.currentTime, 0.3);
  }

  unlock() {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.6;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.0;
      this.musicGain.connect(this.master);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.9;
      this.sfxGain.connect(this.master);

      const a = christmasConfig.audio;
      if (a.bell) this.howls.bell = new Howl({ src: [a.bell] });
      if (a.ornament) this.howls.ornament = new Howl({ src: [a.ornament] });
      if (a.fireplace) this.howls.crackle = new Howl({ src: [a.fireplace] });
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  setVolume(v: number) {
    if (this.master) this.master.gain.value = v;
    Howler.volume(v);
  }

  // ───────────── SFX ─────────────
  play(name: Sfx, level = 1) {
    if (!this.sfxEnabled || !this.ctx || !this.sfxGain) return;
    const howl = this.howls[name];
    if (howl) {
      howl.volume(level, howl.play());
      return;
    }
    this.level = level;
    const t = this.ctx.currentTime;
    switch (name) {
      case "bell":
        this.bell(t, 880, 1.6, 0.35);
        this.bell(t + 0.02, 1320, 1.2, 0.15);
        break;
      case "ornament":
        this.bell(t, 1760, 0.5, 0.18);
        this.bell(t + 0.05, 2637, 0.4, 0.08);
        break;
      case "sparkle":
        [0, 0.07, 0.14, 0.21, 0.28].forEach((d, i) => this.bell(t + d, 1568 * Math.pow(1.122, i), 0.6, 0.08));
        break;
      case "pop":
        this.bell(t, 520, 0.2, 0.2);
        break;
      case "whoosh":
        this.noise(t, 1.2, 0.18, 400, 2400);
        break;
      case "crackle":
        for (let i = 0; i < 6; i++) this.noise(t + Math.random() * 0.4, 0.04, 0.12, 1500, 5000);
        break;
      case "rustle":
        [0, 0.09, 0.2, 0.34].forEach((d, i) => this.noise(t + d, 0.1, 0.16 - i * 0.03, 1800, 6000));
        break;
      case "ribbon":
        this.noise(t, 0.55, 0.13, 900, 3800);
        break;
      case "swish":
        this.noise(t, 0.32, 0.1, 500, 1800);
        break;
      case "flare":
        this.noise(t, 0.45, 0.22, 260, 1500);
        break;
      case "jingle":
        [0, 0.06, 0.13, 0.19, 0.27, 0.36].forEach((d, i) => this.bell(t + d, [3136, 3520, 2960, 3729, 3322, 3520][i], 0.25, 0.06));
        break;
      case "thud":
        this.thud(t);
        break;
      case "step": // snow: a soft press, then the crunch
        this.noise(t, 0.09, 0.05, 300, 900);
        this.noise(t + 0.04, 0.1, 0.045, 1600, 4200);
        break;
      case "coin":
        [0, 0.08, 0.19].forEach((d, i) => this.bell(t + d, [2093, 2794, 3520][i], 0.35, 0.12));
        break;
      case "glide": // a blade across ice
        this.noise(t, 0.6, 0.07, 2600, 6200);
        break;
      case "whistle":
        [0, 0.55].forEach((d, i) => [587, 740, 880].forEach((f) => this.toot(t + d, f, i ? 0.9 : 0.35)));
        break;
    }
  }

  /** Music steps back for a moment, so the payoff is the loudest thing. */
  duck(seconds: number) {
    if (!this.ctx || !this.musicGain || !this.musicPlaying) return;
    const g = this.musicGain.gain;
    const t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(0.12, t, 0.1);
    g.setTargetAtTime(0.5, t + seconds, 0.5);
  }

  private choir: { gain: GainNode; until: number } | null = null;
  private verse = 0;
  /** A verse of an old carol, in two voices and a bell. All three are long out of copyright. Follows the sound-effects switch. */
  carol() {
    const ctx = this.ctx;
    if (!ctx || !this.sfxGain || !this.sfxOn || (this.choir && this.choir.until > ctx.currentTime)) return;
    // [semitones above the key note, beats]
    const songs: [number, number, [number, number][]][] = [
      [349.2, 0.4, [[7, 1.5], [5, 0.5], [4, 1], [2, 1], [0, 1], [2, 1], [4, 1], [0, 1], [2, 0.5], [4, 0.5], [5, 0.5], [2, 0.5], [4, 1.5], [2, 0.5], [0, 1], [-1, 1], [0, 2]]], // Deck the Halls
      [349.2, 0.36, [[4, 1], [4, 1], [4, 2], [4, 1], [4, 1], [4, 2], [4, 1], [7, 1], [0, 1.5], [2, 0.5], [4, 4], [5, 1], [5, 1], [5, 1.5], [5, 0.5], [5, 1], [4, 1], [4, 1], [4, 0.5], [4, 0.5], [7, 1], [7, 1], [5, 1], [2, 1], [0, 3]]], // Jingle Bells
      [261.6, 0.4, [[7, 1], [12, 1], [12, 0.5], [14, 0.5], [12, 0.5], [11, 0.5], [9, 1], [9, 1], [9, 1], [14, 1], [14, 0.5], [16, 0.5], [14, 0.5], [12, 0.5], [11, 1], [7, 1], [7, 1], [16, 1], [16, 0.5], [17, 0.5], [16, 0.5], [14, 0.5], [12, 1], [9, 1], [7, 0.5], [7, 0.5], [9, 1], [14, 1], [11, 1], [12, 2]]], // We Wish You a Merry Christmas
    ];
    const [key, beat, notes] = songs[this.verse++ % songs.length];
    const gain = ctx.createGain();
    gain.connect(this.sfxGain);
    let t = ctx.currentTime + 0.15;
    for (const [n, len] of notes) {
      const dur = len * beat;
      const f = key * 2 ** (n / 12);
      for (const [m, k, type] of [[1, 0.075, "triangle"], [0.5, 0.05, "triangle"], [2, 0.018, "sine"]] as const) {
        const [o, v] = [ctx.createOscillator(), ctx.createOscillator()];
        const [g, vg] = [ctx.createGain(), ctx.createGain()];
        o.type = type;
        o.frequency.value = f * m;
        v.frequency.value = 5.2;
        vg.gain.value = f * m * 0.006;
        v.connect(vg).connect(o.frequency);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(k, t + 0.06);
        g.gain.setValueAtTime(k, t + dur * 0.75);
        g.gain.linearRampToValueAtTime(0, t + dur * 0.98);
        o.connect(g).connect(gain);
        o.start(t);
        o.stop(t + dur);
        v.start(t);
        v.stop(t + dur);
      }
      t += dur;
    }
    this.choir = { gain, until: t };
    this.duck(t - ctx.currentTime);
  }

  /** Out of doors: a low wind that comes and goes, and now and then a bell far away. Follows the sound-effects switch. */
  ambience(on: boolean) {
    const ctx = this.ctx;
    if (!on) {
      this.choir?.gain.disconnect();
      this.choir = null;
      if (!this.air || !ctx) return;
      const { gain, timer, stop } = this.air;
      window.clearInterval(timer);
      this.air = null;
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
      window.setTimeout(stop, 2000);
      return;
    }
    if (this.air || !ctx || !this.sfxGain) return;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.setTargetAtTime(this.sfxOn ? 1 : 0, ctx.currentTime, 1.5);
    gain.connect(this.sfxGain);
    const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const low = ctx.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 340;
    const wind = ctx.createGain();
    wind.gain.value = 0.045;
    const swell = ctx.createOscillator();
    swell.frequency.value = 0.07;
    const depth = ctx.createGain();
    depth.gain.value = 0.025;
    swell.connect(depth).connect(wind.gain);
    src.connect(low).connect(wind).connect(gain);
    src.start();
    swell.start();
    const timer = window.setInterval(() => {
      if (document.hidden || Math.random() > 0.5) return;
      this.level = 0.1;
      this.bell(ctx.currentTime, [523, 587, 659][Math.floor(Math.random() * 3)], 2.6, 0.3);
    }, 9000);
    const stop = () => {
      src.stop();
      swell.stop();
      gain.disconnect();
    };
    this.air = { gain, timer, stop };
  }

  private toot(t: number, freq: number, dur: number) {
    const ctx = this.ctx!;
    const [o, g] = [ctx.createOscillator(), ctx.createGain()];
    o.type = "triangle";
    o.frequency.setValueAtTime(freq * 0.94, t);
    o.frequency.linearRampToValueAtTime(freq, t + 0.08);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.045 * this.level, t + 0.05);
    g.gain.setValueAtTime(0.045 * this.level, t + dur * 0.7);
    g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g).connect(this.sfxGain!);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  /** A soft, low landing. */
  private thud(t: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(52, t + 0.09);
    g.gain.setValueAtTime(0.5 * this.level, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    o.connect(g).connect(this.sfxGain!);
    o.start(t);
    o.stop(t + 0.3);
    this.noise(t, 0.08, 0.1, 200, 700);
  }

  private bell(t: number, freq: number, dur: number, gain: number) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain * this.level, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(this.sfxGain!);
    // inharmonic partials give a bell-like timbre
    [1, 2.76, 5.4].forEach((m, i) => {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = freq * m;
      const pg = ctx.createGain();
      pg.gain.value = [1, 0.35, 0.12][i];
      o.connect(pg).connect(g);
      o.start(t);
      o.stop(t + dur);
    });
  }

  private noise(t: number, dur: number, gain: number, lo: number, hi: number) {
    const ctx = this.ctx!;
    const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.setValueAtTime(lo, t);
    f.frequency.exponentialRampToValueAtTime(hi, t + dur * 0.5);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain * this.level, t + dur * 0.3);
    g.gain.linearRampToValueAtTime(0, t + dur);
    src.connect(f).connect(g).connect(this.sfxGain!);
    src.start(t);
  }

  // ───────────── MUSIC ─────────────
  startMusic() {
    if (!this.ctx || this.musicPlaying) return;
    this.musicPlaying = true;
    window.clearTimeout(this.rest);
    this.musicGain!.gain.cancelScheduledValues(this.ctx.currentTime);
    this.musicGain!.gain.setTargetAtTime(0.5, this.ctx.currentTime, 0.8);
    const file = christmasConfig.audio.music;
    if (!file) return this.scheduleMusicBox();
    if (!this.songs) {
      // streamed: half an hour of songs, decoded whole as an effect is, would fill 500 MB of memory
      this.songs = new Audio(file);
      this.songs.loop = true;
      this.ctx.createMediaElementSource(this.songs).connect(this.musicGain!);
      // no songs from a tab or a phone that nobody is looking at
      document.addEventListener("visibilitychange", () => (document.hidden ? this.songs!.pause() : this.sing()));
    }
    this.sing();
  }

  /** Goes on with the songs where they stopped. A browser that wants another press first gets it from the next click. */
  private sing() {
    if (!this.songs || !this.musicPlaying || document.hidden) return;
    void this.ctx!.resume();
    this.songs.play().catch(() => window.addEventListener("click", () => this.sing(), { once: true, capture: true }));
  }

  stopMusic() {
    this.musicPlaying = false;
    window.clearTimeout(this.rest);
    this.rest = window.setTimeout(() => this.songs?.pause(), 1000);
    if (this.musicTimer) window.clearTimeout(this.musicTimer);
    this.musicTimer = null;
    if (this.ctx && this.musicGain) {
      this.musicGain.gain.cancelScheduledValues(this.ctx.currentTime); // a pending duck must not bring it back
      this.musicGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
    }
  }

  /** An original, gentle music-box loop in D major (procedural placeholder). */
  private scheduleMusicBox() {
    const ctx = this.ctx!;
    const beat = 0.42;
    // scale degrees in D major, -1 = rest
    const D = [293.66, 329.63, 369.99, 392.0, 440.0, 493.88, 554.37, 587.33, 659.25, 739.99];
    const melody = [4, 7, 6, 4, 5, 3, -1, 2, 4, 3, 1, 2, 0, -1, -1, -1, 4, 7, 8, 7, 6, 4, -1, 5, 6, 5, 3, 4, 2, -1, -1, -1];
    const bass = [0, 3, 1, 4, 0, 3, 4, 0];
    const start = ctx.currentTime + 0.1;
    melody.forEach((n, i) => {
      if (n < 0) return;
      this.musicNote(start + i * beat, D[n] * 2, 1.4, 0.07);
    });
    bass.forEach((n, i) => {
      const t = start + i * beat * 4;
      this.musicNote(t, D[n] / 2, beat * 4, 0.05);
      this.musicNote(t + beat * 2, D[(n + 2) % D.length] / 2, beat * 2, 0.03);
    });
    const loopMs = melody.length * beat * 1000;
    this.musicTimer = window.setTimeout(() => {
      if (this.musicPlaying) this.scheduleMusicBox();
    }, loopMs - 100);
  }

  private musicNote(t: number, freq: number, dur: number, gain: number) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(this.musicGain!);
    [1, 2, 3.01].forEach((m, i) => {
      const o = ctx.createOscillator();
      o.type = i === 0 ? "triangle" : "sine";
      o.frequency.value = freq * m;
      const pg = ctx.createGain();
      pg.gain.value = [1, 0.25, 0.08][i];
      o.connect(pg).connect(g);
      o.start(t);
      o.stop(t + dur + 0.05);
    });
  }
}

export const audio = new AudioEngine();
