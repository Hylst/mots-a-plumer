import { describe, expect, it } from "vitest";
import {
  GRID_SIZE,
  THEMES,
  cellsAligned,
  cellsToWord,
  dailyKey,
  dailyPuzzleId,
  dailyThemeIndex,
  generateGrid,
  isDailyId,
  lineCells,
  matchWord,
} from "./grid";

describe("grilles de Mots a Plumer", () => {
  it("propose assez de themes et des mots de trois a sept lettres", () => {
    expect(THEMES.length).toBeGreaterThanOrEqual(8);
    for (const theme of THEMES) {
      expect(theme.words).toHaveLength(6);
      expect(new Set(theme.words).size).toBe(6);
      for (const word of theme.words) {
        expect(word).toMatch(/^[A-Z]{3,7}$/);
      }
    }
  });

  it("genere chaque grille avec tous les mots places dans une ligne droite", () => {
    for (let index = 0; index < THEMES.length; index += 1) {
      const grid = generateGrid(index, `free-${index}`);
      expect(grid.size).toBe(GRID_SIZE);
      expect(grid.letters).toHaveLength(GRID_SIZE);
      expect(grid.letters.every((row) => row.length === GRID_SIZE)).toBe(true);
      expect(grid.placements).toHaveLength(6);
      for (const placement of grid.placements) {
        const start = placement.cells[0];
        const end = placement.cells[placement.cells.length - 1];
        expect(cellsAligned(start, end)).toBe(true);
        expect(placement.cells).toHaveLength(placement.word.length);
        expect(cellsToWord(grid, placement.cells)).toBe(placement.word);
        expect(lineCells(start, end)).toEqual(placement.cells);
      }
    }
  });

  it("reste deterministe pour une meme cle et change avec la graine", () => {
    const a = generateGrid(0, "free-0");
    const b = generateGrid(0, "free-0");
    expect(a.letters).toEqual(b.letters);
    expect(a.placements).toEqual(b.placements);
    const c = generateGrid(0, "free-1");
    expect(c.words).toEqual(a.words);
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
});
