import { clamp, formatHsl, formatRgb, hexToHsl, hexToRgb, hslToHex, mix } from "./convert";

export const MIN_COLORS = 2;
export const MAX_COLORS = 8;

export type RandomSource = () => number;

export function randomColor(random: RandomSource = Math.random): string {
  const h = Math.floor(random() * 360);
  const s = 42 + Math.floor(random() * 46);
  const l = 32 + Math.floor(random() * 44);
  return hslToHex({ h, s, l });
}

function distinctColor(existing: string[], random: RandomSource): string {
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const candidate = randomColor(random);
    if (!existing.includes(candidate)) return candidate;
  }
  return randomColor(random);
}

export function generatePalette(count: number, random: RandomSource = Math.random): string[] {
  const size = clamp(Math.round(count), MIN_COLORS, MAX_COLORS);
  const colors: string[] = [];
  while (colors.length < size) {
    colors.push(distinctColor(colors, random));
  }
  return colors;
}

/**
 * Regenerates a palette while keeping locked colours exactly where they are.
 * Locked slots are never touched; unlocked slots get fresh, distinct colours.
 */
export function regenerateWithLocks(
  colors: string[],
  locked: boolean[],
  random: RandomSource = Math.random,
): string[] {
  const next = [...colors];
  for (let index = 0; index < next.length; index += 1) {
    if (locked[index]) continue;
    next[index] = distinctColor(next, random);
  }
  return next;
}

/**
 * Applies a harmony palette to the slots, again preserving locked colours.
 * Unlocked slots take their colour from the harmony at the same position.
 */
export function applyHarmonyWithLocks(
  colors: string[],
  locked: boolean[],
  harmony: string[],
): string[] {
  return colors.map((color, index) =>
    locked[index] ? color : harmony[index % harmony.length],
  );
}

/**
 * Five lighter and five darker steps of a colour, nearest first. Blending in
 * sRGB keeps every step distinct even when the colour sits at the very edge of
 * the lightness range, where HSL offsets would all clamp to the same value.
 */
export function variations(hex: string): { lighter: string[]; darker: string[] } {
  const steps = [0.14, 0.27, 0.4, 0.54, 0.68];
  return {
    lighter: steps.map((amount) => mix(hex, "#ffffff", amount)),
    darker: steps.map((amount) => mix(hex, "#000000", amount)),
  };
}

export function moveColor(colors: string[], from: number, to: number): string[] {
  if (from === to || from < 0 || to < 0 || from >= colors.length || to >= colors.length) {
    return colors;
  }
  const next = [...colors];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

export function toCssVariables(colors: string[], prefix = "color"): string {
  const lines = colors.map((hex, index) => `  --${prefix}-${index + 1}: ${hex};`);
  return `:root {\n${lines.join("\n")}\n}`;
}

export function toJson(colors: string[], name = "palette"): string {
  const payload = {
    name,
    colors: colors.map((hex, index) => {
      const rgb = hexToRgb(hex);
      return {
        name: `color-${index + 1}`,
        hex,
        rgb: formatRgb(rgb),
        hsl: formatHsl(hexToHsl(hex)),
      };
    }),
  };
  return JSON.stringify(payload, null, 2);
}

export type GradientType = "linear" | "radial";

export function gradientCss(colors: string[], type: GradientType = "linear", angle = 135): string {
  const stops = colors.join(", ");
  return type === "linear"
    ? `linear-gradient(${Math.round(angle)}deg, ${stops})`
    : `radial-gradient(circle at 50% 50%, ${stops})`;
}

/** A safe slug used for downloaded file names. */
export function exportSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "palette"
  );
}
