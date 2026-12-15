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
    expect(save.current).toEqual({ id: "free-0", themeIndex: 0, mode: "daily", found: ["RADIS"] });
  });

  it("efface une grille en cours sans mot valide", () => {
    const save = normalizeSave({ current: { id: "free-0", themeIndex: 0, mode: "free", found: ["ZZZ"] } }, ["RADIS"]);
    expect(save.current).toBeNull();
  });

  it("persiste et resiste a un stockage en panne", () => {
    const storage = memoryStorage();
    const data = { version: 1 as const, soundEnabled: false, stats: { completed: 1, words: 6 }, current: null };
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
