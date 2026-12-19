import {
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  THEMES,
  dailyThemeIndex,
  isDifficultyId,
  type DifficultyId,
} from "./grid";

export const SAVE_KEY = "mots-a-plumer-v1";
export const DEFAULT_VOLUME = 60;

const MAX_COUNTER = 1_000_000;
const MAX_TIME_MS = 86_400_000;
const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const HISTORY_LIMIT = 60;
const ACHIEVEMENT_LIMIT = 30;

export interface SaveStats {
  completed: number;
  words: number;
  perfect: number;
  hintsUsed: number;
  noHint: number;
  mistakes: number;
}

export interface ThemeProgress {
  completed: number;
  bestStars: number;
  bestTimes: Partial<Record<DifficultyId, number>>;
  wordsFound: string[];
}

export interface DailyEntry {
  date: string;
  themeIndex: number;
  stars: number;
  timeMs: number;
  hintsUsed: number;
  mistakes: number;
}

export interface DailyState {
  lastDate: string | null;
  streak: number;
  bestStreak: number;
  history: DailyEntry[];
}

export interface CurrentPuzzle {
  id: string;
  themeIndex: number;
  found: string[];
  mode: "daily" | "free";
  difficulty: DifficultyId;
  seedKey: string;
  startedAt: number;
  activeMs: number;
  hintsUsed: number;
  mistakes: number;
  training: boolean;
}

export interface SaveData {
  version: 2;
  soundEnabled: boolean;
  volume: number;
  ambienceEnabled: boolean;
  showTimer: boolean;
  stats: SaveStats;
  themes: Record<string, ThemeProgress>;
  daily: DailyState;
  achievements: string[];
  current: CurrentPuzzle | null;
}

type StorageLike = Pick<Storage, "getItem" | "setItem">;

function defaultThemeProgress(): ThemeProgress {
  return { completed: 0, bestStars: 0, bestTimes: {}, wordsFound: [] };
}

function defaultThemes(): Record<string, ThemeProgress> {
  const themes: Record<string, ThemeProgress> = {};
  for (const theme of THEMES) themes[theme.id] = defaultThemeProgress();
  return themes;
}

export function defaultSave(): SaveData {
  return {
    version: 2,
    soundEnabled: true,
    volume: DEFAULT_VOLUME,
    ambienceEnabled: true,
    showTimer: false,
    stats: { completed: 0, words: 0, perfect: 0, hintsUsed: 0, noHint: 0, mistakes: 0 },
    themes: defaultThemes(),
    daily: { lastDate: null, streak: 0, bestStreak: 0, history: [] },
    achievements: [],
    current: null,
  };
}

function explicitCount(value: unknown, max = MAX_COUNTER): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return 0;
  return Math.min(Math.floor(value), max);
}

function duration(value: unknown): number {
  return explicitCount(value, MAX_TIME_MS);
}

function clampedStars(value: unknown, min: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return min;
  return Math.min(3, Math.max(min, Math.floor(value)));
}

function normalizeThemeIndex(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  const total = THEMES.length;
  return ((Math.trunc(value) % total) + total) % total;
}

function allowedWords(themeIndex: number, difficulty: DifficultyId): Set<string> {
  const size = DIFFICULTIES[difficulty].size;
  return new Set(THEMES[themeIndex].words.filter((word) => word.length <= size));
}

function normalizeThemeProgress(raw: unknown, words: string[]): ThemeProgress {
  const value = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const timesRaw =
    value.bestTimes && typeof value.bestTimes === "object" ? (value.bestTimes as Record<string, unknown>) : {};
  const bestTimes: Partial<Record<DifficultyId, number>> = {};
  for (const difficulty of DIFFICULTY_ORDER) {
    const time = timesRaw[difficulty];
    if (typeof time === "number" && Number.isFinite(time) && time > 0) {
      const ms = Math.min(Math.floor(time), MAX_TIME_MS);
      if (ms > 0) bestTimes[difficulty] = ms;
    }
  }
  const wordSet = new Set(words);
  const wordsFound: string[] = [];
  if (Array.isArray(value.wordsFound)) {
    for (const word of value.wordsFound) {
      if (typeof word === "string" && wordSet.has(word) && !wordsFound.includes(word)) wordsFound.push(word);
    }
  }
  return {
    completed: explicitCount(value.completed),
    bestStars: clampedStars(value.bestStars, 0),
    bestTimes,
    wordsFound,
  };
}

