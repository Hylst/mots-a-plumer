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

export type DifficultyId = "easy" | "medium" | "hard";

export interface Difficulty {
  id: DifficultyId;
  label: string;
  size: number;
  wordCount: number;
  directionMode: "orthogonal" | "all";
  maxHints: number;
}

export interface GeneratedGrid {
  size: number;
  themeIndex: number;
  theme: Theme;
  letters: string[][];
  placements: Placement[];
  words: string[];
  difficulty: DifficultyId;
  maxHints: number;
}

export const GRID_SIZE = 7;

export const DIFFICULTIES: Record<DifficultyId, Difficulty> = {
  easy: { id: "easy", label: "Facile", size: 7, wordCount: 6, directionMode: "orthogonal", maxHints: 3 },
  medium: { id: "medium", label: "Moyen", size: 7, wordCount: 6, directionMode: "all", maxHints: 2 },
  hard: { id: "hard", label: "Difficile", size: 8, wordCount: 8, directionMode: "all", maxHints: 1 },
};

export const DIFFICULTY_ORDER: DifficultyId[] = ["easy", "medium", "hard"];

export function isDifficultyId(value: unknown): value is DifficultyId {
  return value === "easy" || value === "medium" || value === "hard";
}

export const THEMES: Theme[] = [
  {
    id: "potager",
    title: "Le potager",
    words: ["RADIS", "CAROTTE", "SALADE", "TOMATE", "OIGNON", "EPINARD", "POIVRON", "COURGE", "NAVET", "PIMENT"],
  },
  {
    id: "poulailler",
    title: "Le poulailler",
    words: ["POULE", "COQ", "CANARD", "OIE", "PIGEON", "OEUF", "POUSSIN", "DINDON", "GRAIN", "PLUME"],
  },
  {
    id: "brocante",
    title: "La brocante",
    words: ["MONTRE", "LAMPE", "CHAISE", "MIROIR", "LIVRE", "TABLE", "ARMOIRE", "CADRE", "BOUGIE", "CLE"],
  },
  {
    id: "bord-de-mer",
    title: "Le bord de mer",
    words: ["PLAGE", "VAGUE", "MOUETTE", "SABLE", "PHARE", "BATEAU", "ECUME", "MAREE", "CRABE", "VOILE"],
  },
  {
    id: "foret",
    title: "La forêt",
    words: ["SAPIN", "RENARD", "CHENE", "SOURCE", "OISEAU", "FEUILLE", "LOUP", "BICHE", "GLAND", "SENTIER"],
  },
  {
    id: "cuisine",
    title: "La cuisine",
    words: ["CUISINE", "FOUR", "POELE", "LOUCHE", "BEURRE", "SUCRE", "RECETTE", "COUTEAU", "EPICE", "FARINE"],
  },
  {
    id: "grenier",
    title: "Le grenier",
    words: ["GRENIER", "MALLE", "PHOTO", "CARTON", "LAMPE", "HORLOGE", "JOUET", "VALISE", "LETTRE", "CADRE"],
  },
  {
    id: "montagne",
    title: "La montagne",
    words: ["SOMMET", "NEIGE", "REFUGE", "CHALET", "CHEVRE", "GLACE", "ROCHE", "PRAIRIE", "VALLON", "LAC"],
  },
  {
    id: "marche",
    title: "Le marché",
    words: ["MARCHE", "FROMAGE", "POMME", "PAIN", "FLEUR", "PANIER", "LEGUME", "POTIRON", "MIEL", "COMPOTE"],
  },
  {
    id: "pluie",
    title: "La pluie",
    words: ["PLUIE", "NUAGE", "ORAGE", "FLAQUE", "MANTEAU", "BOTTES", "AVERSE", "GRELE", "TEMPETE", "CAPUCHE"],
  },
];

const ALL_DIRECTIONS: Cell[] = [
  { r: 0, c: 1 },
  { r: 0, c: -1 },
  { r: 1, c: 0 },
  { r: -1, c: 0 },
  { r: 1, c: 1 },
  { r: 1, c: -1 },
  { r: -1, c: 1 },
  { r: -1, c: -1 },
];

const ORTHOGONAL_DIRECTIONS: Cell[] = [
  { r: 0, c: 1 },
  { r: 1, c: 0 },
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

export function dailyPuzzleId(date = new Date()): string {
  return `daily-${dailyKey(date)}`;
}

export function isDailyId(id: string): boolean {
  return id.startsWith("daily-");
}

export function generateGrid(
  themeIndex: number,
  seedKey?: string,
  difficulty: DifficultyId = "medium",
): GeneratedGrid {
  const normalized = ((themeIndex % THEMES.length) + THEMES.length) % THEMES.length;
  const theme = THEMES[normalized];
  const resolvedDifficulty: DifficultyId = isDifficultyId(difficulty) ? difficulty : "medium";
  const config = DIFFICULTIES[resolvedDifficulty];
  const size = config.size;
  const key = seedKey ?? `free-${normalized}`;
  const rng = mulberry32(hashString(`${key}|${theme.id}|${resolvedDifficulty}`));
  const pool = theme.words.filter((word) => word.length <= size);
  const directions = config.directionMode === "orthogonal" ? ORTHOGONAL_DIRECTIONS : ALL_DIRECTIONS;

  for (let attempt = 0; attempt < 12; attempt += 1) {
    const selected = shuffled(pool, rng).slice(0, config.wordCount);
    if (selected.length < config.wordCount) continue;
    const letters: (string | null)[][] = Array.from({ length: size }, () => Array.from({ length: size }, () => null));
    const chosen: Record<string, Cell[]> = {};
    const ordered = [...selected].sort((a, b) => b.length - a.length || a.localeCompare(b));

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
          for (const dir of directions) {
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

    if (!solve(0)) continue;

    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (letters[r][c] === null) letters[r][c] = FILL_LETTERS[Math.floor(rng() * FILL_LETTERS.length)];
      }
    }

    const chosenWords = theme.words.filter((word) => selected.includes(word));
    const placements: Placement[] = chosenWords.map((word) => ({
      word,
      cells: chosen[word].map((cell) => ({ ...cell })),
    }));

    return {
      size,
      themeIndex: normalized,
      theme,
      letters: letters.map((row) => row.map((letter) => letter ?? "A")),
      placements,
      words: chosenWords,
      difficulty: resolvedDifficulty,
      maxHints: config.maxHints,
    };
  }

  throw new Error(`Grille impossible pour ${theme.id} en ${resolvedDifficulty}`);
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

export function cellKey(cell: Cell): string {
  return `${cell.r}-${cell.c}`;
}

export function directionLabel(cells: Cell[]): string {
  if (cells.length < 2) return "sur une case";
  const dr = Math.sign(cells[1].r - cells[0].r);
  const dc = Math.sign(cells[1].c - cells[0].c);
  if (dr === 0 && dc === 1) return "vers la droite";
  if (dr === 0 && dc === -1) return "vers la gauche";
  if (dr === 1 && dc === 0) return "vers le bas";
  if (dr === -1 && dc === 0) return "vers le haut";
  if (dr === 1 && dc === 1) return "vers le bas à droite";
  if (dr === 1 && dc === -1) return "vers le bas à gauche";
  if (dr === -1 && dc === 1) return "vers le haut à droite";
  if (dr === -1 && dc === -1) return "vers le haut à gauche";
  return "sur une case";
}
