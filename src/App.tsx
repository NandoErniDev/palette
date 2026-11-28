import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import {
  bestInk,
  bestInkRatio,
  contrastRatio,
  formatRatio,
  rateContrast,
} from "./color/contrast";
import {
  clamp,
  formatHsl,
  formatRgb,
  hexToHsl,
  hexToRgb,
  hslToHex,
  isValidHex,
  normalizeHex,
  rgbToHex,
  type HSL,
} from "./color/convert";
import { createHarmony, HARMONY_OPTIONS, type HarmonyMode } from "./color/harmony";
import {
  applyHarmonyWithLocks,
  exportSlug,
  generatePalette,
  gradientCss,
  MAX_COLORS,
  MIN_COLORS,
  moveColor,
  regenerateWithLocks,
  toCssVariables,
  toJson,
  variations,
  type GradientType,
} from "./color/palette";
import {
  createId,
  loadHistory,
  loadSavedPalettes,
  loadTheme,
  STORAGE_KEYS,
  writeStorage,
  type HistoryEntry,
  type SavedPalette,
  type ThemePreference,
} from "./color/storage";

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const DEFAULT_PALETTE = ["#0b0b0c", "#2c2c2e", "#8e8e93", "#f2f2f7", "#0071e3"];
const MAX_HISTORY = 24;
const STORAGE_LIMIT = 60;

type TabId = "adjust" | "contrast" | "export" | "saved" | "history";
type ColorFormat = "hex" | "rgb" | "hsl";

const TABS: { id: TabId; label: string }[] = [
  { id: "adjust", label: "Adjust" },
  { id: "contrast", label: "Contrast" },
  { id: "export", label: "Export" },
  { id: "saved", label: "Saved" },
  { id: "history", label: "History" },
];

/* -------------------------------------------------------------------------- */
/* Icons                                                                      */
/* -------------------------------------------------------------------------- */

type IconName =
  | "lock"
  | "unlock"
  | "copy"
  | "plus"
  | "minus"
  | "trash"
  | "sun"
  | "moon"
  | "shuffle"
  | "undo"
  | "download"
  | "check"
  | "arrow-left"
  | "arrow-right"
  | "save";

function Icon({ name, size = 17 }: { name: IconName; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    focusable: false,
  };
  switch (name) {
    case "lock":
      return (
        <svg {...common}>
          <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
          <path d="M8.2 10.5V7.8a3.8 3.8 0 0 1 7.6 0v2.7" />
        </svg>
      );
    case "unlock":
      return (
        <svg {...common}>
          <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
          <path d="M8.2 10.5V7.8a3.8 3.8 0 0 1 7.3-1.2" />
        </svg>
      );
    case "copy":
      return (
        <svg {...common}>
          <rect x="9" y="9" width="11" height="11" rx="2.4" />
          <path d="M15 6.5V5.4A1.9 1.9 0 0 0 13.1 3.5H5.9A1.9 1.9 0 0 0 4 5.4v7.2a1.9 1.9 0 0 0 1.9 1.9h1.1" />
        </svg>
      );
    case "plus":
      return (
        <svg {...common}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case "minus":
      return (
        <svg {...common}>
          <path d="M5 12h14" />
        </svg>
      );
    case "trash":
      return (
        <svg {...common}>
          <path d="M4 7h16M9.5 7V5.4A1.4 1.4 0 0 1 10.9 4h2.2a1.4 1.4 0 0 1 1.4 1.4V7M6.5 7l.8 11.4A1.8 1.8 0 0 0 9.1 20h5.8a1.8 1.8 0 0 0 1.8-1.6L17.5 7" />
        </svg>
      );
    case "sun":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="4.1" />
          <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.2 5.2l1.6 1.6M17.2 17.2l1.6 1.6M18.8 5.2l-1.6 1.6M6.8 17.2l-1.6 1.6" />
        </svg>
      );
    case "moon":
      return (
        <svg {...common}>
          <path d="M20 14.6A8.4 8.4 0 0 1 9.4 4a8.4 8.4 0 1 0 10.6 10.6Z" />
        </svg>
      );
    case "shuffle":
      return (
        <svg {...common}>
          <path d="M3.5 7h2.8c1.5 0 2.4.8 3.4 2.3l4.6 7.4c.9 1.5 1.9 2.3 3.4 2.3h2.8" />
          <path d="M17.5 16h3v3M3.5 17h2.8c1.5 0 2.4-.8 3.4-2.3l.7-1.1M13.6 9.4l.7-1.1C15.2 6.8 16.2 6 17.7 6h2.8" />
          <path d="M17.5 3h3v3" />
        </svg>
      );
    case "undo":
      return (
        <svg {...common}>
          <path d="M4 9h9.5a5.5 5.5 0 0 1 0 11H9" />
          <path d="M7.5 5.5 4 9l3.5 3.5" />
        </svg>
      );
    case "download":
      return (
        <svg {...common}>
          <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5" />
          <path d="M4.5 17.5v1.2A1.3 1.3 0 0 0 5.8 20h12.4a1.3 1.3 0 0 0 1.3-1.3v-1.2" />
        </svg>
      );
    case "check":
      return (
        <svg {...common}>
          <path d="m4.5 12.5 4.6 4.5L19.5 6.5" />
        </svg>
      );
    case "arrow-left":
      return (
        <svg {...common}>
          <path d="M19 12H5M11 6l-6 6 6 6" />
        </svg>
      );
    case "arrow-right":
      return (
        <svg {...common}>
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      );
    case "save":
      return (
        <svg {...common}>
          <path d="M5.5 4h10.2L20 8.3v10.2A1.5 1.5 0 0 1 18.5 20h-13A1.5 1.5 0 0 1 4 18.5v-13A1.5 1.5 0 0 1 5.5 4Z" />
          <path d="M8 4v5h7M8 20v-5h8v5" />
        </svg>
      );
  }
}

