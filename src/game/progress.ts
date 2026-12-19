import { DIFFICULTY_ORDER, THEMES, dailyKey, type DifficultyId } from "./grid";
import type { DailyState, SaveData, ThemeProgress } from "./save";

export interface Achievement {
  id: string;
  title: string;
  description: string;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: "first-grid", title: "Première plume", description: "Terminer une première grille." },
  { id: "grids-10", title: "Dix grilles", description: "Terminer dix grilles." },
  { id: "grids-50", title: "Cinquante grilles", description: "Terminer cinquante grilles." },
  { id: "three-stars", title: "Trois étoiles", description: "Terminer une grille sans indice ni erreur." },
  { id: "no-hint", title: "Sans filet", description: "Terminer une grille sans utiliser d'indice." },
  { id: "streak-3", title: "Trois jours de suite", description: "Enchaîner trois grilles du jour de suite." },
  { id: "streak-7", title: "Une semaine fidèle", description: "Enchaîner sept grilles du jour de suite." },
  { id: "all-themes", title: "Tour des thèmes", description: "Terminer au moins une grille de chaque thème." },
  { id: "words-100", title: "Cent mots", description: "Trouver cent mots." },
  { id: "all-difficulties", title: "Touche à tout", description: "Terminer un thème dans chacune des trois difficultés." },
];

export type Stars = 1 | 2 | 3;

export function computeStars(hintsUsed: number, mistakes: number): Stars {
  if (hintsUsed === 0 && mistakes === 0) return 3;
  if (hintsUsed <= 1 && mistakes <= 2) return 2;
  return 1;
}

export function isDailyDone(save: SaveData, dateKey: string): boolean {
  return save.daily.history.some((entry) => entry.date === dateKey);
}

