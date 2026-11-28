# PALETTE

A quiet colour palette and contrast workbench — [palette.naerdev.ch](https://palette.naerdev.ch).

Generate palettes, build harmonious sets, lock the colours that work, test WCAG contrast and
export CSS variables, JSON or a gradient. Everything runs in the browser; saved palettes live in
`localStorage`, with no account and no network calls.

## Commands

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # Vitest: conversions, contrast, harmony, palette utilities
npm run build    # typecheck + static build in dist/
npm run preview  # serve the built output
```

## Structure

```
src/
  color/          framework-free colour engine
    convert.ts    HEX ↔ RGB ↔ HSL, parsing and formatting
    contrast.ts   WCAG 2.2 relative luminance, ratios, ratings, best ink
    harmony.ts    complementary, analogous, triadic, split complementary, monochromatic
    palette.ts    random generation, locks, variations, CSS/JSON/gradient exports
    storage.ts    typed localStorage helpers
  App.tsx         interface, keyboard shortcuts and local state
  styles.css      the NAERdev design system (SF-style type, hairlines, light/dark)
```

## Keyboard

| Key | Action |
| --- | --- |
| `Space` / `G` | Generate (locked colours stay) |
| `L` | Lock or unlock the selected colour |
| `C` | Copy the selected HEX |
| `S` | Save the palette |
| `T` | Toggle light/dark |
| `U` | Undo the last whole-palette change |
| `1`–`8` | Select a colour |
| `←` `→` | Move the selection |
| `Alt` + `←` `→` | Reorder the selected colour |
| `⌫` | Remove the selected colour |
| `↑` `↓` | Move between tool tabs |

## Colour accuracy

All conversions go through sRGB integers, so the three notations always agree. Contrast follows
WCAG 2.2: channels are linearised with the sRGB curve (`0.04045` breakpoint, exponent `2.4`),
luminance is `0.2126 R + 0.7152 G + 0.0722 B`, and the ratio is `(L1 + 0.05) / (L2 + 0.05)`.
The test suite checks the dense RGB cube for round-trip accuracy and verifies known WCAG
reference pairs.

## Deploy

The site is a static Vite build, hosted on Vercel at `palette.naerdev.ch` with DNS in Cloudflare.
`vercel.json` pins the framework, build command and `dist` output so a git deployment needs no
dashboard configuration.
