import { describe, expect, it } from "vitest";
import {
  formatHsl,
  formatRgb,
  hexToHsl,
  hexToRgb,
  hslToHex,
  hslToRgb,
  mix,
  normalizeHex,
  parseColor,
  rgbToHex,
  rgbToHsl,
  withLightness,
} from "./convert";

describe("normalizeHex", () => {
  it("expands three-digit hex", () => {
    expect(normalizeHex("#abc")).toBe("#aabbcc");
    expect(normalizeHex("abc")).toBe("#aabbcc");
  });

  it("lowercases six-digit hex", () => {
    expect(normalizeHex("#AABBCC")).toBe("#aabbcc");
    expect(normalizeHex("  #0B0B0C  ")).toBe("#0b0b0c");
  });

  it("rejects malformed values", () => {
    expect(normalizeHex("#abcd")).toBeNull();
    expect(normalizeHex("rebeccapurple")).toBeNull();
    expect(normalizeHex("#gggggg")).toBeNull();
    expect(normalizeHex("")).toBeNull();
  });
});

describe("HEX to RGB", () => {
  it("converts primaries", () => {
    expect(hexToRgb("#000000")).toEqual({ r: 0, g: 0, b: 0 });
    expect(hexToRgb("#ffffff")).toEqual({ r: 255, g: 255, b: 255 });
    expect(hexToRgb("#ff0000")).toEqual({ r: 255, g: 0, b: 0 });
    expect(hexToRgb("#00ff00")).toEqual({ r: 0, g: 255, b: 0 });
    expect(hexToRgb("#0000ff")).toEqual({ r: 0, g: 0, b: 255 });
  });

  it("converts the NAERdev ink and surface", () => {
    expect(hexToRgb("#1d1d1f")).toEqual({ r: 29, g: 29, b: 31 });
    expect(hexToRgb("#fbfbfd")).toEqual({ r: 251, g: 251, b: 253 });
  });

  it("throws on invalid input", () => {
    expect(() => hexToRgb("nope")).toThrow(/Invalid HEX/);
  });
});

describe("RGB to HEX", () => {
  it("pads and clamps channels", () => {
    expect(rgbToHex({ r: 0, g: 0, b: 0 })).toBe("#000000");
    expect(rgbToHex({ r: 255, g: 255, b: 255 })).toBe("#ffffff");
    expect(rgbToHex({ r: 300, g: -20, b: 16.6 })).toBe("#ff0011");
  });
});

describe("RGB to HSL", () => {
  it("converts primaries", () => {
    expect(rgbToHsl({ r: 255, g: 0, b: 0 })).toEqual({ h: 0, s: 100, l: 50 });
    expect(rgbToHsl({ r: 255, g: 255, b: 255 })).toEqual({ h: 0, s: 0, l: 100 });
    expect(rgbToHsl({ r: 0, g: 0, b: 0 })).toEqual({ h: 0, s: 0, l: 0 });
    expect(rgbToHsl({ r: 0, g: 255, b: 0 })).toEqual({ h: 120, s: 100, l: 50 });
    expect(rgbToHsl({ r: 0, g: 0, b: 255 })).toEqual({ h: 240, s: 100, l: 50 });
  });

  it("converts a mixed colour", () => {
    expect(rgbToHsl({ r: 51, g: 102, b: 204 })).toEqual({ h: 220, s: 60, l: 50 });
    expect(hexToHsl("#3366cc")).toEqual({ h: 220, s: 60, l: 50 });
  });

  it("keeps grey hues neutral", () => {
    expect(hexToHsl("#808080")).toEqual({ h: 0, s: 0, l: 50.2 });
  });
});

describe("HSL to RGB", () => {
  it("converts primaries", () => {
    expect(hslToHex({ h: 0, s: 100, l: 50 })).toBe("#ff0000");
    expect(hslToHex({ h: 120, s: 100, l: 50 })).toBe("#00ff00");
    expect(hslToHex({ h: 240, s: 100, l: 50 })).toBe("#0000ff");
    expect(hslToHex({ h: 60, s: 100, l: 50 })).toBe("#ffff00");
    expect(hslToHex({ h: 180, s: 100, l: 50 })).toBe("#00ffff");
    expect(hslToHex({ h: 300, s: 100, l: 50 })).toBe("#ff00ff");
  });

  it("wraps hue and clamps saturation and lightness", () => {
    expect(hslToHex({ h: 360, s: 100, l: 50 })).toBe("#ff0000");
    expect(hslToHex({ h: -120, s: 100, l: 50 })).toBe("#0000ff");
    expect(hslToHex({ h: 0, s: 200, l: 50 })).toBe("#ff0000");
    expect(hslToHex({ h: 0, s: 100, l: 0 })).toBe("#000000");
    expect(hslToHex({ h: 0, s: 100, l: 100 })).toBe("#ffffff");
    expect(hslToRgb({ h: 210, s: 0, l: 50 })).toEqual({ r: 128, g: 128, b: 128 });
  });
});