export function previousDateKey(dateKey: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(year, month - 1, day - 1);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function displayStreak(daily: DailyState, todayKey: string): number {
  if (!daily.lastDate) return 0;
  if (daily.lastDate === todayKey || daily.lastDate === previousDateKey(todayKey)) return daily.streak;
  return 0;
}

export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function computeUnlockedAchievements(save: SaveData): string[] {
  const unlocked: string[] = [];
  const { stats, daily, themes } = save;
  if (stats.completed >= 1) unlocked.push("first-grid");
  if (stats.completed >= 10) unlocked.push("grids-10");
  if (stats.completed >= 50) unlocked.push("grids-50");
  if (stats.perfect >= 1) unlocked.push("three-stars");
  if (stats.noHint >= 1) unlocked.push("no-hint");
  if (daily.bestStreak >= 3) unlocked.push("streak-3");
  if (daily.bestStreak >= 7) unlocked.push("streak-7");
  if (THEMES.every((theme) => (themes[theme.id]?.completed ?? 0) >= 1)) unlocked.push("all-themes");
  if (stats.words >= 100) unlocked.push("words-100");
  const allDifficulties = THEMES.some((theme) => {
    const times = themes[theme.id]?.bestTimes ?? {};
    return DIFFICULTY_ORDER.every((difficulty) => {
      const time = times[difficulty];
      return typeof time === "number" && time > 0;
    });
  });
  if (allDifficulties) unlocked.push("all-difficulties");
  return unlocked;
}

export interface AchievementProgress extends Achievement {
  unlocked: boolean;
  current: number;
  target: number;
  ratio: number;
}

export function achievementProgress(save: SaveData): AchievementProgress[] {
  const unlocked = new Set(computeUnlockedAchievements(save));
  const { stats, daily, themes } = save;
  const themesDone = THEMES.filter((theme) => (themes[theme.id]?.completed ?? 0) >= 1).length;
  const bestDifficultyCount = THEMES.reduce((best, theme) => {
    const times = themes[theme.id]?.bestTimes ?? {};
    const count = DIFFICULTY_ORDER.filter((difficulty) => {
      const time = times[difficulty];
      return typeof time === "number" && time > 0;
    }).length;
    return Math.max(best, count);
  }, 0);
  const metrics: Record<string, { current: number; target: number }> = {
    "first-grid": { current: Math.min(stats.completed, 1), target: 1 },
    "grids-10": { current: Math.min(stats.completed, 10), target: 10 },
    "grids-50": { current: Math.min(stats.completed, 50), target: 50 },
    "three-stars": { current: Math.min(stats.perfect, 1), target: 1 },
    "no-hint": { current: Math.min(stats.noHint, 1), target: 1 },
    "streak-3": { current: Math.min(daily.bestStreak, 3), target: 3 },
    "streak-7": { current: Math.min(daily.bestStreak, 7), target: 7 },
    "all-themes": { current: themesDone, target: THEMES.length },
    "words-100": { current: Math.min(stats.words, 100), target: 100 },
    "all-difficulties": { current: bestDifficultyCount, target: DIFFICULTY_ORDER.length },
  };
  return ACHIEVEMENTS.map((achievement) => {
    const entry = metrics[achievement.id] ?? { current: 0, target: 1 };
    const target = Math.max(1, entry.target);
    const current = Math.max(0, Math.min(entry.current, target));
    return {
      ...achievement,
      unlocked: unlocked.has(achievement.id),
      current,
      target,
      ratio: Math.min(1, Math.max(0, current / target)),
    };
  });
}

function defaultThemeProgress(): ThemeProgress {
  return { completed: 0, bestStars: 0, bestTimes: {}, wordsFound: [] };
}

export function recordWordFound(save: SaveData, themeId: string, word: string): SaveData {
  const theme = THEMES.find((candidate) => candidate.id === themeId);
  if (!theme || !theme.words.includes(word)) return save;
  const progress = save.themes[themeId] ?? defaultThemeProgress();
  if (progress.wordsFound.includes(word)) return save;
  const updated: SaveData = {
    ...save,
    stats: { ...save.stats, words: save.stats.words + 1 },
    themes: {
      ...save.themes,
      [themeId]: { ...progress, wordsFound: [...progress.wordsFound, word] },
    },
  };
  return { ...updated, achievements: computeUnlockedAchievements(updated) };
}

export interface CompletionInput {
  mode: "daily" | "free";
  training: boolean;
  themeIndex: number;
  difficulty: DifficultyId;
  stars: Stars;
  timeMs: number;
  hintsUsed: number;
  mistakes: number;
  date?: Date;
}

export function recordCompletion(save: SaveData, input: CompletionInput): SaveData {
  if (input.training) return { ...save, current: null };
  const dateKey = dailyKey(input.date);
  if (input.mode === "daily" && isDailyDone(save, dateKey)) {
    return { ...save, current: null };
  }
  const normalizedThemeIndex = ((input.themeIndex % THEMES.length) + THEMES.length) % THEMES.length;
  const theme = THEMES[normalizedThemeIndex];
  const stats = {
    completed: save.stats.completed + 1,
    words: save.stats.words,
    perfect: save.stats.perfect + (input.stars === 3 ? 1 : 0),
    hintsUsed: save.stats.hintsUsed + input.hintsUsed,
    noHint: save.stats.noHint + (input.hintsUsed === 0 ? 1 : 0),
    mistakes: (save.stats.mistakes ?? 0) + Math.max(0, input.mistakes),
  };
  const previousTheme = save.themes[theme.id] ?? defaultThemeProgress();
  const previousTime = previousTheme.bestTimes[input.difficulty];
  const bestTimes = {
    ...previousTheme.bestTimes,
    [input.difficulty]:
      typeof previousTime === "number" && previousTime > 0
        ? Math.min(previousTime, input.timeMs)
        : input.timeMs,
  };
  const themes = {
    ...save.themes,
    [theme.id]: {
      ...previousTheme,
      completed: previousTheme.completed + 1,
      bestStars: Math.max(previousTheme.bestStars, input.stars),
      bestTimes,
    },
  };
  let daily = save.daily;
  if (input.mode === "daily") {
    const yesterdayKey = previousDateKey(dateKey);
    const streak = daily.lastDate === yesterdayKey ? daily.streak + 1 : daily.lastDate === dateKey ? daily.streak : 1;
    const history = [
      ...daily.history,
      {
        date: dateKey,
        themeIndex: normalizedThemeIndex,
        stars: input.stars,
        timeMs: input.timeMs,
        hintsUsed: input.hintsUsed,
        mistakes: input.mistakes,
      },
    ]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-60);
    daily = {
      lastDate: dateKey,
      streak,
      bestStreak: Math.max(daily.bestStreak, streak),
      history,
    };
  }
  const updated: SaveData = { ...save, stats, themes, daily, current: null };
  return { ...updated, achievements: computeUnlockedAchievements(updated) };
}