/* -------------------------------------------------------------------------- */
/* Small helpers                                                              */
/* -------------------------------------------------------------------------- */

function ratioTone(ratio: number): string {
  if (ratio >= 7) return "good";
  if (ratio >= 4.5) return "ok";
  if (ratio >= 3) return "large";
  return "bad";
}

function Badge({ ratio }: { ratio: number }) {
  const rating = rateContrast(ratio);
  return (
    <span className={`badge badge-${ratioTone(ratio)}`} title={`${rating.label} at ${formatRatio(ratio)}`}>
      {rating.label}
    </span>
  );
}

function formatTimestamp(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(timestamp));
  } catch {
    return new Date(timestamp).toLocaleString();
  }
}

function colorBar(colors: string[]) {
  return (
    <div className="mini-palette" aria-hidden="true">
      {colors.map((color, index) => (
        <span key={`${color}-${index}`} style={{ background: color }} />
      ))}
    </div>
  );
}

function downloadFile(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* -------------------------------------------------------------------------- */
/* Swatch                                                                     */
/* -------------------------------------------------------------------------- */

interface SwatchProps {
  hex: string;
  index: number;
  total: number;
  selected: boolean;
  locked: boolean;
  dragging: boolean;
  dropTarget: boolean;
  onSelect: (index: number) => void;
  onToggleLock: (index: number) => void;
  onCopy: (hex: string) => void;
  onDragStart: (index: number) => void;
  onDragOver: (index: number) => void;
  onDrop: (index: number) => void;
  onDragEnd: () => void;
}

function Swatch({
  hex,
  index,
  total,
  selected,
  locked,
  dragging,
  dropTarget,
  onSelect,
  onToggleLock,
  onCopy,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: SwatchProps) {
  const ink = bestInk(hex);
  const style = { background: hex, color: ink } as CSSProperties;

  return (
    <div
      className={[
        "swatch",
        selected ? "is-selected" : "",
        locked ? "is-locked" : "",
        dragging ? "is-dragging" : "",
        dropTarget ? "is-drop-target" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      style={style}
      data-selected={selected}
      data-locked={locked}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", String(index));
        onDragStart(index);
      }}
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        onDragOver(index);
      }}
      onDrop={(event) => {
        event.preventDefault();
        onDrop(index);
      }}
      onDragEnd={onDragEnd}
      onClick={() => onSelect(index)}
      role="group"
      aria-label={`Colour ${index + 1} of ${total}: ${hex.toUpperCase()}${locked ? ", locked" : ""}`}
    >
      <div className="swatch-top">
        <span className="swatch-number">{String(index + 1).padStart(2, "0")}</span>
        <div className="swatch-actions">
          <button
            type="button"
            className="swatch-btn"
            aria-label={locked ? `Unlock ${hex}` : `Lock ${hex}`}
            aria-pressed={locked}
            title={locked ? "Unlock (L)" : "Lock (L)"}
            onClick={(event) => {
              event.stopPropagation();
              onToggleLock(index);
            }}
          >
            <Icon name={locked ? "lock" : "unlock"} />
          </button>
          <button
            type="button"
            className="swatch-btn"
            aria-label={`Copy ${hex}`}
            title="Copy HEX (C)"
            onClick={(event) => {
              event.stopPropagation();
              onCopy(hex);
            }}
          >
            <Icon name="copy" />
          </button>
        </div>
      </div>

      <div className="swatch-bottom">
        <button
          type="button"
          className="hex-label"
          onClick={(event) => {
            event.stopPropagation();
            onSelect(index);
          }}
          aria-label={`Edit ${hex}`}
        >
          {hex.toUpperCase()}
        </button>
        <span className="swatch-note">{locked ? "Locked" : selected ? "Editing" : ""}</span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Colour editor                                                              */
/* -------------------------------------------------------------------------- */

interface NumberFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  suffix?: string;
  onChange: (value: number) => void;
}

function NumberField({ label, value, min, max, suffix, onChange }: NumberFieldProps) {
  const id = useId();
  return (
    <label className="field" htmlFor={id}>
      <span className="field-label">{label}</span>
      <span className="field-input">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={Math.round(value)}
          onChange={(event) => {
            const next = Number(event.target.value);
            onChange(Number.isFinite(next) ? clamp(next, min, max) : min);
          }}
        />
        {suffix ? <span className="field-suffix">{suffix}</span> : null}
      </span>
    </label>
  );
}

function ColorEditor({ hex, onChange }: { hex: string; onChange: (hex: string) => void }) {
  const [format, setFormat] = useState<ColorFormat>("hex");
  const [hexDraft, setHexDraft] = useState(hex.toUpperCase());
  const rgb = hexToRgb(hex);
  const hsl = hexToHsl(hex);

  useEffect(() => {
    setHexDraft(hex.toUpperCase());
  }, [hex]);

  const draftValid = isValidHex(hexDraft);
  const updateHsl = (patch: Partial<HSL>) => onChange(hslToHex({ ...hsl, ...patch }));

  return (
    <div className="editor">
      <div className="format-switch" role="tablist" aria-label="Colour notation">
        {(["hex", "rgb", "hsl"] as ColorFormat[]).map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={format === item}
            className={`format-tab${format === item ? " is-active" : ""}`}
            onClick={() => setFormat(item)}
          >
            {item.toUpperCase()}
          </button>
        ))}
      </div>

      <div className="editor-body">
        {format === "hex" && (
          <div className="hex-row">
            <label className="field grow">
              <span className="field-label">HEX</span>
              <span className={`field-input${!draftValid && hexDraft.trim() ? " is-invalid" : ""}`}>
                <input
                  type="text"
                  value={hexDraft}
                  spellCheck={false}
                  autoComplete="off"
                  aria-invalid={!draftValid && hexDraft.trim().length > 0}
                  onChange={(event) => {
                    const value = event.target.value;
                    setHexDraft(value);
                    const parsed = normalizeHex(value);
                    if (parsed) onChange(parsed);
                  }}
                  onBlur={() => setHexDraft(hex.toUpperCase())}
                />
              </span>
            </label>
            <div className="inline-readout">
              <span className="field-label">Copy as</span>
              <span className="mono small">{formatRgb(rgb)}</span>
            </div>
          </div>
        )}

        {format === "rgb" && (
          <div className="field-row">
            <NumberField
              label="Red"
              value={rgb.r}
              min={0}
              max={255}
              onChange={(value) => onChange(rgbToHex({ ...rgb, r: value }))}
            />
            <NumberField
              label="Green"
              value={rgb.g}
              min={0}
              max={255}
              onChange={(value) => onChange(rgbToHex({ ...rgb, g: value }))}
            />
            <NumberField
              label="Blue"
              value={rgb.b}
              min={0}
              max={255}
              onChange={(value) => onChange(rgbToHex({ ...rgb, b: value }))}
            />
          </div>
        )}

        {format === "hsl" && (
          <div className="field-row">
            <NumberField
              label="Hue"
              value={hsl.h}
              min={0}
              max={360}
              suffix="°"
              onChange={(value) => updateHsl({ h: value })}
            />
            <NumberField
              label="Sat"
              value={hsl.s}
              min={0}
              max={100}
              suffix="%"
              onChange={(value) => updateHsl({ s: value })}
            />
            <NumberField
              label="Light"
              value={hsl.l}
              min={0}
              max={100}
              suffix="%"
              onChange={(value) => updateHsl({ l: value })}
            />
          </div>
        )}

        <div className="sliders">
          <label className="slider-row">
            <span className="slider-label">
              Hue <span className="mono">{Math.round(hsl.h)}°</span>
            </span>
            <input
              className="hue-slider"
              type="range"
              min={0}
              max={360}
              step={1}
              value={Math.round(hsl.h)}
              onChange={(event) => updateHsl({ h: Number(event.target.value) })}
              style={{ "--thumb": hex } as CSSProperties}
            />
          </label>
          <label className="slider-row">
            <span className="slider-label">
              Saturation <span className="mono">{Math.round(hsl.s)}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(hsl.s)}
              onChange={(event) => updateHsl({ s: Number(event.target.value) })}
            />
          </label>
          <label className="slider-row">
            <span className="slider-label">
              Lightness <span className="mono">{Math.round(hsl.l)}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(hsl.l)}
              onChange={(event) => updateHsl({ l: Number(event.target.value) })}
            />
          </label>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* App                                                                        */
