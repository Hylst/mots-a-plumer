export const SAVE_KEY = "mots-a-plumer-v1";

export interface SaveStats {
  completed: number;
  words: number;
}

export interface CurrentPuzzle {
  id: string;
  themeIndex: number;
  found: string[];
  mode: "daily" | "free";
  startedAt: number;
}

export interface SaveData {
  version: 1;
  soundEnabled: boolean;
  stats: SaveStats;
  dailyDone: string[];
  current: CurrentPuzzle | null;
}

type StorageLike = Pick<Storage, "getItem" | "setItem">;

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function defaultSave(): SaveData {
  return { version: 1, soundEnabled: true, stats: { completed: 0, words: 0 }, dailyDone: [], current: null };
}

function count(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

function normalizeDailyDone(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const dates = new Set<string>();
  for (const item of value) {
    if (typeof item === "string" && DATE_KEY_PATTERN.test(item)) dates.add(item);
  }
  return [...dates].sort().slice(-60);
}

export function normalizeSave(raw: unknown, validWords: string[] = []): SaveData {
  const base = defaultSave();
  if (!raw || typeof raw !== "object") return base;
  const data = raw as Record<string, unknown>;
  const stats = data.stats && typeof data.stats === "object" ? (data.stats as Record<string, unknown>) : {};
  let current: CurrentPuzzle | null = null;
  if (data.current && typeof data.current === "object") {
    const value = data.current as Record<string, unknown>;
    const id = typeof value.id === "string" && value.id.length > 0 && value.id.length <= 40 ? value.id : null;
    const themeIndex = typeof value.themeIndex === "number" && Number.isFinite(value.themeIndex) ? Math.max(0, Math.floor(value.themeIndex)) : 0;
    const mode = value.mode === "daily" ? "daily" : "free";
    const foundRaw = Array.isArray(value.found) ? value.found.filter((item): item is string => typeof item === "string") : [];
    const pool = validWords.length ? new Set(validWords) : null;
    const found = [...new Set(foundRaw.filter((word) => !pool || pool.has(word)))];
    const startedAt = count(value.startedAt);
    if (id && (found.length > 0 || startedAt > 0)) current = { id, themeIndex, found, mode, startedAt };
  }
  return {
    version: 1,
    soundEnabled: typeof data.soundEnabled === "boolean" ? data.soundEnabled : true,
    stats: { completed: count(stats.completed), words: count(stats.words) },
    dailyDone: normalizeDailyDone(data.dailyDone),
    current,
  };
}

function defaultStorage(): StorageLike | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadSave(storage: StorageLike | null = defaultStorage(), validWords: string[] = []): SaveData {
  try {
    const raw = storage?.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    return normalizeSave(JSON.parse(raw), validWords);
  } catch {
    return defaultSave();
  }
}

export function persistSave(data: SaveData, storage: StorageLike | null = defaultStorage()): void {
  try {
    storage?.setItem(SAVE_KEY, JSON.stringify(normalizeSave(data)));
  } catch {
    /* stockage indisponible */
  }
}
