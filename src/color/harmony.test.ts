import { describe, expect, it } from "vitest";
import { hexToHsl, isValidHex } from "./convert";
import { createHarmony, harmonyHues, harmonyOffsets, type HarmonyMode } from "./harmony";
import {
  applyHarmonyWithLocks,
  generatePalette,
  gradientCss,
  moveColor,
  randomColor,
  regenerateWithLocks,
  toCssVariables,
  toJson,
  variations,
} from "./palette";

function hueDistance(a: number, b: number): number {
  const diff = Math.abs(a - b) % 360;
  return diff > 180 ? 360 - diff : diff;
}

const MODES: HarmonyMode[] = ["complementary", "analogous", "triadic", "split", "monochromatic"];

describe("harmony hues", () => {
  it("builds the expected offsets", () => {
    expect(harmonyOffsets("complementary")).toEqual([0, 180]);
    expect(harmonyOffsets("analogous")).toEqual([0, 15, -15, 30, -30]);
    expect(harmonyOffsets("triadic")).toEqual([0, 120, 240]);
    expect(harmonyOffsets("split")).toEqual([0, 150, 210]);
    expect(harmonyOffsets("monochromatic")).toEqual([0]);
  });

  it("uses the base hue as the first slot for every scheme", () => {
    for (const mode of MODES) {
      expect(harmonyHues(210, mode)[0]).toBe(210);
    }
  });

  it("returns five hues for every scheme", () => {
    for (const mode of MODES) {
      expect(harmonyHues(24, mode)).toHaveLength(5);
      expect(createHarmony("#0071e3", mode)).toHaveLength(5);
    }
  });
});

describe("createHarmony", () => {
  const base = "#0071e3";
  const baseHue = hexToHsl(base).h;

  it("produces valid hex colours in every mode and count", () => {
    for (const mode of MODES) {
      for (let count = 2; count <= 8; count += 1) {
        const palette = createHarmony(base, mode, count);
        expect(palette).toHaveLength(count);
        for (const color of palette) expect(isValidHex(color)).toBe(true);
      }
    }
  });

  it("complementary reaches the opposite hue", () => {
    const colors = createHarmony(base, "complementary", 5);
    const hues = colors.map((color) => hexToHsl(color).h);
    expect(hues.some((hue) => Math.abs(hueDistance(hue, baseHue + 180)) <= 2)).toBe(true);
    expect(hues.some((hue) => hueDistance(hue, baseHue) <= 2)).toBe(true);
  });

  it("analogous stays within 30° of the base", () => {
    const colors = createHarmony(base, "analogous", 5);
    for (const color of colors) {
      expect(hueDistance(hexToHsl(color).h, baseHue)).toBeLessThanOrEqual(31);
    }
  });

  it("triadic contains hues 120° apart", () => {
    const hues = createHarmony(base, "triadic", 5).map((color) => hexToHsl(color).h);
    for (const offset of [0, 120, 240]) {
      expect(hues.some((hue) => hueDistance(hue, baseHue + offset) <= 2)).toBe(true);
    }
  });

  it("split complementary uses the two neighbours of the opposite hue", () => {
    const hues = createHarmony(base, "split", 5).map((color) => hexToHsl(color).h);
    for (const offset of [0, 150, 210]) {
      expect(hues.some((hue) => hueDistance(hue, baseHue + offset) <= 2)).toBe(true);
    }
  });

  it("monochromatic keeps one hue and descends in lightness", () => {
    const colors = createHarmony(base, "monochromatic", 5);
    const hsl = colors.map((color) => hexToHsl(color));
    for (const entry of hsl) expect(hueDistance(entry.h, baseHue)).toBeLessThanOrEqual(2);
    for (let i = 1; i < hsl.length; i += 1) {
      expect(hsl[i].l).toBeLessThan(hsl[i - 1].l);
    }
    expect(hsl[0].l).toBeGreaterThan(80);
    expect(hsl[hsl.length - 1].l).toBeLessThan(30);
  });
});