function normalizeThemes(raw: unknown): Record<string, ThemeProgress> {
  const source = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const themes: Record<string, ThemeProgress> = {};
  for (const theme of THEMES) themes[theme.id] = normalizeThemeProgress(source[theme.id], theme.words);
  return themes;
}

function normalizeHistory(raw: unknown): DailyEntry[] {
  if (!Array.isArray(raw)) return [];
  const byDate = new Map<string, DailyEntry>();
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const value = item as Record<string, unknown>;
    if (typeof value.date !== "string" || !DATE_KEY_PATTERN.test(value.date)) continue;
    byDate.set(value.date, {
      date: value.date,
      themeIndex: normalizeThemeIndex(value.themeIndex),
      stars: clampedStars(value.stars, 1),
      timeMs: duration(value.timeMs),
      hintsUsed: explicitCount(value.hintsUsed),
      mistakes: explicitCount(value.mistakes),
    });
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(-HISTORY_LIMIT);
}

function normalizeDaily(raw: unknown): DailyState {
  const value = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const streak = explicitCount(value.streak);
  const bestStreak = Math.max(explicitCount(value.bestStreak), streak);
  const lastDate = typeof value.lastDate === "string" && DATE_KEY_PATTERN.test(value.lastDate) ? value.lastDate : null;
  return { lastDate, streak, bestStreak, history: normalizeHistory(value.history) };
}

function normalizeAchievements(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item !== "string" || item.length === 0 || item.length >= 40) continue;
    if (seen.has(item)) continue;
    seen.add(item);
    if (seen.size >= ACHIEVEMENT_LIMIT) break;
  }
  return [...seen];
}

function normalizeCurrentV2(raw: unknown): CurrentPuzzle | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  const idRaw = typeof value.id === "string" ? value.id.trim() : "";
  const id = idRaw.length > 0 && idRaw.length <= 40 ? idRaw : null;
  if (!id) return null;
  const themeIndex = normalizeThemeIndex(value.themeIndex);
  const mode: CurrentPuzzle["mode"] = value.mode === "daily" ? "daily" : "free";
  const difficulty: DifficultyId = isDifficultyId(value.difficulty) ? value.difficulty : "medium";
  const seedRaw = typeof value.seedKey === "string" ? value.seedKey.trim() : "";
  const seedKey = seedRaw.length > 0 && seedRaw.length <= 80 ? seedRaw : id;
  const startedAt =
    typeof value.startedAt === "number" && Number.isFinite(value.startedAt) && value.startedAt > 0
      ? Math.floor(value.startedAt)
      : 0;
  const allowed = allowedWords(themeIndex, difficulty);
  const found: string[] = [];
  if (Array.isArray(value.found)) {
    for (const word of value.found) {
      if (typeof word === "string" && allowed.has(word) && !found.includes(word)) found.push(word);
    }
  }
  if (found.length === 0 && startedAt === 0) return null;
  return {
    id,
    themeIndex,
    found,
    mode,
    difficulty,
    seedKey,
    startedAt,
    activeMs: duration(value.activeMs),
    hintsUsed: Math.min(explicitCount(value.hintsUsed), DIFFICULTIES[difficulty].maxHints),
    mistakes: explicitCount(value.mistakes),
    training: typeof value.training === "boolean" ? value.training : false,
  };
}

