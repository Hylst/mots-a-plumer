import { describe, expect, it } from "vitest";
import { DIFFICULTY_ORDER, THEMES } from "./grid";
import {
  ACHIEVEMENTS,
  computeStars,
  computeUnlockedAchievements,
  displayStreak,
  formatDuration,
  isDailyDone,
  previousDateKey,
  recordCompletion,
  recordWordFound,
  type CompletionInput,
} from "./progress";
import { defaultSave, type DailyState, type SaveData } from "./save";

function withCurrent(save: SaveData): SaveData {
  return {
    ...save,
    current: {
      id: "free-0",
      themeIndex: 0,
      found: [],
      mode: "free",
      difficulty: "medium",
      seedKey: "free-0",
      startedAt: 1000,
      activeMs: 0,
      hintsUsed: 0,
      mistakes: 0,
      training: false,
    },
  };
}

function completion(overrides: Partial<CompletionInput> = {}): CompletionInput {
  return {
    mode: "free",
    training: false,
    themeIndex: 0,
    difficulty: "medium",
    stars: 3,
    timeMs: 42000,
    hintsUsed: 0,
    mistakes: 0,
    date: new Date(2026, 11, 15),
    ...overrides,
  };
}

describe("progression de Mots a Plumer", () => {
  it("attribue les etoiles selon les indices et les erreurs", () => {
    expect(computeStars(0, 0)).toBe(3);
    expect(computeStars(1, 0)).toBe(2);
    expect(computeStars(0, 1)).toBe(2);
    expect(computeStars(1, 2)).toBe(2);
    expect(computeStars(2, 0)).toBe(1);
    expect(computeStars(0, 3)).toBe(1);
    expect(computeStars(1, 3)).toBe(1);
    expect(computeStars(2, 3)).toBe(1);
  });

  it("formate un temps en minutes et secondes", () => {
    expect(formatDuration(0)).toBe("0:00");
    expect(formatDuration(65_400)).toBe("1:05");
    expect(formatDuration(59_999)).toBe("0:59");
    expect(formatDuration(3_600_000)).toBe("60:00");
    expect(formatDuration(-500)).toBe("0:00");
  });

  it("calcule la veille aux bornes de mois, d'annee et de bissextile", () => {
    expect(previousDateKey("2026-01-01")).toBe("2025-12-31");
    expect(previousDateKey("2026-03-01")).toBe("2026-02-28");
    expect(previousDateKey("2024-03-01")).toBe("2024-02-29");
    expect(previousDateKey("2026-12-31")).toBe("2026-12-30");
    expect(previousDateKey("2026-05-01")).toBe("2026-04-30");
  });

  it("affiche la serie selon le jour courant sans ecraser la meilleure serie", () => {
    const base: DailyState = { lastDate: "2026-12-15", streak: 4, bestStreak: 7, history: [] };
    expect(displayStreak(base, "2026-12-15")).toBe(4);
    expect(displayStreak(base, "2026-12-16")).toBe(4);
    expect(displayStreak(base, "2026-12-17")).toBe(0);
    expect(displayStreak({ ...base, lastDate: null }, "2026-12-15")).toBe(0);
    expect(base).toEqual({ lastDate: "2026-12-15", streak: 4, bestStreak: 7, history: [] });
  });

  it("verifie la grille du jour deja terminee", () => {
    const save = defaultSave();
    save.daily.history = [
      { date: "2026-12-15", themeIndex: 0, stars: 2, timeMs: 1000, hintsUsed: 0, mistakes: 0 },
    ];
    expect(isDailyDone(save, "2026-12-15")).toBe(true);
    expect(isDailyDone(save, "2026-12-16")).toBe(false);
  });

  it("ne modifie rien pour un entrainement sauf current", () => {
    const save = withCurrent({
      ...defaultSave(),
      stats: { completed: 2, words: 12, perfect: 1, hintsUsed: 3, noHint: 1 },
    });
    const before = JSON.parse(JSON.stringify(save));
    const after = recordCompletion(save, completion({ training: true, mode: "daily", stars: 1, hintsUsed: 2 }));
    expect(after).toEqual({ ...save, current: null });
    expect(save).toEqual(before);
    expect(after.stats).toEqual(save.stats);
    expect(after.daily).toEqual(save.daily);
    expect(after.themes).toEqual(save.themes);
    expect(after.achievements).toEqual(save.achievements);
  });

  it("enregistre une fin de partie libre et met a jour statistiques, theme et trophees", () => {
    const save = withCurrent(defaultSave());
    const after = recordCompletion(save, completion({ themeIndex: 0, difficulty: "medium", stars: 3, timeMs: 36000 }));
    expect(after.current).toBeNull();
    expect(after.stats).toEqual({ completed: 1, words: 0, perfect: 1, hintsUsed: 0, noHint: 1 });
    expect(after.themes.potager.completed).toBe(1);
    expect(after.themes.potager.bestStars).toBe(3);
    expect(after.themes.potager.bestTimes).toEqual({ medium: 36000 });
    expect(after.daily).toEqual(defaultSave().daily);
    expect(after.achievements).toEqual(["first-grid", "three-stars", "no-hint"]);
  });

  it("compte indice, erreurs et conserve le meilleur temps meme si la suite est moins bonne", () => {
    let save = defaultSave();
    save = recordCompletion(save, completion({ difficulty: "medium", stars: 2, timeMs: 50000, hintsUsed: 1, mistakes: 1 }));
    expect(save.stats).toEqual({ completed: 1, words: 0, perfect: 0, hintsUsed: 1, noHint: 0 });
    expect(save.themes.potager.bestTimes.medium).toBe(50000);
    save = recordCompletion(save, completion({ difficulty: "medium", stars: 1, timeMs: 80000, hintsUsed: 2, mistakes: 4 }));
    expect(save.themes.potager.bestTimes.medium).toBe(50000);
    expect(save.themes.potager.bestStars).toBe(2);
    expect(save.themes.potager.completed).toBe(2);
    expect(save.stats.perfect).toBe(0);
    expect(save.stats.hintsUsed).toBe(3);
    expect(save.stats.noHint).toBe(0);
    save = recordCompletion(save, completion({ difficulty: "medium", stars: 3, timeMs: 30000 }));
    expect(save.themes.potager.bestTimes.medium).toBe(30000);
    expect(save.themes.potager.bestStars).toBe(3);
    save = recordCompletion(save, completion({ difficulty: "easy", timeMs: 45000 }));
    expect(save.themes.potager.bestTimes).toEqual({ easy: 45000, medium: 30000 });
  });

  it("suit la serie quotidienne et ne compte pas deux fois la meme date", () => {
    let save = defaultSave();
    save = recordCompletion(
      save,
      completion({ mode: "daily", date: new Date(2026, 11, 14), stars: 3, timeMs: 60000, themeIndex: 1 }),
    );
    expect(save.daily.lastDate).toBe("2026-12-14");
    expect(save.daily.streak).toBe(1);
    expect(save.daily.bestStreak).toBe(1);
    expect(save.daily.history).toEqual([
      { date: "2026-12-14", themeIndex: 1, stars: 3, timeMs: 60000, hintsUsed: 0, mistakes: 0 },
    ]);
    save = recordCompletion(
      save,
      completion({ mode: "daily", date: new Date(2026, 11, 15), stars: 2, timeMs: 70000, hintsUsed: 1, mistakes: 1 }),
    );
    expect(save.daily.streak).toBe(2);
    expect(save.daily.bestStreak).toBe(2);
    expect(save.daily.history).toHaveLength(2);
    const snapshot = JSON.parse(JSON.stringify(save));
    const replay = recordCompletion(
      save,
      completion({ mode: "daily", date: new Date(2026, 11, 15), stars: 3, timeMs: 1000, themeIndex: 2 }),
    );
    expect(replay).toEqual({ ...save, current: null });
    expect(replay.stats).toEqual(snapshot.stats);
    expect(replay.daily).toEqual(snapshot.daily);
    expect(replay.themes).toEqual(snapshot.themes);
    expect(replay.achievements).toEqual(snapshot.achievements);
    save = recordCompletion(save, completion({ mode: "daily", date: new Date(2026, 11, 17), themeIndex: 2 }));
    expect(save.daily.streak).toBe(1);
    expect(save.daily.bestStreak).toBe(2);
    expect(save.daily.lastDate).toBe("2026-12-17");
  });

  it("passe la serie au mois suivant et plafonne l'historique a soixante jours", () => {
    const dates: string[] = [];
    let cursor = "2026-02-28";
    for (let index = 0; index < 60; index += 1) {
      dates.unshift(cursor);
      cursor = previousDateKey(cursor);
    }
    const oldest = dates[0];
    expect(oldest).toBe("2025-12-31");
    let save = defaultSave();
    save = {
      ...save,
      daily: {
        lastDate: "2026-02-28",
        streak: 5,
        bestStreak: 5,
        history: dates.map((date) => ({
          date,
          themeIndex: 0,
          stars: 1,
          timeMs: 1000,
          hintsUsed: 0,
          mistakes: 0,
        })),
      },
    };
    save = recordCompletion(save, completion({ mode: "daily", date: new Date(2026, 2, 1) }));
    expect(save.daily.streak).toBe(6);
    expect(save.daily.bestStreak).toBe(6);
    expect(save.daily.history).toHaveLength(60);
    expect(save.daily.history[save.daily.history.length - 1].date).toBe("2026-03-01");
    expect(save.daily.history[0].date).toBe("2026-01-01");
    expect(save.daily.history.some((entry) => entry.date === oldest)).toBe(false);
  });

  it("debloque chaque trophee exactement dans sa condition", () => {
    expect(ACHIEVEMENTS.map((achievement) => achievement.id)).toEqual([
      "first-grid",
      "grids-10",
      "grids-50",
      "three-stars",
      "no-hint",
      "streak-3",
      "streak-7",
      "all-themes",
      "words-100",
      "all-difficulties",
    ]);
    for (const achievement of ACHIEVEMENTS) {
      expect(achievement.title.length).toBeGreaterThan(0);
      expect(achievement.description.length).toBeGreaterThan(0);
    }
    const unlocked = (save: SaveData) => computeUnlockedAchievements(save);
    expect(unlocked(defaultSave())).toEqual([]);
    expect(unlocked({ ...defaultSave(), stats: { ...defaultSave().stats, completed: 1 } })).toEqual(["first-grid"]);
    expect(unlocked({ ...defaultSave(), stats: { ...defaultSave().stats, completed: 10 } })).toEqual([
      "first-grid",
      "grids-10",
    ]);
    expect(unlocked({ ...defaultSave(), stats: { ...defaultSave().stats, completed: 50 } })).toEqual([
      "first-grid",
      "grids-10",
      "grids-50",
    ]);
    expect(unlocked({ ...defaultSave(), stats: { ...defaultSave().stats, perfect: 1 } })).toEqual(["three-stars"]);
    expect(unlocked({ ...defaultSave(), stats: { ...defaultSave().stats, noHint: 1 } })).toEqual(["no-hint"]);
    expect(unlocked({ ...defaultSave(), daily: { ...defaultSave().daily, bestStreak: 3 } })).toEqual(["streak-3"]);
    expect(unlocked({ ...defaultSave(), daily: { ...defaultSave().daily, bestStreak: 7 } })).toEqual([
      "streak-3",
      "streak-7",
    ]);
    expect(unlocked({ ...defaultSave(), stats: { ...defaultSave().stats, words: 100 } })).toEqual(["words-100"]);
    const themes = { ...defaultSave().themes };
    for (const theme of THEMES) themes[theme.id] = { ...themes[theme.id], completed: 1 };
    expect(unlocked({ ...defaultSave(), themes })).toEqual(["all-themes"]);
    const almost = { ...defaultSave().themes };
    for (const theme of THEMES.slice(0, -1)) almost[theme.id] = { ...almost[theme.id], completed: 1 };
    expect(unlocked({ ...defaultSave(), themes: almost })).not.toContain("all-themes");
    const withTimes = { ...defaultSave().themes };
    withTimes.potager = {
      ...withTimes.potager,
      bestTimes: { easy: 1000, medium: 2000, hard: 3000 },
    };
    expect(unlocked({ ...defaultSave(), themes: withTimes })).toEqual(["all-difficulties"]);
    const incompleteTimes = { ...defaultSave().themes };
    incompleteTimes.potager = { ...incompleteTimes.potager, bestTimes: { easy: 1000, medium: 2000 } };
    const splitTimes = { ...defaultSave().themes };
    splitTimes.potager = { ...splitTimes.potager, bestTimes: { easy: 1000 } };
    splitTimes.foret = { ...splitTimes.foret, bestTimes: { medium: 2000, hard: 3000 } };
    expect(unlocked({ ...defaultSave(), themes: incompleteTimes })).not.toContain("all-difficulties");
    expect(unlocked({ ...defaultSave(), themes: splitTimes })).not.toContain("all-difficulties");
    expect(DIFFICULTY_ORDER).toHaveLength(3);
  });

  it("enregistre un mot trouve de facon idempotente sans toucher current", () => {
    const save = withCurrent(defaultSave());
    const first = recordWordFound(save, "potager", "RADIS");
    expect(first.stats.words).toBe(1);
    expect(first.themes.potager.wordsFound).toEqual(["RADIS"]);
    expect(first.current).toEqual(save.current);
    expect(first.achievements).toEqual([]);
    expect(save.stats.words).toBe(0);
    expect(save.themes.potager.wordsFound).toEqual([]);
    const second = recordWordFound(first, "potager", "RADIS");
    expect(second.stats.words).toBe(1);
    expect(second.themes.potager.wordsFound).toEqual(["RADIS"]);
    expect(recordWordFound(first, "potager", "INCONNU").stats.words).toBe(1);
    expect(recordWordFound(first, "inconnu", "RADIS").stats.words).toBe(1);
    let many = defaultSave();
    many = { ...many, stats: { ...many.stats, words: 99 } };
    for (const word of THEMES[0].words) {
      many = recordWordFound(many, "potager", word);
    }
    expect(many.stats.words).toBe(109);
    expect(many.themes.potager.wordsFound).toEqual(THEMES[0].words);
    expect(many.achievements).toContain("words-100");
  });

  it("enregistre les trophees all-themes et all-difficulties lors des fins", () => {
    let save = defaultSave();
    for (let index = 0; index < THEMES.length; index += 1) {
      save = recordCompletion(save, completion({ themeIndex: index }));
    }
    expect(save.achievements).toContain("all-themes");
    expect(save.achievements).toContain("grids-10");
    let difficult = defaultSave();
    for (const difficulty of DIFFICULTY_ORDER) {
      difficult = recordCompletion(difficult, completion({ themeIndex: 0, difficulty }));
    }
    expect(difficult.achievements).toContain("all-difficulties");
    expect(difficult.themes.potager.completed).toBe(3);
  });
});