describe("palette generation", () => {
  it("creates the requested number of colours", () => {
    expect(generatePalette(5)).toHaveLength(5);
    expect(generatePalette(2)).toHaveLength(2);
  });

  it("clamps to the supported range", () => {
    expect(generatePalette(1)).toHaveLength(2);
    expect(generatePalette(20)).toHaveLength(8);
  });

  it("avoids duplicates", () => {
    const palette = generatePalette(8);
    expect(new Set(palette).size).toBe(palette.length);
  });

  it("is deterministic with an injected random source", () => {
    const seeded = () => {
      let seed = 0.42;
      return () => {
        seed = (seed * 9301 + 49297) % 233280;
        return seed / 233280;
      };
    };
    expect(generatePalette(5, seeded())).toEqual(generatePalette(5, seeded()));
    expect(randomColor(() => 0.5)).toBe(randomColor(() => 0.5));
  });

  it("keeps locked slots exactly in place", () => {
    const colors = ["#111111", "#222222", "#333333", "#444444", "#555555"];
    const locked = [true, false, true, false, false];
    let i = 0;
    const next = regenerateWithLocks(colors, locked, () => {
      i += 0.137;
      return i % 1;
    });
    expect(next[0]).toBe("#111111");
    expect(next[2]).toBe("#333333");
    expect(next).toHaveLength(5);
  });

  it("applies harmony only to unlocked slots", () => {
    const colors = ["#111111", "#222222", "#333333", "#444444", "#555555"];
    const harmony = ["#ff0000", "#00ff00", "#0000ff", "#ffff00", "#00ffff"];
    const next = applyHarmonyWithLocks(colors, [false, true, false, true, false], harmony);
    expect(next).toEqual(["#ff0000", "#222222", "#0000ff", "#444444", "#00ffff"]);
  });
});

describe("palette utilities", () => {
  it("moves colours without losing any", () => {
    const colors = ["#a", "#b", "#c"];
    expect(moveColor(colors, 0, 2)).toEqual(["#b", "#c", "#a"]);
    expect(moveColor(colors, 2, 0)).toEqual(["#c", "#a", "#b"]);
    expect(moveColor(colors, 1, 1)).toEqual(colors);
  });

  it("produces lighter and darker variations", () => {
    const { lighter, darker } = variations("#3366cc");
    expect(lighter).toHaveLength(5);
    expect(darker).toHaveLength(5);
    expect(hexToHsl(lighter[0]).l).toBeGreaterThan(hexToHsl("#3366cc").l);
    expect(hexToHsl(darker[0]).l).toBeLessThan(hexToHsl("#3366cc").l);
  });

  it("keeps every variation distinct, even near black and white", () => {
    for (const base of ["#0b0b0c", "#2c2c2e", "#f2f2f7"]) {
      const { lighter, darker } = variations(base);
      expect(new Set(lighter).size).toBe(5);
      expect(new Set(darker).size).toBe(5);
    }
  });

  it("exports CSS variables", () => {
    const css = toCssVariables(["#0b0b0c", "#0071e3"]);
    expect(css).toBe(":root {\n  --color-1: #0b0b0c;\n  --color-2: #0071e3;\n}");
    expect(toCssVariables(["#ffffff"], "swatch")).toContain("--swatch-1: #ffffff;");
  });

  it("exports JSON with all three notations", () => {
    const json = JSON.parse(toJson(["#3366cc"]));
    expect(json.colors).toHaveLength(1);
    expect(json.colors[0]).toEqual({
      name: "color-1",
      hex: "#3366cc",
      rgb: "rgb(51, 102, 204)",
      hsl: "hsl(220, 60%, 50%)",
    });
  });

  it("builds linear and radial gradients", () => {
    expect(gradientCss(["#000000", "#ffffff"], "linear", 90)).toBe(
      "linear-gradient(90deg, #000000, #ffffff)",
    );
    expect(gradientCss(["#000000", "#ffffff"], "radial")).toBe(
      "radial-gradient(circle at 50% 50%, #000000, #ffffff)",
    );
  });
});
