import { clamp, hexToHsl, hslToHex, normalizeHue } from "./convert";

export type HarmonyMode = "complementary" | "analogous" | "triadic" | "split" | "monochromatic";

export interface HarmonyOption {
  id: HarmonyMode;
  label: string;
  description: string;
}

export const HARMONY_OPTIONS: HarmonyOption[] = [
  {
    id: "complementary",
    label: "Complementary",
    description: "Opposite hues on the wheel. High tension, strong accents.",
  },
  {
    id: "analogous",
    label: "Analogous",
    description: "Neighbouring hues. Calm, coherent, easy to read.",
  },
  {
    id: "triadic",
    label: "Triadic",
    description: "Three hues 120° apart. Balanced and vivid.",
  },
  {
    id: "split",
    label: "Split complementary",
    description: "One hue plus the two beside its opposite. Softer contrast.",
  },
  {
    id: "monochromatic",
    label: "Monochromatic",
    description: "One hue, many lightness steps. Quiet and precise.",
  },
];

/** Base hue offsets, in degrees, for each non-monochromatic scheme. */
const HUE_OFFSETS: Record<Exclude<HarmonyMode, "monochromatic">, number[]> = {
  complementary: [0, 180],
  analogous: [0, 15, -15, 30, -30],
  triadic: [0, 120, 240],
  split: [0, 150, 210],
};

/** Lightness steps used when a scheme has fewer hues than palette slots. */
const LIGHTNESS_STEPS = [12, -8, 16, -14, 4, 8, -4, 20];
const SATURATION_STEPS = [0, -8, 6, -4, 2, -10, 8, 0];

export function harmonyHues(baseHue: number, mode: HarmonyMode): number[] {
  const hue = normalizeHue(baseHue);
  if (mode === "monochromatic") return [0, 0, 0, 0, 0].map(() => hue);
  const offsets = HUE_OFFSETS[mode];
  return [0, 1, 2, 3, 4].map((slot) => normalizeHue(hue + offsets[slot % offsets.length]));
}

/**
 * Builds a palette from a base colour using a harmony rule. The first slot is
 * always close to the base colour so the palette stays recognisable.
 */
export function createHarmony(base: string, mode: HarmonyMode, count = 5, reverse = false): string[] {
  const baseHsl = hexToHsl(base);
  const hue = baseHsl.h;
  const saturation = clamp(baseHsl.s === 0 ? 42 : baseHsl.s, 18, 88);
  const slots = Math.max(2, Math.min(8, count));

  if (mode === "monochromatic") {
    const top = 92;
    const bottom = 12;
    return Array.from({ length: slots }, (_, index) => {
      const t = slots === 1 ? 0 : index / (slots - 1);
      const lightness = reverse ? bottom + (top - bottom) * t : top - (top - bottom) * t;
      return hslToHex({ h: hue, s: saturation, l: lightness });
    });
  }

  const offsets = HUE_OFFSETS[mode];
  return Array.from({ length: slots }, (_, index) => {
    const offset = offsets[index % offsets.length];
    const round = Math.floor(index / offsets.length);
    const lightness = clamp(
      baseHsl.l + LIGHTNESS_STEPS[index % LIGHTNESS_STEPS.length] + round * 6,
      10,
      94,
    );
    return hslToHex({
      h: normalizeHue(hue + offset),
      s: clamp(saturation + SATURATION_STEPS[index % SATURATION_STEPS.length], 12, 96),
      l: lightness,
    });
  });
}

/** The hue offsets a scheme uses, useful for explaining it in the UI. */
export function harmonyOffsets(mode: HarmonyMode): number[] {
  return mode === "monochromatic" ? [0] : HUE_OFFSETS[mode];
}
