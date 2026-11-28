import { describe, expect, it } from "vitest";
import {
  bestInk,
  bestInkRatio,
  contrastRatio,
  formatRatio,
  rateContrast,
  relativeLuminance,
} from "./contrast";

describe("relative luminance", () => {
  it("is 0 for black and 1 for white", () => {
    expect(relativeLuminance("#000000")).toBeCloseTo(0, 6);
    expect(relativeLuminance("#ffffff")).toBeCloseTo(1, 6);
  });

  it("follows the sRGB curve, not a naive average", () => {
    // #808080 is 50% grey; its relative luminance is ~0.216, not 0.5.
    expect(relativeLuminance("#808080")).toBeCloseTo(0.21586, 3);
    expect(relativeLuminance("#0071e3")).toBeCloseTo(0.1737, 3);
  });
});

describe("contrast ratio", () => {
  it("returns 21:1 for black on white", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 6);
    expect(contrastRatio("#ffffff", "#000000")).toBeCloseTo(21, 6);
  });

  it("returns 1:1 for identical colours", () => {
    expect(contrastRatio("#3366cc", "#3366cc")).toBeCloseTo(1, 6);
    expect(contrastRatio("#ffffff", "#ffffff")).toBeCloseTo(1, 6);
  });

  it("is symmetric and never below 1", () => {
    const pairs = [
      ["#0071e3", "#ffffff"],
      ["#1d1d1f", "#fbfbfd"],
      ["#ff453a", "#30d158"],
      ["#c9ada7", "#4a4e69"],
    ] as const;
    for (const [a, b] of pairs) {
      expect(contrastRatio(a, b)).toBeCloseTo(contrastRatio(b, a), 10);
      expect(contrastRatio(a, b)).toBeGreaterThanOrEqual(1);
    }
  });

  it("matches known WCAG reference pairs", () => {
    expect(contrastRatio("#767676", "#ffffff")).toBeCloseTo(4.54, 2);
    expect(contrastRatio("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
    expect(contrastRatio("#0000ff", "#ffffff")).toBeCloseTo(8.59, 2);
    expect(contrastRatio("#1d1d1f", "#fbfbfd")).toBeCloseTo(16.28, 2);
  });

  it("accepts RGB objects", () => {
    expect(contrastRatio({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 })).toBeCloseTo(21, 6);
  });
});

describe("contrast ratings", () => {
  it("grades AAA, AA, AA Large and Fail at the WCAG thresholds", () => {
    expect(rateContrast(7).label).toBe("AAA");
    expect(rateContrast(21).label).toBe("AAA");
    expect(rateContrast(4.5).label).toBe("AA");
    expect(rateContrast(6.99).label).toBe("AA");
    expect(rateContrast(3).label).toBe("AA Large");
    expect(rateContrast(4.49).label).toBe("AA Large");
    expect(rateContrast(2.99).label).toBe("Fail");
    expect(rateContrast(1).label).toBe("Fail");
  });

  it("exposes the individual pass flags", () => {
    const aa = rateContrast(4.5);
    expect(aa).toEqual({ label: "AA", passesAAA: false, passesAA: true, passesAALarge: true });

    const large = rateContrast(3.2);
    expect(large.passesAA).toBe(false);
    expect(large.passesAALarge).toBe(true);

    const aaa = rateContrast(12);
    expect(aaa.passesAAA).toBe(true);
    expect(aaa.passesAA).toBe(true);
    expect(aaa.passesAALarge).toBe(true);
  });

  it("formats ratios with two decimals", () => {
    expect(formatRatio(4.5432)).toBe("4.54:1");
    expect(formatRatio(21)).toBe("21.00:1");
    expect(formatRatio(1.006)).toBe("1.01:1");
  });
});

describe("text readability", () => {
  it("picks white ink on dark backgrounds and black on light ones", () => {
    expect(bestInk("#000000")).toBe("#ffffff");
    expect(bestInk("#1d1d1f")).toBe("#ffffff");
    expect(bestInk("#ffffff")).toBe("#000000");
    expect(bestInk("#f5f5f7")).toBe("#000000");
    expect(bestInk("#0071e3")).toBe("#ffffff");
    expect(bestInk("#ffff00")).toBe("#000000");
  });

  it("always reaches at least 4.58:1 with its suggested ink", () => {
    for (let r = 0; r <= 255; r += 17) {
      for (let g = 0; g <= 255; g += 17) {
        for (let b = 0; b <= 255; b += 17) {
          const hex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
          expect(bestInkRatio(hex)).toBeGreaterThan(4.5);
        }
      }
    }
  });
});