describe("round trips", () => {
  it("HEX → HSL → HEX stays within one channel step", () => {
    const samples = [
      "#000000",
      "#ffffff",
      "#1d1d1f",
      "#0071e3",
      "#2997ff",
      "#30d158",
      "#ff453a",
      "#c9ada7",
      "#ff9500",
      "#5e5ce6",
    ];
    for (const hex of samples) {
      const back = hslToHex(hexToHsl(hex));
      const original = hexToRgb(hex);
      const result = hexToRgb(back);
      expect(Math.abs(original.r - result.r)).toBeLessThanOrEqual(1);
      expect(Math.abs(original.g - result.g)).toBeLessThanOrEqual(1);
      expect(Math.abs(original.b - result.b)).toBeLessThanOrEqual(1);
    }
  });

  it("survives a dense sweep of the RGB cube", () => {
    for (let r = 0; r <= 255; r += 51) {
      for (let g = 0; g <= 255; g += 51) {
        for (let b = 0; b <= 255; b += 51) {
          const hex = rgbToHex({ r, g, b });
          const back = hslToHex(hexToHsl(hex));
          const result = hexToRgb(back);
          expect(Math.abs(result.r - r)).toBeLessThanOrEqual(1);
          expect(Math.abs(result.g - g)).toBeLessThanOrEqual(1);
          expect(Math.abs(result.b - b)).toBeLessThanOrEqual(1);
        }
      }
    }
  });
});

describe("formatting", () => {
  it("formats RGB and HSL strings", () => {
    expect(formatRgb({ r: 0, g: 113, b: 227 })).toBe("rgb(0, 113, 227)");
    expect(formatHsl({ h: 210, s: 100, l: 44.5 })).toBe("hsl(210, 100%, 45%)");
  });
});

describe("parseColor", () => {
  it("parses hex, rgb and hsl input", () => {
    expect(parseColor("#0B0B0C")?.hex).toBe("#0b0b0c");
    expect(parseColor("rgb(0, 113, 227)")?.hex).toBe("#0071e3");
    expect(parseColor("rgb(0 113 227)")?.hex).toBe("#0071e3");
    expect(parseColor("rgba(0, 113, 227, 0.5)")?.hex).toBe("#0071e3");
    expect(parseColor("hsl(220, 60%, 50%)")?.hex).toBe("#3366cc");
    expect(parseColor("hsl(220deg 60% 50%)")?.hex).toBe("#3366cc");
  });

  it("rejects nonsense", () => {
    expect(parseColor("not a colour")).toBeNull();
    expect(parseColor("rgb(1,2)")).toBeNull();
    expect(parseColor("")).toBeNull();
  });

  it("returns consistent representations", () => {
    const parsed = parseColor("#3366cc");
    expect(parsed).not.toBeNull();
    expect(parsed?.rgb).toEqual({ r: 51, g: 102, b: 204 });
    expect(parsed?.hsl).toEqual({ h: 220, s: 60, l: 50 });
  });
});

describe("colour helpers", () => {
  it("changes lightness predictably", () => {
    expect(withLightness("#000000", 100)).toBe("#ffffff");
    expect(withLightness("#000000", 0)).toBe("#000000");
    const lightened = hexToHsl(withLightness("#3366cc", 80));
    expect(lightened.l).toBeCloseTo(80, 0);
    expect(lightened.h).toBeCloseTo(220, 0);
  });

  it("mixes two colours", () => {
    expect(mix("#000000", "#ffffff", 0)).toBe("#000000");
    expect(mix("#000000", "#ffffff", 1)).toBe("#ffffff");
    expect(mix("#000000", "#ffffff", 0.5)).toBe("#808080");
  });
});
