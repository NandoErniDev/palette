import { normalizeHex } from "./convert";

export interface SavedPalette {
  id: string;
  name: string;
  colors: string[];
  createdAt: number;
}

export interface HistoryEntry {
  id: string;
  colors: string[];
  createdAt: number;
}

export const STORAGE_KEYS = {
  saved: "palette.saved.v1",
  history: "palette.history.v1",
  theme: "palette.theme.v1",
} as const;

export type ThemePreference = "system" | "light" | "dark";

function storage(): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readStorage<T>(key: string, fallback: T): T {
  const store = storage();
  if (!store) return fallback;
  try {
    const raw = store.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStorage(key: string, value: unknown): void {
  const store = storage();
  if (!store) return;
  try {
    store.setItem(key, JSON.stringify(value));
  } catch {
    /* storage can be full or blocked; the app keeps working in memory */
  }
}

export function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function isColorList(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    value.every((item) => typeof item === "string" && normalizeHex(item) !== null)
  );
}

export function loadSavedPalettes(): SavedPalette[] {
  const raw = readStorage<unknown>(STORAGE_KEYS.saved, []);
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((entry): entry is SavedPalette => {
      if (!entry || typeof entry !== "object") return false;
      const candidate = entry as Partial<SavedPalette>;
      return (
        typeof candidate.id === "string" &&
        typeof candidate.name === "string" &&
        isColorList(candidate.colors)
      );
    })
    .map((entry) => ({ ...entry, createdAt: entry.createdAt ?? Date.now() }))
    .slice(0, 60);
}

export function loadHistory(): HistoryEntry[] {
  const raw = readStorage<unknown>(STORAGE_KEYS.history, []);
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((entry): entry is HistoryEntry => {
      if (!entry || typeof entry !== "object") return false;
      const candidate = entry as Partial<HistoryEntry>;
      return typeof candidate.id === "string" && isColorList(candidate.colors);
    })
    .map((entry) => ({ ...entry, createdAt: entry.createdAt ?? Date.now() }))
    .slice(0, 40);
}

export function loadTheme(): ThemePreference {
  const value = readStorage<string>(STORAGE_KEYS.theme, "system");
  return value === "light" || value === "dark" ? value : "system";
}
