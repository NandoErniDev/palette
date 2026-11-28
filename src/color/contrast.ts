import { hexToRgb, type RGB } from "./convert";

export interface ContrastResult {
  label: "AAA" | "AA" | "AA Large" | "Fail";
  passesAAA: boolean;
  passesAA: boolean;
  passesAALarge: boolean;
}

export type Ink = "#000000" | "#ffffff";

/** WCAG 2.2 relative luminance for an sRGB colour. */
export function relativeLuminance(color: string | RGB): number {
  const rgb = typeof color === "string" ? hexToRgb(color) : color;
  const linear = (channel: number) => {
    const c = Math.min(255, Math.max(0, channel)) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(rgb.r) + 0.7152 * linear(rgb.g) + 0.0722 * linear(rgb.b);
}

/** WCAG 2.2 contrast ratio, unrounded (1–21). Order does not matter. */
export function contrastRatio(a: string | RGB, b: string | RGB): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

export function roundRatio(ratio: number): number {
  return Math.round(ratio * 100) / 100;
}

/** Formats a ratio the way WCAG checkers usually do, e.g. `4.54:1`. */
export function formatRatio(ratio: number): string {
  return `${roundRatio(ratio).toFixed(2)}:1`;
}

export function rateContrast(ratio: number): ContrastResult {
  return {
    label: ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : ratio >= 3 ? "AA Large" : "Fail",
    passesAAA: ratio >= 7,
    passesAA: ratio >= 4.5,
    passesAALarge: ratio >= 3,
  };
}

/** Black or white, whichever is more legible on `background`. */
export function bestInk(background: string): Ink {
  return contrastRatio(background, "#000000") >= contrastRatio(background, "#ffffff")
    ? "#000000"
    : "#ffffff";
}

/** Contrast ratio of `bestInk(background)` against `background`. */
export function bestInkRatio(background: string): number {
  return contrastRatio(background, bestInk(background));
}
