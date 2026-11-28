/**
 * Colour conversions.
 *
 * Every value is converted through sRGB integers (0–255) so that the three
 * representations stay consistent with each other. Hue is kept in degrees
 * (0–360), saturation and lightness in percent (0–100).
 */

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface HSL {
  h: number;
  s: number;
  l: number;
}

export interface ParsedColor {
  hex: string;
  rgb: RGB;
  hsl: HSL;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round(value: number, decimals = 1): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function normalizeHue(hue: number): number {
  return ((hue % 360) + 360) % 360;
}

const HEX_PATTERN = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Accepts `#abc`, `abc`, `#AABBCC`; returns `#aabbcc` or null. */
export function normalizeHex(input: string): string | null {
  const match = HEX_PATTERN.exec(input.trim());
  if (!match) return null;
  let hex = match[1].toLowerCase();
  if (hex.length === 3) {
    hex = hex
      .split("")
      .map((char) => char + char)
      .join("");
  }
  return `#${hex}`;
}

export function isValidHex(input: string): boolean {
  return normalizeHex(input) !== null;
}

export function hexToRgb(input: string): RGB {
  const hex = normalizeHex(input);
  if (!hex) throw new Error(`Invalid HEX colour: ${input}`);
  return {
    r: parseInt(hex.slice(1, 3), 16),
    g: parseInt(hex.slice(3, 5), 16),
    b: parseInt(hex.slice(5, 7), 16),
  };
}

export function rgbToHex(rgb: RGB): string {
  const toHex = (channel: number) =>
    Math.round(clamp(channel, 0, 255)).toString(16).padStart(2, "0");
  return `#${toHex(rgb.r)}${toHex(rgb.g)}${toHex(rgb.b)}`;
}

export function rgbToHsl(rgb: RGB): HSL {
  const r = clamp(rgb.r, 0, 255) / 255;
  const g = clamp(rgb.g, 0, 255) / 255;
  const b = clamp(rgb.b, 0, 255) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const l = (max + min) / 2;

  let h = 0;
  let s = 0;

  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1));
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
    h *= 60;
  }

  return {
    h: round(normalizeHue(h)),
    s: round(clamp(s * 100, 0, 100)),
    l: round(clamp(l * 100, 0, 100)),
  };
}

export function hslToRgb(hsl: HSL): RGB {
  const h = normalizeHue(hsl.h);
  const s = clamp(hsl.s, 0, 100) / 100;
  const l = clamp(hsl.l, 0, 100) / 100;

  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;

  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  };
}

export function hexToHsl(hex: string): HSL {
  return rgbToHsl(hexToRgb(hex));
}

export function hslToHex(hsl: HSL): string {
  return rgbToHex(hslToRgb(hsl));
}

export function withLightness(hex: string, lightness: number): string {
  const hsl = hexToHsl(hex);
  return hslToHex({ ...hsl, l: clamp(lightness, 0, 100) });
}

export function rotateHue(hex: string, degrees: number): string {
  const hsl = hexToHsl(hex);
  return hslToHex({ ...hsl, h: normalizeHue(hsl.h + degrees) });
}

/** Blends `color` towards `target` by `amount` (0–1) in sRGB space. */
export function mix(color: string, target: string, amount: number): string {
  const a = hexToRgb(color);
  const b = hexToRgb(target);
  const t = clamp(amount, 0, 1);
  return rgbToHex({
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  });
}

export function formatRgb(rgb: RGB): string {
  return `rgb(${Math.round(rgb.r)}, ${Math.round(rgb.g)}, ${Math.round(rgb.b)})`;
}

export function formatHsl(hsl: HSL): string {
  return `hsl(${Math.round(hsl.h)}, ${Math.round(hsl.s)}%, ${Math.round(hsl.l)}%)`;
}

/** Format a colour for compact display, e.g. CSS variable syntax. */
export function formatColorFormats(hex: string) {
  const rgb = hexToRgb(hex);
  const hsl = hexToHsl(hex);
  return {
    hex: normalizeHex(hex) ?? hex,
    rgb: formatRgb(rgb),
    hsl: formatHsl(hsl),
  };
}

/**
 * Parses HEX, `rgb()/rgba()` and `hsl()/hsla()` strings. Returns null when the
 * input cannot be understood.
 */
export function parseColor(input: string): ParsedColor | null {
  const value = input.trim().toLowerCase();
  if (!value) return null;

  const hex = normalizeHex(value);
  if (hex) {
    const rgb = hexToRgb(hex);
    return { hex, rgb, hsl: rgbToHsl(rgb) };
  }

  const rgbMatch =
    /^rgba?\(\s*([0-9.]+%?)\s*[, ]\s*([0-9.]+%?)\s*[, ]\s*([0-9.]+%?)\s*(?:[,/]\s*[0-9.]+%?\s*)?\)$/.exec(
      value,
    );
  if (rgbMatch) {
    const channel = (token: string) =>
      token.endsWith("%")
        ? clamp((parseFloat(token) / 100) * 255, 0, 255)
        : clamp(parseFloat(token), 0, 255);
    const rgb = {
      r: Math.round(channel(rgbMatch[1])),
      g: Math.round(channel(rgbMatch[2])),
      b: Math.round(channel(rgbMatch[3])),
    };
    if ([rgb.r, rgb.g, rgb.b].some((n) => Number.isNaN(n))) return null;
    const nextHex = rgbToHex(rgb);
    return { hex: nextHex, rgb, hsl: rgbToHsl(rgb) };
  }

  const hslMatch =
    /^hsla?\(\s*(-?[0-9.]+)(?:deg)?\s*[, ]\s*([0-9.]+)%?\s*[, ]\s*([0-9.]+)%?\s*(?:[,/]\s*[0-9.]+%?\s*)?\)$/.exec(
      value,
    );
  if (hslMatch) {
    const hsl = {
      h: normalizeHue(parseFloat(hslMatch[1])),
      s: clamp(parseFloat(hslMatch[2]), 0, 100),
      l: clamp(parseFloat(hslMatch[3]), 0, 100),
    };
    if ([hsl.h, hsl.s, hsl.l].some((n) => Number.isNaN(n))) return null;
    return { hex: hslToHex(hsl), rgb: hslToRgb(hsl), hsl };
  }

  return null;
}

export { normalizeHue };