/* -------------------------------------------------------------------------- */

export default function App() {
  const [colors, setColors] = useState<string[]>(DEFAULT_PALETTE);
  const [locked, setLocked] = useState<boolean[]>(() => DEFAULT_PALETTE.map(() => false));
  const [selected, setSelected] = useState(0);
  const [harmonyMode, setHarmonyMode] = useState<HarmonyMode | null>(null);
  const [tab, setTab] = useState<TabId>("adjust");
  const [themePref, setThemePref] = useState<ThemePreference>(loadTheme);
  const [systemDark, setSystemDark] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches,
  );
  const [saved, setSaved] = useState<SavedPalette[]>(loadSavedPalettes);
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const [saveName, setSaveName] = useState("");
  const [gradientType, setGradientType] = useState<GradientType>("linear");
  const [gradientAngle, setGradientAngle] = useState(135);
  const [contrastBg, setContrastBg] = useState<string | null>(null);
  const [contrastText, setContrastText] = useState<string | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const [dropTarget, setDropTarget] = useState<number | null>(null);
  const toastTimer = useRef<number | null>(null);

  const selectedIndex = Math.min(selected, colors.length - 1);
  const selectedColor = colors[selectedIndex] ?? colors[0];

  const resolvedTheme = themePref === "system" ? (systemDark ? "dark" : "light") : themePref;
  const pristine = colors.join(",") === DEFAULT_PALETTE.join(",");

  /* Theme ---------------------------------------------------------------- */
  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    query.addEventListener("change", handler);
    return () => query.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;
    document.documentElement.style.colorScheme = resolvedTheme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", resolvedTheme === "dark" ? "#000000" : "#fbfbfd");
  }, [resolvedTheme]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.theme, themePref);
  }, [themePref]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.saved, saved.slice(0, STORAGE_LIMIT));
  }, [saved]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.history, history.slice(0, MAX_HISTORY));
  }, [history]);

  /* Feedback ------------------------------------------------------------- */
  const showToast = useCallback((message: string) => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message });
    toastTimer.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    },
    [],
  );

  const copy = useCallback(
    async (text: string, message = "Copied") => {
      try {
        await navigator.clipboard.writeText(text);
        showToast(message);
      } catch {
        try {
          const area = document.createElement("textarea");
          area.value = text;
          area.setAttribute("readonly", "");
          area.style.position = "fixed";
          area.style.opacity = "0";
          document.body.appendChild(area);
          area.select();
          const ok = document.execCommand("copy");
          area.remove();
          showToast(ok ? message : "Copy failed");
        } catch {
          showToast("Copy failed");
        }
      }
    },
    [showToast],
  );

  /* Palette actions ------------------------------------------------------ */
  const remember = useCallback((palette: string[]) => {
    setHistory((previous) => {
      if (previous[0] && previous[0].colors.join(",") === palette.join(",")) return previous;
      const entry: HistoryEntry = { id: createId(), colors: [...palette], createdAt: Date.now() };
      return [entry, ...previous].slice(0, MAX_HISTORY);
    });
  }, []);

  const generate = useCallback(() => {
    const next = regenerateWithLocks(colors, locked);
    remember(colors);
    setColors(next);
    setHarmonyMode(null);
  }, [colors, locked, remember]);

  const applyHarmony = useCallback(
    (mode: HarmonyMode) => {
      const base = colors[selectedIndex] ?? colors[0];
      if (locked.every(Boolean)) {
        showToast("Unlock a colour to harmonise");
        return;
      }
      const harmony = createHarmony(base, mode, colors.length);
      const next = applyHarmonyWithLocks(colors, locked, harmony);
      remember(colors);
      setColors(next);
      setHarmonyMode(mode);
      showToast(`${HARMONY_OPTIONS.find((option) => option.id === mode)?.label ?? mode} palette`);
    },
    [colors, locked, remember, selectedIndex, showToast],
  );

  const undo = useCallback(() => {
    setHistory((previous) => {
      const [last, ...rest] = previous;
      if (!last) {
        showToast("Nothing to undo");
        return previous;
      }
      setColors(last.colors);
      setLocked(last.colors.map(() => false));
      setSelected(0);
      showToast("Restored the previous palette");
      return rest;
    });
  }, [showToast]);

  const toggleLock = useCallback((index: number) => {
    setLocked((previous) => {
      const next = [...previous];
      next[index] = !next[index];
      return next;
    });
  }, []);

  const updateColor = useCallback(
    (index: number, hex: string) => {
      const normalized = normalizeHex(hex);
      if (!normalized) return;
      setColors((previous) => previous.map((color, i) => (i === index ? normalized : color)));
    },
    [],
  );

  const addColor = useCallback(() => {
    if (colors.length >= MAX_COLORS) {
      showToast(`Palettes hold up to ${MAX_COLORS} colours`);
      return;
    }
    const candidate =
      generatePalette(colors.length + 1).find((color) => !colors.includes(color)) ??
      generatePalette(1)[0];
    remember(colors);
    setColors([...colors, candidate]);
    setLocked([...locked, false]);
    setSelected(colors.length);
    showToast("Colour added");
  }, [colors, locked, remember, showToast]);

  const removeColor = useCallback(
    (index: number) => {
      if (colors.length <= MIN_COLORS) {
        showToast(`A palette needs at least ${MIN_COLORS} colours`);
        return;
      }
      remember(colors);
      setColors((previous) => previous.filter((_, i) => i !== index));
      setLocked((previous) => previous.filter((_, i) => i !== index));
      setSelected((previous) => clamp(previous > index ? previous - 1 : previous, 0, colors.length - 2));
    },
    [colors, remember, showToast],
  );

  const reorder = useCallback(
    (from: number, to: number) => {
      if (from === to) return;
      remember(colors);
      setColors((previous) => moveColor(previous, from, to));
      setLocked((previous) => {
        const next = [...previous];
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        return next;
      });
      setSelected(to);
    },
    [colors, remember],
  );

  const saveCurrent = useCallback(() => {
    const trimmed = saveName.trim();
    const name = trimmed || `Palette ${saved.length + 1}`;
    if (saved.some((entry) => entry.colors.join(",") === colors.join(","))) {
      showToast("This palette is already saved");
      return;
    }
    const entry: SavedPalette = { id: createId(), name, colors: [...colors], createdAt: Date.now() };
    setSaved((previous) => [entry, ...previous].slice(0, STORAGE_LIMIT));
    setSaveName("");
    showToast(`Saved “${name}”`);
  }, [colors, saveName, saved, showToast]);

  const loadPalette = useCallback(
    (next: string[]) => {
      remember(colors);
      setColors(next);
      setLocked(next.map(() => false));
      setSelected(0);
      setTab("adjust");
      showToast("Palette loaded");
    },
    [colors, remember, showToast],
  );

  const deleteSaved = useCallback(
    (id: string) => {
      setSaved((previous) => previous.filter((entry) => entry.id !== id));
      showToast("Removed from saved");
    },
    [showToast],
  );

  /* Keyboard shortcuts --------------------------------------------------- */
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const editing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (editing || event.metaKey || event.ctrlKey) return;

      const key = event.key.toLowerCase();

      if (event.code === "Space" || key === "g") {
        event.preventDefault();
        generate();
        return;
      }

      if (key === "l") {
        event.preventDefault();
        toggleLock(selectedIndex);
        return;
      }

      if (key === "c") {
        event.preventDefault();
        void copy(selectedColor, `Copied ${selectedColor.toUpperCase()}`);
        return;
      }

      if (key === "s") {
        event.preventDefault();
        saveCurrent();
        return;
      }

      if (key === "t") {
        event.preventDefault();
        setThemePref(resolvedTheme === "dark" ? "light" : "dark");
        return;
      }

      if (key === "u") {
        event.preventDefault();
        undo();
        return;
      }

      if (key === "delete" || key === "backspace") {
        event.preventDefault();
        removeColor(selectedIndex);
        return;
      }

      if (key === "arrowleft" || key === "arrowright") {
        event.preventDefault();
        const direction = key === "arrowleft" ? -1 : 1;
        if (event.altKey) {
          reorder(selectedIndex, clamp(selectedIndex + direction, 0, colors.length - 1));
        } else {
          setSelected((selectedIndex + direction + colors.length) % colors.length);
        }
        return;
      }

      if (key === "arrowup" || key === "arrowdown") {
        event.preventDefault();
        setTab((previous) => {
          const index = TABS.findIndex((item) => item.id === previous);
          const nextIndex = clamp(index + (key === "arrowdown" ? 1 : -1), 0, TABS.length - 1);
          return TABS[nextIndex].id;
        });
        return;
      }

      const numeric = Number(event.key);
      if (Number.isInteger(numeric) && numeric >= 1 && numeric <= colors.length) {
        setSelected(numeric - 1);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    colors.length,
    copy,
    generate,
    removeColor,
    reorder,
    resolvedTheme,
    saveCurrent,
    selectedColor,
    selectedIndex,
    toggleLock,
    undo,
  ]);

  /* Derived panels ------------------------------------------------------- */
  const cssExport = useMemo(() => toCssVariables(colors), [colors]);
  const jsonExport = useMemo(() => toJson(colors), [colors]);
  const gradient = useMemo(
    () => gradientCss(colors, gradientType, gradientAngle),
    [colors, gradientAngle, gradientType],
  );
  const shadeSteps = useMemo(() => variations(selectedColor), [selectedColor]);
  const bg = contrastBg && colors.includes(contrastBg) ? contrastBg : selectedColor;
  const fg = contrastText ?? bestInk(bg);
  const previewRatio = contrastRatio(bg, fg);
  const previewRating = rateContrast(previewRatio);

  /* Render --------------------------------------------------------------- */
  return (
    <div className="app">
      <a className="skip-link" href="#workbench">
        Skip to tools
      </a>

      <header className="site-header">
        <div className="wrap header-inner">
          <a className="wordmark" href="/" aria-label="PALETTE, home">
            <span className="wordmark-mark" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </span>
            Palette
          </a>
          <div className="header-meta">
            <span className="header-note">{pristine ? "Welcome" : harmonyMode ? "Harmony" : "Unsaved"}</span>
            <button
              type="button"
              className="icon-button theme-toggle"
              onClick={() => setThemePref(resolvedTheme === "dark" ? "light" : "dark")}
              aria-label={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} theme`}
              title={`Theme (T) — ${resolvedTheme}`}
            >
              <Icon name={resolvedTheme === "dark" ? "sun" : "moon"} />
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="intro wrap">
          <div>
            <p className="eyebrow">Palette workbench</p>
            <h1>
              Colour, held still<span className="soft">.</span>
            </h1>
          </div>
          <p className="lede">
            Generate a palette, keep the colours that work, and know exactly what your text can do
            on top of them. Everything stays in this browser.
          </p>
        </section>

        <section className="workspace wrap" aria-label="Palette workspace">
          <div className="toolbar">
            <div className="toolbar-main">
              <button type="button" className="btn primary" onClick={generate}>
                <Icon name="shuffle" />
                Generate
                <kbd>Space</kbd>
              </button>
              <button type="button" className="btn" onClick={saveCurrent} title="Save palette (S)">
                <Icon name="save" />
                Save
              </button>
              <button
                type="button"
                className="btn icon-only"
                onClick={undo}
                title="Undo (U)"
                aria-label="Undo last palette change"
              >
                <Icon name="undo" />
              </button>
            </div>
            <div className="toolbar-side">
              <span className="count">{colors.length} colours</span>
              <button
                type="button"
                className="btn icon-only"
                onClick={() => {
                  if (colors.length <= MIN_COLORS) return;
                  removeColor(selectedIndex);
                }}
                disabled={colors.length <= MIN_COLORS}
                aria-label="Remove selected colour"
                title="Remove selected colour (⌫)"
              >
                <Icon name="minus" />
              </button>
              <button
                type="button"
                className="btn icon-only"
                onClick={addColor}
                disabled={colors.length >= MAX_COLORS}
                aria-label="Add a colour"
                title="Add a colour"
              >
                <Icon name="plus" />
              </button>
            </div>
          </div>

          <div className="harmony-row">
            <span className="harmony-label">Harmony</span>
            <div className="chips" role="group" aria-label="Generate a harmonious palette">
              {HARMONY_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`chip${harmonyMode === option.id ? " is-active" : ""}`}
                  onClick={() => applyHarmony(option.id)}
                  aria-pressed={harmonyMode === option.id}
                  title={option.description}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="palette" id="palette" data-count={colors.length}>
            {colors.map((hex, index) => (
              <Swatch
                key={`${index}-${hex}`}
                hex={hex}
                index={index}
                total={colors.length}
                selected={selectedIndex === index}
                locked={Boolean(locked[index])}
                dragging={dragging === index}
                dropTarget={dropTarget === index && dragging !== null && dragging !== index}
                onSelect={setSelected}
                onToggleLock={toggleLock}
                onCopy={(value) => void copy(value, `Copied ${value.toUpperCase()}`)}
                onDragStart={setDragging}
                onDragOver={setDropTarget}
                onDrop={(target) => {
                  if (dragging !== null) reorder(dragging, target);
                  setDragging(null);
                  setDropTarget(null);
                }}
                onDragEnd={() => {
                  setDragging(null);
                  setDropTarget(null);
                }}
              />
            ))}
          </div>

          <p className="palette-hint">
            Click a colour to edit it. Drag to reorder, <kbd>Alt</kbd> + <kbd>←</kbd>/
            <kbd>→</kbd> with a keyboard. Locked colours stay put when you generate.
          </p>
        </section>

        <section className="workbench wrap" id="workbench" aria-label="Palette tools">
          <div className="tabs" role="tablist" aria-label="Palette tools">
            {TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={`tab-${item.id}`}
                aria-selected={tab === item.id}
                aria-controls={`panel-${item.id}`}
                tabIndex={tab === item.id ? 0 : -1}
                className={`tab${tab === item.id ? " is-active" : ""}`}
                onClick={() => setTab(item.id)}
                onKeyDown={(event: ReactKeyboardEvent<HTMLButtonElement>) => {
                  if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
                    event.preventDefault();
                    const direction = event.key === "ArrowRight" ? 1 : -1;
                    const index = TABS.findIndex((entry) => entry.id === tab);
                    const next = TABS[(index + direction + TABS.length) % TABS.length];
                    setTab(next.id);
                    document.getElementById(`tab-${next.id}`)?.focus();
                  }
                }}
              >
                {item.label}
                {item.id === "saved" && saved.length > 0 ? (
                  <span className="tab-count">{saved.length}</span>
                ) : null}
              </button>
            ))}
          </div>

          {tab === "adjust" && (
            <div
              className="panel"
              role="tabpanel"
              id="panel-adjust"
              aria-labelledby="tab-adjust"
            >
              <div className="panel-grid">
                <article className="card">
                  <div className="card-head">
                    <div className="selected-chip" style={{ background: selectedColor }} aria-hidden="true" />
                    <div>
                      <p className="eyebrow">
                        Selected · {selectedIndex + 1} of {colors.length}
                      </p>
                      <h2 className="card-title mono">{selectedColor.toUpperCase()}</h2>
                    </div>
                    <span className="badge badge-neutral" title="Best text ink on this colour">
                      {formatRatio(bestInkRatio(selectedColor))}
                    </span>
                  </div>
                  <ColorEditor
                    hex={selectedColor}
                    onChange={(hex) => updateColor(selectedIndex, hex)}
                  />
                  <div className="copy-row">
                    <button
                      type="button"
                      className="btn secondary small-btn"
                      onClick={() => void copy(selectedColor, "HEX copied")}
                    >
                      HEX
                    </button>
                    <button
                      type="button"
                      className="btn secondary small-btn"
                      onClick={() => void copy(formatRgb(hexToRgb(selectedColor)), "RGB copied")}
                    >
                      RGB
                    </button>
                    <button
                      type="button"
                      className="btn secondary small-btn"
                      onClick={() => void copy(formatHsl(hexToHsl(selectedColor)), "HSL copied")}
                    >
                      HSL
                    </button>
                    <button
                      type="button"
                      className="btn secondary small-btn"
                      onClick={() =>
                        void copy(`--color-${selectedIndex + 1}: ${selectedColor};`, "CSS variable copied")
                      }
                    >
                      CSS var
                    </button>
                  </div>
                </article>

                <article className="card">
                  <div className="card-head plain">
                    <div>
                      <p className="eyebrow">Variations</p>
                      <h2 className="card-title">Lighter &amp; darker</h2>
                    </div>
                  </div>
                  <div className="shade-group">
                    <p className="shade-label">Lighter</p>
                    <div className="shades">
                      {shadeSteps.lighter.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          className="shade"
                          style={{ background: hex }}
                          onClick={() => updateColor(selectedIndex, hex)}
                          aria-label={`Apply ${hex}`}
                          title={hex.toUpperCase()}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="shade-group">
                    <p className="shade-label">Darker</p>
                    <div className="shades">
                      {shadeSteps.darker.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          className="shade"
                          style={{ background: hex }}
                          onClick={() => updateColor(selectedIndex, hex)}
                          aria-label={`Apply ${hex}`}
                          title={hex.toUpperCase()}
                        />
                      ))}
                    </div>
                  </div>

                  <hr className="hairline" />

                  <div className="structure">
                    <div>
                      <p className="eyebrow">Palette</p>
                      <p className="small muted">
                        {colors.length} of {MAX_COLORS} colours · {locked.filter(Boolean).length} locked
                      </p>
                    </div>
                    <div className="structure-actions">
                      <button
                        type="button"
                        className="btn secondary small-btn"
                        onClick={() => reorder(selectedIndex, Math.max(0, selectedIndex - 1))}
                        disabled={selectedIndex === 0}
                        aria-label="Move colour left"
                      >
                        <Icon name="arrow-left" size={15} />
                      </button>
                      <button
                        type="button"
                        className="btn secondary small-btn"
                        onClick={() =>
                          reorder(selectedIndex, Math.min(colors.length - 1, selectedIndex + 1))
                        }
                        disabled={selectedIndex === colors.length - 1}
                        aria-label="Move colour right"
                      >
                        <Icon name="arrow-right" size={15} />
                      </button>
                      <button
                        type="button"
                        className="btn secondary small-btn"
                        onClick={addColor}
                        disabled={colors.length >= MAX_COLORS}
                      >
                        <Icon name="plus" size={15} /> Add
                      </button>
                      <button
                        type="button"
                        className="btn secondary small-btn danger"
                        onClick={() => removeColor(selectedIndex)}
                        disabled={colors.length <= MIN_COLORS}
                      >
                        <Icon name="trash" size={15} /> Remove
                      </button>
                    </div>
                  </div>
                </article>
              </div>
            </div>
          )}

          {tab === "contrast" && (
            <div
              className="panel"
              role="tabpanel"
              id="panel-contrast"
              aria-labelledby="tab-contrast"
            >
              <div className="panel-grid contrast-grid">
                <article className="card">
                  <div className="card-head plain">
                    <div>
                      <p className="eyebrow">WCAG 2.2</p>
                      <h2 className="card-title">Contrast against white and black</h2>
                    </div>
                  </div>
                  <div className="contrast-list">
                    {colors.map((hex, index) => {
                      const onWhite = contrastRatio(hex, "#ffffff");
                      const onBlack = contrastRatio(hex, "#000000");
                      return (
                        <div className="contrast-row" key={`${hex}-${index}`}>
                          <span className="contrast-swatch" style={{ background: hex }} aria-hidden="true" />
                          <button
                            type="button"
                            className="contrast-hex mono"
                            onClick={() => {
                              setSelected(index);
                              setTab("adjust");
                            }}
                            title="Edit this colour"
                          >
                            {hex.toUpperCase()}
                          </button>
                          <span className="contrast-pair">
                            <span className="muted small">on white</span>
                            <span className="mono">{formatRatio(onWhite)}</span>
                            <Badge ratio={onWhite} />
                          </span>
                          <span className="contrast-pair">
                            <span className="muted small">on black</span>
                            <span className="mono">{formatRatio(onBlack)}</span>
                            <Badge ratio={onBlack} />
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <p className="footnote">
                    Ratios use relative luminance from the sRGB curve. AA needs 4.5:1 for body text
                    and 3:1 for large text; AAA raises those to 7:1 and 4.5:1.
                  </p>
                </article>

                <article className="card preview-card">
                  <div className="card-head plain">
                    <div>
                      <p className="eyebrow">Readability</p>
                      <h2 className="card-title">Text on a colour</h2>
                    </div>
                    <Badge ratio={previewRatio} />
                  </div>

                  <div className="select-row">
                    <label className="field">
                      <span className="field-label">Background</span>
                      <select value={bg} onChange={(event) => setContrastBg(event.target.value)}>
                        {colors.map((hex, index) => (
                          <option key={`${hex}-${index}`} value={hex}>
                            {hex.toUpperCase()} — colour {index + 1}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="field">
                      <span className="field-label">Text</span>
                      <select
                        value={contrastText ?? ""}
                        onChange={(event) => setContrastText(event.target.value || null)}
                      >
                        <option value="">Automatic ({bestInk(bg).toUpperCase()})</option>
                        <option value="#ffffff">White</option>
                        <option value="#000000">Black</option>
                        {colors.map((hex, index) => (
                          <option key={`${hex}-${index}`} value={hex}>
                            {hex.toUpperCase()} — colour {index + 1}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div
                    className="preview"
                    style={{ background: bg, color: fg }}
                    aria-label={`Preview of text at ${formatRatio(previewRatio)} contrast`}
                  >
                    <p className="preview-large">Readable, quietly.</p>
                    <p className="preview-body">
                      A palette is only useful when the words on top of it can still be read. This
                      is body text at the ratio shown above.
                    </p>
                    <p className="preview-meta">{formatRatio(previewRatio)} · {previewRating.label}</p>
                  </div>

                  <ul className="check-list">
                    <li data-pass={previewRating.passesAA}>AA body text (4.5:1)</li>
                    <li data-pass={previewRating.passesAAA}>AAA body text (7:1)</li>
                    <li data-pass={previewRating.passesAALarge}>AA large text (3:1)</li>
                  </ul>
                  <p className="footnote">
                    Automatic picks black or white, whichever is more legible on the background.
                  </p>
                </article>
              </div>
            </div>
          )}

          {tab === "export" && (
            <div className="panel" role="tabpanel" id="panel-export" aria-labelledby="tab-export">
              <div className="panel-grid export-grid">
                <article className="card">
                  <div className="card-head plain">
                    <div>
                      <p className="eyebrow">CSS</p>
                      <h2 className="card-title">Variables</h2>
                    </div>
                    <div className="head-actions">
                      <button
                        type="button"
                        className="btn secondary small-btn"
                        onClick={() => void copy(cssExport, "CSS variables copied")}
                      >
                        <Icon name="copy" size={15} /> Copy
                      </button>
                      <button
                        type="button"
                        className="btn secondary small-btn"
                        onClick={() => {
                          downloadFile("palette.css", `${cssExport}\n`, "text/css");
                          showToast("palette.css downloaded");
                        }}
                        aria-label="Download CSS variables"
                      >
                        <Icon name="download" size={15} />
                      </button>
                    </div>
                  </div>
                  <pre className="code">{cssExport}</pre>
                </article>

                <article className="card">
                  <div className="card-head plain">
                    <div>
                      <p className="eyebrow">JSON</p>
                      <h2 className="card-title">Palette data</h2>
                    </div>
                    <div className="head-actions">
                      <button
                        type="button"
                        className="btn secondary small-btn"
                        onClick={() => void copy(jsonExport, "JSON copied")}
                      >
                        <Icon name="copy" size={15} /> Copy
                      </button>
                      <button
                        type="button"
                        className="btn secondary small-btn"
                        onClick={() => {
                          downloadFile("palette.json", jsonExport, "application/json");
                          showToast("palette.json downloaded");
                        }}
                        aria-label="Download JSON palette"
                      >
                        <Icon name="download" size={15} />
                      </button>
                    </div>
                  </div>
                  <pre className="code code-tall">{jsonExport}</pre>
                </article>
              </div>

              <article className="card gradient-card">
                <div className="card-head plain">
                  <div>
                    <p className="eyebrow">CSS gradient</p>
                    <h2 className="card-title">The palette, as a wash</h2>
                  </div>
                  <div className="gradient-controls">
                    <div className="format-switch" role="tablist" aria-label="Gradient type">
                      {(["linear", "radial"] as GradientType[]).map((type) => (
                        <button
                          key={type}
                          type="button"
                          role="tab"
                          aria-selected={gradientType === type}
                          className={`format-tab${gradientType === type ? " is-active" : ""}`}
                          onClick={() => setGradientType(type)}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                    <label className="angle-control" data-disabled={gradientType === "radial"}>
                      <span className="field-label">Angle</span>
                      <input
                        type="range"
                        min={0}
                        max={360}
                        step={5}
                        value={gradientAngle}
                        disabled={gradientType === "radial"}
                        onChange={(event) => setGradientAngle(Number(event.target.value))}
                        aria-label="Gradient angle"
                      />
                      <span className="mono small">{gradientAngle}°</span>
                    </label>
                  </div>
                </div>
                <div className="gradient-preview" style={{ background: gradient }} aria-hidden="true" />
                <div className="gradient-code">
                  <code className="code inline">{gradient}</code>
                  <div className="head-actions">
                    <button
                      type="button"
                      className="btn secondary small-btn"
                      onClick={() => void copy(`background: ${gradient};`, "Gradient CSS copied")}
                    >
                      <Icon name="copy" size={15} /> Copy CSS
                    </button>
                  </div>
                </div>
              </article>
            </div>
          )}

          {tab === "saved" && (
            <div className="panel" role="tabpanel" id="panel-saved" aria-labelledby="tab-saved">
              <article className="card">
                <div className="save-head">
                  <div>
                    <p className="eyebrow">Saved locally</p>
                    <h2 className="card-title">Your palettes</h2>
                    <p className="small muted">
                      Stored in this browser only. No account, no upload.
                    </p>
                  </div>
                  <div className="save-form">
                    <label className="field">
                      <span className="field-label">Name</span>
                      <input
                        type="text"
                        value={saveName}
                        maxLength={48}
                        placeholder={`Palette ${saved.length + 1}`}
                        onChange={(event) => setSaveName(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") saveCurrent();
                        }}
                      />
                    </label>
                    <button type="button" className="btn primary" onClick={saveCurrent}>
                      <Icon name="save" size={16} /> Save current
                    </button>
                  </div>
                </div>

                {saved.length === 0 ? (
                  <div className="empty">
                    <p>Nothing saved yet.</p>
                    <p className="small muted">
                      Press <kbd>S</kbd> or use “Save current” to keep this palette.
                    </p>
                  </div>
                ) : (
                  <ul className="saved-list">
                    {saved.map((entry) => (
                      <li key={entry.id} className="saved-item">
                        {colorBar(entry.colors)}
                        <div className="saved-meta">
                          <p className="saved-name">{entry.name}</p>
                          <p className="small muted">
                            {entry.colors.map((hex) => hex.toUpperCase()).join(" · ")}
                          </p>
                          <p className="small muted">{formatTimestamp(entry.createdAt)}</p>
                        </div>
                        <div className="saved-actions">
                          <button
                            type="button"
                            className="btn secondary small-btn"
                            onClick={() => loadPalette(entry.colors)}
                          >
                            Load
                          </button>
                          <button
                            type="button"
                            className="btn secondary small-btn"
                            onClick={() => void copy(toJson(entry.colors, exportSlug(entry.name)), "JSON copied")}
                            aria-label={`Copy ${entry.name} as JSON`}
                          >
                            <Icon name="copy" size={15} />
                          </button>
                          <button
                            type="button"
                            className="btn secondary small-btn danger"
                            onClick={() => deleteSaved(entry.id)}
                            aria-label={`Delete ${entry.name}`}
                          >
                            <Icon name="trash" size={15} />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            </div>
          )}

          {tab === "history" && (
            <div className="panel" role="tabpanel" id="panel-history" aria-labelledby="tab-history">
              <article className="card">
                <div className="card-head plain">
                  <div>
                    <p className="eyebrow">This session</p>
                    <h2 className="card-title">Palette history</h2>
                  </div>
                  <button
                    type="button"
                    className="btn secondary small-btn"
                    onClick={() => {
                      setHistory([]);
                      showToast("History cleared");
                    }}
                    disabled={history.length === 0}
                  >
                    Clear
                  </button>
                </div>

                {history.length === 0 ? (
                  <div className="empty">
                    <p>History is empty.</p>
                    <p className="small muted">Generate a palette and it will appear here.</p>
                  </div>
                ) : (
                  <ul className="history-list">
                    {history.map((entry) => (
                      <li key={entry.id} className="history-item">
                        {colorBar(entry.colors)}
                        <span className="small muted history-time">
                          {formatTimestamp(entry.createdAt)}
                        </span>
                        <div className="saved-actions">
                          <button
                            type="button"
                            className="btn secondary small-btn"
                            onClick={() => loadPalette(entry.colors)}
                          >
                            Restore
                          </button>
                          <button
                            type="button"
                            className="btn secondary small-btn"
                            onClick={() => void copy(toJson(entry.colors), "JSON copied")}
                            aria-label="Copy palette JSON"
                          >
                            <Icon name="copy" size={15} />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            </div>
          )}
        </section>
      </main>

      <footer className="site-footer">
        <div className="wrap footer-inner">
          <div>
            <p className="footer-mark">PALETTE</p>
            <p className="small muted">Made in Switzerland. No cookies, no trackers.</p>
          </div>
          <div className="shortcuts" aria-label="Keyboard shortcuts">
            <span>
              <kbd>Space</kbd> generate
            </span>
            <span>
              <kbd>L</kbd> lock
            </span>
            <span>
              <kbd>C</kbd> copy
            </span>
            <span>
              <kbd>S</kbd> save
            </span>
            <span>
              <kbd>T</kbd> theme
            </span>
            <span>
              <kbd>1–8</kbd> select
            </span>
            <span>
              <kbd>⌫</kbd> remove
            </span>
          </div>
          <a className="footer-link" href="https://naerdev.ch">
            naerdev.ch
          </a>
        </div>
      </footer>

      <div className={`toast${toast ? " is-visible" : ""}`} role="status" aria-live="polite">
        {toast ? (
          <>
            <Icon name="check" size={15} />
            {toast.message}
          </>
        ) : null}
      </div>
    </div>
  );
}