function normalizeCurrentLegacy(raw: unknown): CurrentPuzzle | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  const idRaw = typeof value.id === "string" ? value.id.trim() : "";
  const id = idRaw.length > 0 && idRaw.length <= 40 ? idRaw : null;
  if (!id) return null;
  const themeIndex = normalizeThemeIndex(value.themeIndex);
  const mode: CurrentPuzzle["mode"] = value.mode === "daily" ? "daily" : "free";
  const allowed = allowedWords(themeIndex, "medium");
  const found: string[] = [];
  if (Array.isArray(value.found)) {
    for (const word of value.found) {
      if (typeof word === "string" && allowed.has(word) && !found.includes(word)) found.push(word);
    }
  }
  if (found.length === 0) return null;
  return {
    id,
    themeIndex,
    found,
    mode,
    difficulty: "medium",
    seedKey: id,
    startedAt: 0,
    activeMs: 0,
    hintsUsed: 0,
    mistakes: 0,
    training: false,
  };
}

function normalizeLegacyDaily(raw: unknown): DailyState {
  const history: DailyEntry[] = [];
  const seen = new Set<string>();
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item !== "string" || !DATE_KEY_PATTERN.test(item) || seen.has(item)) continue;
      seen.add(item);
      const [year, month, day] = item.split("-").map(Number);
      history.push({
        date: item,
        themeIndex: dailyThemeIndex(new Date(year, month - 1, day)),
        stars: 1,
        timeMs: 0,
        hintsUsed: 0,
        mistakes: 0,
      });
    }
  }
  history.sort((a, b) => a.date.localeCompare(b.date));
  const kept = history.slice(-HISTORY_LIMIT);
  return {
    lastDate: kept.length > 0 ? kept[kept.length - 1].date : null,
    streak: kept.length > 0 ? 1 : 0,
    bestStreak: kept.length > 0 ? 1 : 0,
    history: kept,
  };
}

function normalizeVolume(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return DEFAULT_VOLUME;
  return Math.min(100, Math.max(0, Math.round(value)));
}

export function normalizeSave(raw: unknown): SaveData {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return defaultSave();
  const data = raw as Record<string, unknown>;
  const stats =
    data.stats && typeof data.stats === "object" ? (data.stats as Record<string, unknown>) : {};
  const soundEnabled = typeof data.soundEnabled === "boolean" ? data.soundEnabled : true;
  const volume = normalizeVolume(data.volume);
  const ambienceEnabled = typeof data.ambienceEnabled === "boolean" ? data.ambienceEnabled : true;
  const showTimer = typeof data.showTimer === "boolean" ? data.showTimer : false;
  if (data.version === 2) {
    return {
      version: 2,
      soundEnabled,
      volume,
      ambienceEnabled,
      showTimer,
      stats: {
        completed: explicitCount(stats.completed),
        words: explicitCount(stats.words),
        perfect: explicitCount(stats.perfect),
        hintsUsed: explicitCount(stats.hintsUsed),
        noHint: explicitCount(stats.noHint),
        mistakes: explicitCount(stats.mistakes),
      },
      themes: normalizeThemes(data.themes),
      daily: normalizeDaily(data.daily),
      achievements: normalizeAchievements(data.achievements),
      current: normalizeCurrentV2(data.current),
    };
  }
  return {
    version: 2,
    soundEnabled,
    volume,
    ambienceEnabled,
    showTimer,
    stats: {
      completed: explicitCount(stats.completed),
      words: explicitCount(stats.words),
      perfect: 0,
      hintsUsed: 0,
      noHint: 0,
      mistakes: 0,
    },
    themes: defaultThemes(),
    daily: normalizeLegacyDaily(data.dailyDone),
    achievements: [],
    current: normalizeCurrentLegacy(data.current),
  };
}

export function resetProgress(save: SaveData, nowKey: string): SaveData {
  return normalizeSave({
    ...save,
    stats: { completed: 0, words: 0, perfect: 0, hintsUsed: 0, noHint: 0, mistakes: 0 },
    themes: defaultThemes(),
    daily: {
      lastDate: save.daily.lastDate === nowKey ? nowKey : null,
      streak: 0,
      bestStreak: 0,
      history: [],
    },
    achievements: [],
  });
}

function defaultStorage(): StorageLike | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadSave(storage: StorageLike | null = defaultStorage()): SaveData {
  try {
    const raw = storage?.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    return normalizeSave(JSON.parse(raw));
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
