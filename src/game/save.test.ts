import { describe, expect, it } from "vitest";
import { THEMES, dailyThemeIndex } from "./grid";
import { SAVE_KEY, defaultSave, loadSave, normalizeSave, persistSave, resetProgress, type SaveData } from "./save";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
}

describe("sauvegarde de Mots a Plumer", () => {
  it("demarre proprement sans sauvegarde", () => {
    const storage = memoryStorage();
    expect(loadSave(storage)).toEqual(defaultSave());
    const base = defaultSave();
    expect(base.version).toBe(2);
    expect(base.soundEnabled).toBe(true);
    expect(base.volume).toBe(60);
    expect(base.ambienceEnabled).toBe(true);
    expect(base.stats).toEqual({ completed: 0, words: 0, perfect: 0, hintsUsed: 0, noHint: 0, mistakes: 0 });
    expect(base.daily).toEqual({ lastDate: null, streak: 0, bestStreak: 0, history: [] });
    expect(base.achievements).toEqual([]);
    expect(base.current).toBeNull();
    expect(Object.keys(base.themes)).toEqual(THEMES.map((theme) => theme.id));
    for (const theme of THEMES) {
      expect(base.themes[theme.id]).toEqual({ completed: 0, bestStars: 0, bestTimes: {}, wordsFound: [] });
    }
  });

  it("ignore les donnees abimees et les types inattendus", () => {
    expect(loadSave(memoryStorage({ [SAVE_KEY]: "{broken" }))).toEqual(defaultSave());
    expect(normalizeSave(null)).toEqual(defaultSave());
    expect(normalizeSave(42)).toEqual(defaultSave());
    expect(normalizeSave({ soundEnabled: "oui", stats: { completed: -3, words: "x" }, current: 4 })).toEqual(defaultSave());
  });

  it("migre une sauvegarde version 1 complete vers la version 2", () => {
    const save = normalizeSave({
      version: 1,
      soundEnabled: false,
      stats: { completed: 2, words: 9 },
      current: { id: "free-0", themeIndex: 0, found: ["RADIS"], mode: "free" },
    });
    expect(save.version).toBe(2);
    expect(save.soundEnabled).toBe(false);
    expect(save.stats).toEqual({ completed: 2, words: 9, perfect: 0, hintsUsed: 0, noHint: 0, mistakes: 0 });
    expect(save.current).toEqual({
      id: "free-0",
      themeIndex: 0,
      found: ["RADIS"],
      mode: "free",
      difficulty: "medium",
      seedKey: "free-0",
      startedAt: 0,
      activeMs: 0,
      hintsUsed: 0,
      mistakes: 0,
      training: false,
    });
    expect(save.themes).toEqual(defaultSave().themes);
    expect(save.daily).toEqual(defaultSave().daily);
    expect(save.achievements).toEqual([]);
  });

  it("efface une grille version 1 sans mot valide", () => {
    const save = normalizeSave({
      version: 1,
      current: { id: "free-0", themeIndex: 0, found: ["ZZZ"], mode: "free", startedAt: 12345 },
    });
    expect(save.current).toBeNull();
    const empty = normalizeSave({
      version: 1,
      current: { id: "free-0", themeIndex: 0, found: [], mode: "free", startedAt: 12345 },
    });
    expect(empty.current).toBeNull();
  });

  it("migre dailyDone du lot 0 vers l'historique du jour", () => {
    const save = normalizeSave({
      version: 1,
      soundEnabled: true,
      stats: { completed: 1, words: 6 },
      dailyDone: ["2026-12-15", "pas-une-date", "2026-12-15"],
    });
    expect(save.daily).toEqual({
      lastDate: "2026-12-15",
      streak: 1,
      bestStreak: 1,
      history: [
        {
          date: "2026-12-15",
          themeIndex: dailyThemeIndex(new Date(2026, 11, 15)),
          stars: 1,
          timeMs: 0,
          hintsUsed: 0,
          mistakes: 0,
        },
      ],
    });
    expect(save.version).toBe(2);
  });

  it("normalise une sauvegarde version 2 corrompue sans exception", () => {
    const history = Array.from({ length: 80 }, (_, index) => ({
      date: `2026-${String(Math.floor(index / 28) + 1).padStart(2, "0")}-${String((index % 28) + 1).padStart(2, "0")}`,
      themeIndex: index,
      stars: (index % 3) + 1,
      timeMs: index * 1000,
      hintsUsed: 1,
      mistakes: 0,
    }));
    history[0] = { ...history[0], themeIndex: -3, stars: 9, timeMs: -500, hintsUsed: -2, mistakes: -1 };
    const achievements = Array.from({ length: 40 }, (_, index) => `trophee-${index}`);
    achievements.splice(0, 40, "first-grid", "first-grid", "", "x".repeat(40), ...achievements.slice(4, 40));
    const save = normalizeSave({
      version: 2,
      soundEnabled: "oui",
      stats: { completed: -4, words: 1e12, perfect: 2.7, hintsUsed: "x", noHint: 5, mistakes: -3 },
      themes: {
        potager: {
          completed: -2,
          bestStars: 9,
          bestTimes: { easy: -10, medium: 0, hard: 1.234567890123e12, expert: 50 },
          wordsFound: ["RADIS", "RADIS", "INCONNU", 3],
        },
        inconnu: { completed: 4 },
      },
      daily: {
        lastDate: "n-importe-quoi",
        streak: -2,
        bestStreak: 1,
        history,
      },
      achievements,
      current: { id: "  ", themeIndex: 0, mode: "free", found: ["RADIS"] },
    });
    expect(save.version).toBe(2);
    expect(save.soundEnabled).toBe(true);
    expect(save.stats).toEqual({ completed: 0, words: 1_000_000, perfect: 2, hintsUsed: 0, noHint: 5, mistakes: 0 });
    expect(Object.keys(save.themes).sort()).toEqual(THEMES.map((theme) => theme.id).sort());
    expect(save.themes.potager).toEqual({
      completed: 0,
      bestStars: 3,
      bestTimes: { hard: 86_400_000 },
      wordsFound: ["RADIS"],
    });
    expect(save.daily.lastDate).toBeNull();
    expect(save.daily.streak).toBe(0);
    expect(save.daily.bestStreak).toBe(1);
    expect(save.daily.history).toHaveLength(60);
    expect(save.daily.history[0].date).toBe("2026-01-21");
    expect(save.daily.history[save.daily.history.length - 1].date).toBe("2026-03-24");
    for (const entry of save.daily.history) {
      expect(entry.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(entry.themeIndex).toBeGreaterThanOrEqual(0);
      expect(entry.themeIndex).toBeLessThan(THEMES.length);
      expect(entry.stars).toBeGreaterThanOrEqual(1);
      expect(entry.stars).toBeLessThanOrEqual(3);
      expect(entry.timeMs).toBeGreaterThanOrEqual(0);
      expect(entry.timeMs).toBeLessThanOrEqual(86_400_000);
      expect(entry.hintsUsed).toBeGreaterThanOrEqual(0);
      expect(entry.mistakes).toBeGreaterThanOrEqual(0);
    }
    expect(save.achievements).toHaveLength(30);
    expect(save.achievements[0]).toBe("first-grid");
    expect(new Set(save.achievements).size).toBe(30);
    expect(save.achievements).not.toContain("");
    expect(save.achievements).not.toContain("x".repeat(40));
    expect(save.current).toBeNull();
  });

  it("resout les doublons de date par la derniere entree et borne la serie", () => {
    const save = normalizeSave({
      version: 2,
      daily: {
        lastDate: "2026-12-15",
        streak: 9,
        bestStreak: 2,
        history: [
          { date: "2026-12-15", themeIndex: 0, stars: 1, timeMs: 1000, hintsUsed: 0, mistakes: 0 },
          { date: "2026-12-15", themeIndex: 2, stars: 3, timeMs: 2000, hintsUsed: 1, mistakes: 2 },
          { date: "2026-12-14", themeIndex: -1, stars: 2, timeMs: 3000, hintsUsed: 0, mistakes: 0 },
        ],
      },
    });
    expect(save.daily.history).toEqual([
      { date: "2026-12-14", themeIndex: THEMES.length - 1, stars: 2, timeMs: 3000, hintsUsed: 0, mistakes: 0 },
      { date: "2026-12-15", themeIndex: 2, stars: 3, timeMs: 2000, hintsUsed: 1, mistakes: 2 },
    ]);
    expect(save.daily.lastDate).toBe("2026-12-15");
    expect(save.daily.streak).toBe(9);
    expect(save.daily.bestStreak).toBe(9);
  });

  it("complete les themes manquants et filtre les mots et temps invalides", () => {
    const save = normalizeSave({
      version: 2,
      themes: {
        foret: { completed: 2, bestStars: 2, bestTimes: { easy: 12000, hard: 34000 }, wordsFound: ["SAPIN", "INCONNU"] },
      },
    });
    expect(Object.keys(save.themes)).toHaveLength(THEMES.length);
    expect(save.themes.foret).toEqual({
      completed: 2,
      bestStars: 2,
      bestTimes: { easy: 12000, hard: 34000 },
      wordsFound: ["SAPIN"],
    });
    expect(save.themes.montagne).toEqual({ completed: 0, bestStars: 0, bestTimes: {}, wordsFound: [] });
    expect(save.themes.verger).toEqual({ completed: 0, bestStars: 0, bestTimes: {}, wordsFound: [] });
    expect(save.themes.musique).toEqual({ completed: 0, bestStars: 0, bestTimes: {}, wordsFound: [] });
  });

  it("garde le carnet des mots decouverts entre deux chargements", () => {
    const save = normalizeSave({
      version: 2,
      themes: {
        verger: { completed: 1, bestStars: 2, wordsFound: ["POMME", "CERISE", "INCONNU"] },
        musique: { wordsFound: ["VIOLON"] },
      },
    });
    expect(save.themes.verger.wordsFound).toEqual(["POMME", "CERISE"]);
    expect(save.themes.musique.wordsFound).toEqual(["VIOLON"]);
  });

  it("normalise la grille en cours version 2 et son seuil de reprise", () => {
    const kept = normalizeSave({
      version: 2,
      current: {
        id: "daily-2026-12-15",
        themeIndex: 0,
        mode: "daily",
        found: [],
        startedAt: 123456,
        difficulty: "hard",
        seedKey: "",
        activeMs: 999_999_999,
        hintsUsed: 9,
        mistakes: -2,
        training: "oui",
      },
    });
    expect(kept.current).toEqual({
      id: "daily-2026-12-15",
      themeIndex: 0,
      found: [],
      mode: "daily",
      difficulty: "hard",
      seedKey: "daily-2026-12-15",
      startedAt: 123456,
      activeMs: 86_400_000,
      hintsUsed: 1,
      mistakes: 0,
      training: false,
    });
    const cleared = normalizeSave({
      version: 2,
      current: { id: "daily-2026-12-15", themeIndex: 0, mode: "daily", found: [], startedAt: 0 },
    });
    expect(cleared.current).toBeNull();
    const filtered = normalizeSave({
      version: 2,
      current: {
        id: "free-0",
        themeIndex: 0,
        mode: "free",
        found: ["RADIS", "RADIS", "INCONNU", 12],
        startedAt: 42,
        difficulty: "inconnue",
        seedKey: "x".repeat(81),
      },
    });
    expect(filtered.current?.difficulty).toBe("medium");
    expect(filtered.current?.seedKey).toBe("free-0");
    expect(filtered.current?.found).toEqual(["RADIS"]);
  });

  it("normalise les reglages audio et retombe sur les defauts", () => {
    expect(normalizeSave({ version: 2 }).volume).toBe(60);
    expect(normalizeSave({ version: 2 }).ambienceEnabled).toBe(true);
    expect(normalizeSave({ version: 2, volume: Number.NaN }).volume).toBe(60);
    expect(normalizeSave({ version: 2, volume: "70" }).volume).toBe(60);
    expect(normalizeSave({ version: 2, volume: -20 }).volume).toBe(0);
    expect(normalizeSave({ version: 2, volume: 250 }).volume).toBe(100);
    expect(normalizeSave({ version: 2, volume: 42.6 }).volume).toBe(43);
    expect(normalizeSave({ version: 2, volume: 0 }).volume).toBe(0);
    expect(normalizeSave({ version: 2, ambienceEnabled: "non" }).ambienceEnabled).toBe(true);
    expect(normalizeSave({ version: 2, ambienceEnabled: false }).ambienceEnabled).toBe(false);
    const migrated = normalizeSave({ version: 1, volume: 35, ambienceEnabled: false });
    expect(migrated.volume).toBe(35);
    expect(migrated.ambienceEnabled).toBe(false);
    expect(migrated.version).toBe(2);
  });

  it("conserve les reglages audio dans les sauvegardes existantes et l'aller-retour", () => {
    const storage = memoryStorage({
      [SAVE_KEY]: JSON.stringify({
        version: 2,
        soundEnabled: false,
        stats: { completed: 3, words: 12, perfect: 1, hintsUsed: 2, noHint: 2, mistakes: 3 },
        achievements: ["first-grid"],
      }),
    });
    const loaded = loadSave(storage);
    expect(loaded.soundEnabled).toBe(false);
    expect(loaded.stats.completed).toBe(3);
    expect(loaded.volume).toBe(60);
    expect(loaded.ambienceEnabled).toBe(true);
    expect(loaded.achievements).toEqual(["first-grid"]);

    const custom = { ...defaultSave(), volume: 35, ambienceEnabled: false };
    persistSave(custom, storage);
    const roundTrip = loadSave(storage);
    expect(roundTrip.volume).toBe(35);
    expect(roundTrip.ambienceEnabled).toBe(false);
  });

  it("persiste une forme normalisee et resiste a un stockage en panne", () => {
    const storage = memoryStorage();
    const base = defaultSave();
    const data: SaveData = {
      ...base,
      soundEnabled: false,
      stats: { completed: -3, words: 14.9, perfect: 1, hintsUsed: 2, noHint: 3, mistakes: 4 },
      current: {
        id: "free-12",
        themeIndex: 2,
        found: ["LAMPE"],
        mode: "free",
        difficulty: "easy",
        seedKey: "free-x",
        startedAt: 1000,
        activeMs: 500,
        hintsUsed: 0,
        mistakes: 0,
        training: false,
      },
    };
    persistSave(data, storage);
    const stored = JSON.parse(storage.data.get(SAVE_KEY) ?? "{}");
    expect(stored.version).toBe(2);
    expect(stored.stats.completed).toBe(0);
    expect(stored.stats.words).toBe(14);
    expect(stored.stats.mistakes).toBe(4);
    expect(loadSave(storage)).toEqual(normalizeSave(data));
    const broken = {
      getItem: () => {
        throw new Error("non");
      },
      setItem: () => {
        throw new Error("non");
      },
    };
    expect(loadSave(broken)).toEqual(defaultSave());
    expect(() => persistSave(data, broken)).not.toThrow();
  });

  it("normalise l'affichage du chrono et le conserve", () => {
    expect(defaultSave().showTimer).toBe(false);
    expect(normalizeSave({ version: 2 }).showTimer).toBe(false);
    expect(normalizeSave({ version: 2, showTimer: "oui" }).showTimer).toBe(false);
    expect(normalizeSave({ version: 2, showTimer: 1 }).showTimer).toBe(false);
    expect(normalizeSave({ version: 2, showTimer: true }).showTimer).toBe(true);
    expect(normalizeSave({ version: 2, showTimer: false }).showTimer).toBe(false);
    expect(normalizeSave({ version: 1, showTimer: true }).showTimer).toBe(true);
    const storage = memoryStorage();
    persistSave({ ...defaultSave(), showTimer: true }, storage);
    expect(loadSave(storage).showTimer).toBe(true);
  });

  it("reinitialise la progression sans toucher aux reglages ni a la date du jour", () => {
    const full: SaveData = {
      ...defaultSave(),
      soundEnabled: false,
      volume: 35,
      ambienceEnabled: false,
      showTimer: true,
      stats: { completed: 12, words: 80, perfect: 3, hintsUsed: 5, noHint: 7, mistakes: 9 },
      themes: {
        ...defaultSave().themes,
        potager: { completed: 4, bestStars: 3, bestTimes: { easy: 12000 }, wordsFound: ["RADIS"] },
      },
      daily: {
        lastDate: "2026-12-19",
        streak: 4,
        bestStreak: 6,
        history: [
          { date: "2026-12-18", themeIndex: 0, stars: 3, timeMs: 20000, hintsUsed: 0, mistakes: 0 },
          { date: "2026-12-19", themeIndex: 1, stars: 2, timeMs: 30000, hintsUsed: 1, mistakes: 0 },
        ],
      },
      achievements: ["first-grid", "streak-3"],
      current: {
        id: "free-0",
        themeIndex: 0,
        found: ["RADIS"],
        mode: "free",
        difficulty: "easy",
        seedKey: "free-0",
        startedAt: 42,
        activeMs: 5000,
        hintsUsed: 0,
        mistakes: 0,
        training: false,
      },
    };
    const reset = resetProgress(full, "2026-12-19");
    expect(reset.version).toBe(2);
    expect(reset.stats).toEqual({ completed: 0, words: 0, perfect: 0, hintsUsed: 0, noHint: 0, mistakes: 0 });
    expect(reset.themes).toEqual(defaultSave().themes);
    expect(reset.achievements).toEqual([]);
    expect(reset.daily).toEqual({ lastDate: "2026-12-19", streak: 0, bestStreak: 0, history: [] });
    expect(reset.soundEnabled).toBe(false);
    expect(reset.volume).toBe(35);
    expect(reset.ambienceEnabled).toBe(false);
    expect(reset.showTimer).toBe(true);
    expect(reset.current).toEqual(full.current);
    const otherDay = resetProgress(full, "2026-12-20");
    expect(otherDay.daily).toEqual({ lastDate: null, streak: 0, bestStreak: 0, history: [] });
    expect(otherDay.soundEnabled).toBe(false);
  });
});
