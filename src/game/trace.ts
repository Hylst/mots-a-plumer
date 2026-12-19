import type { Cell, GeneratedGrid } from "./grid";

export const TRACE_COLORS = ["#47653c", "#c75b45", "#2f7d78", "#8f5f12", "#6d3f6f", "#3d5b86"];

export const TRACE_SELECTION_COLOR = "#c75b45";

export function wordColor(index: number): string {
  return TRACE_COLORS[((index % TRACE_COLORS.length) + TRACE_COLORS.length) % TRACE_COLORS.length];
}

export function traceColorFor(grid: GeneratedGrid, word: string): string {
  const index = grid.placements.findIndex((placement) => placement.word === word);
  return index >= 0 ? wordColor(index) : TRACE_COLORS[0];
}

export function cellCenter(cell: Cell): { x: number; y: number } {
  return { x: cell.c + 0.5, y: cell.r + 0.5 };
}

export function tracePoints(cells: Cell[]): string {
  return cells.map((cell) => {
    const center = cellCenter(cell);
    return `${center.x},${center.y}`;
  }).join(" ");
}

export function wordSegment(cells: Cell[]): { x1: number; y1: number; x2: number; y2: number } | null {
  if (cells.length < 2) return null;
  const start = cellCenter(cells[0]);
  const end = cellCenter(cells[cells.length - 1]);
  return { x1: start.x, y1: start.y, x2: end.x, y2: end.y };
}

function parseHex(hex: string): [number, number, number] | null {
  const value = hex.trim();
  if (/^#[0-9a-f]{3}$/i.test(value)) {
    return [
      parseInt(value[1] + value[1], 16),
      parseInt(value[2] + value[2], 16),
      parseInt(value[3] + value[3], 16),
    ];
  }
  if (/^#[0-9a-f]{6}$/i.test(value)) {
    return [
      parseInt(value.slice(1, 3), 16),
      parseInt(value.slice(3, 5), 16),
      parseInt(value.slice(5, 7), 16),
    ];
  }
  return null;
}

export function colorWithAlpha(hex: string, alpha: number): string {
  const rgb = parseHex(hex);
  if (!rgb) return hex;
  const bounded = Number.isFinite(alpha) ? Math.min(1, Math.max(0, alpha)) : 0;
  const rounded = Math.round(bounded * 1000) / 1000;
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${rounded})`;
}
