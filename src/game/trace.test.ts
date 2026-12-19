import { describe, expect, it } from "vitest";
import {
  TRACE_COLORS,
  cellCenter,
  colorWithAlpha,
  traceColorFor,
  tracePoints,
  wordColor,
  wordSegment,
} from "./trace";
import { THEMES } from "./content";
import type { Cell, GeneratedGrid } from "./grid";

function makeGrid(placements: { word: string; cells: Cell[] }[]): GeneratedGrid {
  return {
    size: 7,
    themeIndex: 0,
    theme: THEMES[0],
    letters: Array.from({ length: 7 }, () => Array.from({ length: 7 }, () => "A")),
    placements,
    words: placements.map((placement) => placement.word),
    difficulty: "medium",
    maxHints: 2,
  };
}

describe("trace", () => {
  it("expose six teintes lisibles dans l'ordre attendu", () => {
    expect(TRACE_COLORS).toEqual(["#47653c", "#c75b45", "#2f7d78", "#8f5f12", "#6d3f6f", "#3d5b86"]);
  });

  it("cycle les couleurs de mot avec un index borne", () => {
    expect(wordColor(0)).toBe(TRACE_COLORS[0]);
    expect(wordColor(5)).toBe(TRACE_COLORS[5]);
    expect(wordColor(6)).toBe(TRACE_COLORS[0]);
    expect(wordColor(13)).toBe(TRACE_COLORS[1]);
    expect(wordColor(-1)).toBe(TRACE_COLORS[5]);
  });

  it("associe a chaque mot la couleur de son placement, quel que soit l'ordre de decouverte", () => {
    const grid = makeGrid([
      { word: "RADIS", cells: [{ r: 0, c: 0 }, { r: 0, c: 1 }] },
      { word: "CAROTTE", cells: [{ r: 1, c: 0 }, { r: 1, c: 1 }] },
      { word: "SALADE", cells: [{ r: 2, c: 0 }, { r: 2, c: 1 }] },
    ]);
    const first = grid.placements.map((placement) => traceColorFor(grid, placement.word));
    expect(first).toEqual([TRACE_COLORS[0], TRACE_COLORS[1], TRACE_COLORS[2]]);
    const reversed = [...grid.placements].reverse().map((placement) => traceColorFor(grid, placement.word));
    expect(reversed).toEqual([TRACE_COLORS[2], TRACE_COLORS[1], TRACE_COLORS[0]]);
    expect(traceColorFor(grid, "CAROTTE")).toBe(TRACE_COLORS[1]);
    expect(traceColorFor(grid, "INCONNU")).toBe(TRACE_COLORS[0]);
  });

  it("calcule le centre d'une case dans le repere du viewBox", () => {
    expect(cellCenter({ r: 0, c: 0 })).toEqual({ x: 0.5, y: 0.5 });
    expect(cellCenter({ r: 2, c: 4 })).toEqual({ x: 4.5, y: 2.5 });
    expect(cellCenter({ r: 6, c: 6 })).toEqual({ x: 6.5, y: 6.5 });
  });

  it("construit la polyligne des centres", () => {
    expect(tracePoints([])).toBe("");
    expect(tracePoints([{ r: 0, c: 0 }])).toBe("0.5,0.5");
    expect(tracePoints([{ r: 0, c: 0 }, { r: 1, c: 2 }, { r: 3, c: 2 }])).toBe("0.5,0.5 2.5,1.5 2.5,3.5");
  });

  it("construit le segment du premier au dernier centre, dans les deux sens", () => {
    expect(wordSegment([])).toBeNull();
    expect(wordSegment([{ r: 1, c: 1 }])).toBeNull();
    expect(wordSegment([{ r: 0, c: 0 }, { r: 0, c: 3 }])).toEqual({ x1: 0.5, y1: 0.5, x2: 3.5, y2: 0.5 });
    expect(wordSegment([{ r: 4, c: 5 }, { r: 2, c: 3 }, { r: 0, c: 1 }])).toEqual({
      x1: 5.5,
      y1: 4.5,
      x2: 1.5,
      y2: 0.5,
    });
  });

  it("ajoute un alpha borne a une couleur hexadecimale", () => {
    expect(colorWithAlpha("#47653c", 0.45)).toBe("rgba(71, 101, 60, 0.45)");
    expect(colorWithAlpha("#47653c", 2)).toBe("rgba(71, 101, 60, 1)");
    expect(colorWithAlpha("#47653c", -1)).toBe("rgba(71, 101, 60, 0)");
    expect(colorWithAlpha("#fff", 0.5)).toBe("rgba(255, 255, 255, 0.5)");
    expect(colorWithAlpha("pas-une-couleur", 0.5)).toBe("pas-une-couleur");
    expect(colorWithAlpha("#12345", 0.5)).toBe("#12345");
  });
});
