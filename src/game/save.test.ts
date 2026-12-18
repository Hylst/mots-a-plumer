import { describe, expect, it } from "vitest";
import { SAVE_KEY, defaultSave, loadSave, normalizeSave, persistSave } from "./save";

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
    expect(loadSave(memoryStorage(), ["RADIS"])).toEqual(defaultSave());
  });

  it("ignore les donnees abimees et les types inattendus", () => {
    expect(loadSave(memoryStorage({ [SAVE_KEY]: "{broken" }), [])).toEqual(defaultSave());
    expect(normalizeSave(null)).toEqual(defaultSave());
    expect(normalizeSave({ soundEnabled: "oui", stats: { completed: -3, words: "x" }, current: 4 })).toEqual(defaultSave());
  });

  it("migre une sauvegarde 1.0.0 sans dailyDone ni startedAt", () => {
    const save = normalizeSave(
      {
        version: 1,
        soundEnabled: true,
        stats: { completed: 3, words: 18 },
        current: { id: "free-0", themeIndex: 0, found: ["RADIS"], mode: "free" },
      },
      ["RADIS", "CAROTTE"],
    );
    expect(save.dailyDone).toEqual([]);
    expect(save.stats).toEqual({ completed: 3, words: 18 });
    expect(save.current).toEqual({ id: "free-0", themeIndex: 0, found: ["RADIS"], mode: "free", startedAt: 0 });
  });

  it("filtre les mots inconnus et garde une grille en cours valide", () => {
    const save = normalizeSave(
      {
        version: 7,
        soundEnabled: false,
        stats: { completed: 2, words: 9.8 },
        current: { id: "free-0", themeIndex: -4, mode: "daily", found: ["RADIS", "RADIS", "INCONNU", 12] },
      },
      ["RADIS", "CAROTTE"],
    );
    expect(save.soundEnabled).toBe(false);
    expect(save.stats).toEqual({ completed: 2, words: 9 });
    expect(save.current).toEqual({ id: "free-0", themeIndex: 0, mode: "daily", found: ["RADIS"], startedAt: 0 });
  });

  it("efface une grille en cours sans mot valide", () => {
    const save = normalizeSave({ current: { id: "free-0", themeIndex: 0, mode: "free", found: ["ZZZ"] } }, ["RADIS"]);
    expect(save.current).toBeNull();
  });

  it("complete dailyDone par defaut et filtre les dates invalides", () => {
    expect(defaultSave().dailyDone).toEqual([]);
    const save = normalizeSave({
      dailyDone: ["2026-12-15", "pas-une-date", "2026-12-15", 42, "2026-1-05", "2026-12-16"],
    });
    expect(save.dailyDone).toEqual(["2026-12-15", "2026-12-16"]);
  });

  it("plafonne dailyDone aux 60 dernieres dates triees", () => {
    const dates = Array.from({ length: 80 }, (_, index) => {
      const day = String((index % 28) + 1).padStart(2, "0");
      const month = String((Math.floor(index / 28) % 12) + 1).padStart(2, "0");
      return `2026-${month}-${day}`;
    });
    const save = normalizeSave({ dailyDone: dates });
    expect(save.dailyDone).toHaveLength(60);
    const sorted = [...new Set(dates)].sort();
    expect(save.dailyDone).toEqual(sorted.slice(-60));
  });

  it("garde une grille en cours sans mot si startedAt est valide", () => {
    const save = normalizeSave({
      current: { id: "daily-2026-12-15", themeIndex: 0, mode: "daily", found: [], startedAt: 123456 },
    });
    expect(save.current).toEqual({
      id: "daily-2026-12-15",
      themeIndex: 0,
      mode: "daily",
      found: [],
      startedAt: 123456,
    });
  });

  it("efface une grille en cours sans mot ni startedAt", () => {
    const save = normalizeSave({
      current: { id: "daily-2026-12-15", themeIndex: 0, mode: "daily", found: [], startedAt: 0 },
    });
    expect(save.current).toBeNull();
  });

  it("borne startedAt invalide a zero et garde les mots trouves", () => {
    const save = normalizeSave(
      {
        current: {
          id: "free-12",
          themeIndex: 2,
          mode: "free",
          found: ["RADIS"],
          startedAt: -45,
        },
      },
      ["RADIS"],
    );
    expect(save.current?.startedAt).toBe(0);
    expect(save.current?.found).toEqual(["RADIS"]);
  });

  it("persiste et resiste a un stockage en panne", () => {
    const storage = memoryStorage();
    const data = { version: 1 as const, soundEnabled: false, stats: { completed: 1, words: 6 }, dailyDone: ["2026-12-15"], current: null };
    persistSave(data, storage);
    expect(loadSave(storage, ["RADIS"])).toEqual(data);
    const broken = {
      getItem: () => {
        throw new Error("non");
      },
      setItem: () => {
        throw new Error("non");
      },
    };
    expect(loadSave(broken, [])).toEqual(defaultSave());
    expect(() => persistSave(data, broken)).not.toThrow();
  });
});
