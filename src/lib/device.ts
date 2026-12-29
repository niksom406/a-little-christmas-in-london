"use client";

export type Quality = "high" | "low";

export function detectQuality(): Quality {
  if (typeof window === "undefined") return "high";
  const nav = navigator as Navigator & { deviceMemory?: number };
  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(nav.userAgent) || window.innerWidth < 768;
  const lowMem = (nav.deviceMemory ?? 8) <= 4;
  const fewCores = (nav.hardwareConcurrency ?? 8) <= 4;
  return mobile || lowMem || fewCores ? "low" : "high";
}

export function hasWebGL(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** A unique id. crypto.randomUUID is missing when the site is opened over plain http, e.g. on a phone on the same Wi-Fi. */
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
