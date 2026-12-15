export interface Theme {
  id: string;
  title: string;
  words: string[];
}

export interface Cell {
  r: number;
  c: number;
}

export interface Placement {
  word: string;
  cells: Cell[];
}

export interface GeneratedGrid {
  size: number;
  themeIndex: number;
  theme: Theme;
  letters: string[][];
  placements: Placement[];
  words: string[];
}

export const GRID_SIZE = 7;

export const THEMES: Theme[] = [
  { id: "potager", title: "Le potager", words: ["RADIS", "CAROTTE", "SALADE", "TOMATE", "OIGNON", "EPINARD"] },
  { id: "poulailler", title: "Le poulailler", words: ["POULE", "COQ", "CANARD", "OIE", "PIGEON", "OEUF"] },
  { id: "brocante", title: "La brocante", words: ["MONTRE", "LAMPE", "CHAISE", "MIROIR", "LIVRE", "TABLE"] },
  { id: "bord-de-mer", title: "Le bord de mer", words: ["PLAGE", "VAGUE", "MOUETTE", "SABLE", "PHARE", "BATEAU"] },
  { id: "foret", title: "La forêt", words: ["SAPIN", "RENARD", "CHENE", "SOURCE", "OISEAU", "FEUILLE"] },
  { id: "cuisine", title: "La cuisine", words: ["CUISINE", "FOUR", "POELE", "LOUCHE", "BEURRE", "SUCRE"] },
  { id: "grenier", title: "Le grenier", words: ["GRENIER", "MALLE", "PHOTO", "CARTON", "LAMPE", "HORLOGE"] },
  { id: "montagne", title: "La montagne", words: ["SOMMET", "NEIGE", "REFUGE", "CHALET", "CHEVRE", "GLACE"] },
  { id: "marche", title: "Le marché", words: ["MARCHE", "FROMAGE", "POMME", "PAIN", "FLEUR", "PANIER"] },
  { id: "pluie", title: "La pluie", words: ["PLUIE", "NUAGE", "ORAGE", "FLAQUE", "MANTEAU", "BOTTES"] },
];

const DIRECTIONS: Cell[] = [
  { r: 0, c: 1 },
  { r: 0, c: -1 },
  { r: 1, c: 0 },
  { r: -1, c: 0 },
  { r: 1, c: 1 },
  { r: 1, c: -1 },
  { r: -1, c: 1 },
  { r: -1, c: -1 },
];

const FILL_LETTERS = "EEEEAAAIIIOOUURRNNTTSSLLMMPPCCDDBBGG".split("");

export function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function mulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function dailyKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function dailyThemeIndex(date = new Date()): number {
  return hashString(dailyKey(date)) % THEMES.length;
}

export function resolvePuzzle(id: string, date = new Date()): { mode: "daily" | "free"; themeIndex: number; index: number } {
  if (id.startsWith("daily-")) return { mode: "daily", themeIndex: dailyThemeIndex(date), index: dailyThemeIndex(date) };
  const raw = Number(id.replace(/^free-/, ""));
  const index = Number.isFinite(raw) && raw >= 0 ? Math.floor(raw) % THEMES.length : 0;
  return { mode: "free", themeIndex: index, index };
}

export function generateGrid(themeIndex: number, seedKey = `free-${themeIndex}`): GeneratedGrid {
  const normalized = ((themeIndex % THEMES.length) + THEMES.length) % THEMES.length;
  const theme = THEMES[normalized];
  const rng = mulberry32(hashString(`${seedKey}|${theme.id}`));
  const size = GRID_SIZE;
  const letters: (string | null)[][] = Array.from({ length: size }, () => Array.from({ length: size }, () => null));
  const ordered = [...theme.words].sort((a, b) => b.length - a.length || a.localeCompare(b));
  const chosen: Record<string, Cell[]> = {};

  const fits = (word: string, start: Cell, dir: Cell): { ok: boolean; cells: Cell[]; overlap: number } => {
    const cells: Cell[] = [];
    let overlap = 0;
    for (let i = 0; i < word.length; i += 1) {
      const r = start.r + dir.r * i;
      const c = start.c + dir.c * i;
      if (r < 0 || r >= size || c < 0 || c >= size) return { ok: false, cells: [], overlap: 0 };
      const existing = letters[r][c];
      if (existing !== null && existing !== word[i]) return { ok: false, cells: [], overlap: 0 };
      if (existing === word[i]) overlap += 1;
      cells.push({ r, c });
    }
    return { ok: true, cells, overlap };
  };

  const solve = (index: number): boolean => {
    if (index === ordered.length) return true;
    const word = ordered[index];
    const candidates: { cells: Cell[]; overlap: number }[] = [];
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        for (const dir of DIRECTIONS) {
          const fit = fits(word, { r, c }, dir);
          if (fit.ok) candidates.push({ cells: fit.cells, overlap: fit.overlap });
        }
      }
    }
    const mixed = shuffled(candidates, rng).sort((a, b) => b.overlap - a.overlap);
    for (const candidate of mixed) {
      const changed: Cell[] = [];
      for (let i = 0; i < word.length; i += 1) {
        const { r, c } = candidate.cells[i];
        if (letters[r][c] === null) {
          letters[r][c] = word[i];
          changed.push({ r, c });
        }
      }
      chosen[word] = candidate.cells;
      if (solve(index + 1)) return true;
      for (const cell of changed) letters[cell.r][cell.c] = null;
      delete chosen[word];
    }
    return false;
  };

  if (!solve(0)) {
    throw new Error(`Grille impossible pour ${theme.id}`);
  }

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (letters[r][c] === null) letters[r][c] = FILL_LETTERS[Math.floor(rng() * FILL_LETTERS.length)];
    }
  }

  const placements: Placement[] = theme.words.map((word) => ({ word, cells: chosen[word].map((cell) => ({ ...cell })) }));

  return {
    size,
    themeIndex: normalized,
    theme,
    letters: letters.map((row) => row.map((letter) => letter ?? "A")),
    placements,
    words: theme.words,
  };
}

export function cellsAligned(start: Cell, end: Cell): boolean {
  if (start.r === end.r && start.c === end.c) return true;
  const dr = Math.abs(end.r - start.r);
  const dc = Math.abs(end.c - start.c);
  return start.r === end.r || start.c === end.c || dr === dc;
}

export function lineCells(start: Cell, end: Cell): Cell[] {
  if (!cellsAligned(start, end)) return [start];
  const steps = Math.max(Math.abs(end.r - start.r), Math.abs(end.c - start.c));
  if (steps === 0) return [{ ...start }];
  const dr = Math.sign(end.r - start.r);
  const dc = Math.sign(end.c - start.c);
  return Array.from({ length: steps + 1 }, (_, i) => ({ r: start.r + dr * i, c: start.c + dc * i }));
}

export function cellsToWord(grid: GeneratedGrid, cells: Cell[]): string {
  return cells.map((cell) => grid.letters[cell.r]?.[cell.c] ?? "").join("");
}

export function matchWord(grid: GeneratedGrid, cells: Cell[], allowed: string[] = grid.words): string | null {
  if (cells.length < 3) return null;
  const forward = cellsToWord(grid, cells);
  const backward = [...forward].reverse().join("");
  return allowed.find((word) => word === forward || word === backward) ?? null;
}

export function sameCell(a: Cell, b: Cell): boolean {
  return a.r === b.r && a.c === b.c;
}

export function cellKey(cell: Cell): string {
  return `${cell.r}-${cell.c}`;
}
