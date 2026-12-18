import { describe, expect, it } from "vitest";
import {
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  GRID_SIZE,
  THEMES,
  cellsAligned,
  cellsToWord,
  dailyKey,
  dailyPuzzleId,
  dailyThemeIndex,
  directionLabel,
  generateGrid,
  isDailyId,
  isDifficultyId,
  lineCells,
  matchWord,
  type DifficultyId,
} from "./grid";

describe("grilles de Mots a Plumer", () => {
  it("propose douze themes de dix mots de trois a sept lettres", () => {
    expect(THEMES).toHaveLength(12);
    for (const theme of THEMES) {
      expect(theme.words).toHaveLength(10);
      expect(new Set(theme.words).size).toBe(10);
      for (const word of theme.words) {
        expect(word).toMatch(/^[A-Z]{3,7}$/);
      }
    }
  });

  it("genere chaque grille avec tous les mots places dans une ligne droite", () => {
    for (let index = 0; index < THEMES.length; index += 1) {
      const grid = generateGrid(index, `free-${index}`);
      const config = DIFFICULTIES.medium;
      expect(grid.size).toBe(GRID_SIZE);
      expect(grid.difficulty).toBe("medium");
      expect(grid.maxHints).toBe(config.maxHints);
      expect(grid.letters).toHaveLength(config.size);
      expect(grid.letters.every((row) => row.length === config.size)).toBe(true);
      expect(grid.placements).toHaveLength(config.wordCount);
      expect(grid.words).toHaveLength(config.wordCount);
      for (let i = 0; i < grid.placements.length; i += 1) {
        const placement = grid.placements[i];
        expect(placement.word).toBe(grid.words[i]);
        const start = placement.cells[0];
        const end = placement.cells[placement.cells.length - 1];
        expect(cellsAligned(start, end)).toBe(true);
        expect(placement.cells).toHaveLength(placement.word.length);
        expect(cellsToWord(grid, placement.cells)).toBe(placement.word);
        expect(lineCells(start, end)).toEqual(placement.cells);
      }
    }
  });

  it("couvre les trois difficultes sur vingt graines", () => {
    const expectedSizes: Record<DifficultyId, number> = { easy: 7, medium: 7, hard: 8 };
    for (const difficulty of DIFFICULTY_ORDER) {
      const config = DIFFICULTIES[difficulty];
      for (let index = 0; index < THEMES.length; index += 1) {
        const theme = THEMES[index];
        for (let seed = 0; seed < 20; seed += 1) {
          const grid = generateGrid(index, `graine-${seed}`, difficulty);
          expect(grid.size).toBe(expectedSizes[difficulty]);
          expect(grid.difficulty).toBe(difficulty);
          expect(grid.maxHints).toBe(config.maxHints);
          expect(grid.letters).toHaveLength(config.size);
          expect(grid.letters.every((row) => row.length === config.size)).toBe(true);
          expect(grid.placements).toHaveLength(config.wordCount);
          expect(grid.words).toHaveLength(config.wordCount);
          expect(new Set(grid.words).size).toBe(config.wordCount);
          for (const word of grid.words) {
            expect(theme.words).toContain(word);
            expect(word.length).toBeLessThanOrEqual(config.size);
          }
          for (const placement of grid.placements) {
            const start = placement.cells[0];
            const end = placement.cells[placement.cells.length - 1];
            expect(placement.cells).toHaveLength(placement.word.length);
            expect(cellsAligned(start, end)).toBe(true);
            expect(cellsToWord(grid, placement.cells)).toBe(placement.word);
            expect(lineCells(start, end)).toEqual(placement.cells);
            for (const cell of placement.cells) {
              expect(cell.r).toBeGreaterThanOrEqual(0);
              expect(cell.r).toBeLessThan(config.size);
              expect(cell.c).toBeGreaterThanOrEqual(0);
              expect(cell.c).toBeLessThan(config.size);
            }
            if (config.directionMode === "orthogonal") {
              const dr = end.r - start.r;
              const dc = end.c - start.c;
              expect(dr).toBeGreaterThanOrEqual(0);
              expect(dc).toBeGreaterThanOrEqual(0);
              expect(dr === 0 || dc === 0).toBe(true);
            }
          }
          if (config.directionMode === "orthogonal") {
            for (const placement of grid.placements) {
              const start = placement.cells[0];
              const end = placement.cells[placement.cells.length - 1];
              expect(end.r).toBeGreaterThanOrEqual(start.r);
              expect(end.c).toBeGreaterThanOrEqual(start.c);
            }
          }
        }
      }
    }
  });

  it("reste deterministe pour une meme cle et une meme difficulte", () => {
    for (const difficulty of DIFFICULTY_ORDER) {
      const a = generateGrid(0, "graine-a", difficulty);
      const b = generateGrid(0, "graine-a", difficulty);
      expect(a.letters).toEqual(b.letters);
      expect(a.placements).toEqual(b.placements);
      expect(a.words).toEqual(b.words);
      const c = generateGrid(0, "graine-b", difficulty);
      expect(c.letters).not.toEqual(a.letters);
    }
    const medium = generateGrid(0, "graine-a", "medium");
    const hard = generateGrid(0, "graine-a", "hard");
    expect(hard.size).toBe(8);
    expect(medium.size).toBe(7);
  });

  it("garde la grille du jour 2026-12-15 stable en moyen", () => {
    const a = generateGrid(dailyThemeIndex(new Date(2026, 11, 15)), "daily-2026-12-15", "medium");
    const b = generateGrid(dailyThemeIndex(new Date(2026, 11, 15)), "daily-2026-12-15", "medium");
    expect(a.difficulty).toBe("medium");
    expect(a.placements).toHaveLength(6);
    expect(a.letters).toEqual(b.letters);
    expect(a.placements).toEqual(b.placements);
  });

  it("reconnait les difficultes et les libelles de direction", () => {
    expect(isDifficultyId("easy")).toBe(true);
    expect(isDifficultyId("hard")).toBe(true);
    expect(isDifficultyId("medium")).toBe(true);
    expect(isDifficultyId("expert")).toBe(false);
    expect(isDifficultyId(null)).toBe(false);
    expect(DIFFICULTY_ORDER).toEqual(["easy", "medium", "hard"]);
    expect(DIFFICULTIES.easy).toMatchObject({ label: "Facile", size: 7, wordCount: 6, directionMode: "orthogonal", maxHints: 3 });
    expect(DIFFICULTIES.medium).toMatchObject({ label: "Moyen", size: 7, wordCount: 6, directionMode: "all", maxHints: 2 });
    expect(DIFFICULTIES.hard).toMatchObject({ label: "Difficile", size: 8, wordCount: 8, directionMode: "all", maxHints: 1 });
    const origin = { r: 3, c: 3 };
    expect(directionLabel([origin])).toBe("sur une case");
    expect(directionLabel([origin, { r: 3, c: 4 }])).toBe("vers la droite");
    expect(directionLabel([origin, { r: 3, c: 2 }])).toBe("vers la gauche");
    expect(directionLabel([origin, { r: 4, c: 3 }])).toBe("vers le bas");
    expect(directionLabel([origin, { r: 2, c: 3 }])).toBe("vers le haut");
    expect(directionLabel([origin, { r: 4, c: 4 }])).toBe("vers le bas à droite");
    expect(directionLabel([origin, { r: 4, c: 2 }])).toBe("vers le bas à gauche");
    expect(directionLabel([origin, { r: 2, c: 4 }])).toBe("vers le haut à droite");
    expect(directionLabel([origin, { r: 2, c: 2 }])).toBe("vers le haut à gauche");
  });

  it("reconnait un mot dans les deux sens et refuse les faux", () => {
    const grid = generateGrid(0, "free-0");
    const placement = grid.placements[0];
    expect(matchWord(grid, placement.cells)).toBe(placement.word);
    expect(matchWord(grid, [...placement.cells].reverse())).toBe(placement.word);
    expect(matchWord(grid, placement.cells.slice(0, 2))).toBeNull();
    const fake = lineCells({ r: 0, c: 0 }, { r: 6, c: 6 });
    expect(matchWord(grid, fake, ["INTROUVABLE"])).toBeNull();
    expect(lineCells({ r: 1, c: 1 }, { r: 2, c: 4 })).toEqual([{ r: 1, c: 1 }]);
  });

  it("calcule la grille du jour et resout les identifiants", () => {
    const date = new Date(2026, 11, 15);
    expect(dailyKey(date)).toBe("2026-12-15");
    expect(dailyPuzzleId(date)).toBe("daily-2026-12-15");
    expect(dailyPuzzleId(new Date(2026, 11, 15, 23, 59))).toBe("daily-2026-12-15");
    expect(isDailyId("daily-2026-12-15")).toBe(true);
    expect(isDailyId("free-12")).toBe(false);
    const dayIndex = dailyThemeIndex(date);
    expect(dayIndex).toBeGreaterThanOrEqual(0);
    expect(dayIndex).toBeLessThan(THEMES.length);
    expect(dailyThemeIndex(date)).toBe(dayIndex);
  });

  it("reste rapide sur toutes les combinaisons de generations", () => {
    const start = performance.now();
    let count = 0;
    for (let index = 0; index < THEMES.length; index += 1) {
      for (const difficulty of DIFFICULTY_ORDER) {
        for (let seed = 0; seed < 3; seed += 1) {
          generateGrid(index, `perf-${seed}`, difficulty);
          count += 1;
        }
      }
    }
    expect(count).toBe(THEMES.length * DIFFICULTY_ORDER.length * 3);
    expect(performance.now() - start).toBeLessThan(1000);
  });
});
