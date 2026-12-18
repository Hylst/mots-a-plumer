import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { MotsAudio } from "./game/audio";
import {
  THEMES,
  cellKey,
  dailyKey,
  dailyThemeIndex,
  generateGrid,
  lineCells,
  matchWord,
  type Cell,
  type GeneratedGrid,
} from "./game/grid";
import { loadSave, normalizeSave, persistSave, type CurrentPuzzle, type SaveData } from "./game/save";
import "./game.css";

type Screen = "menu" | "playing";

const ALL_WORDS = THEMES.flatMap((theme) => theme.words);

function cellsOfWord(grid: GeneratedGrid, word: string): Cell[] {
  return grid.placements.find((placement) => placement.word === word)?.cells ?? [];
}

function computeCell(container: HTMLElement, clientX: number, clientY: number, size: number): Cell | null {
  const rect = container.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  const col = Math.floor(((clientX - rect.left) / rect.width) * size);
  const row = Math.floor(((clientY - rect.top) / rect.height) * size);
  if (row < 0 || row >= size || col < 0 || col >= size) return null;
  return { r: row, c: col };
}

export default function App() {
  const [save, setSave] = useState<SaveData>(() => loadSave(undefined, ALL_WORDS));
  const saveRef = useRef(save);
  const [screen, setScreen] = useState<Screen>("menu");
  const [grid, setGrid] = useState<GeneratedGrid | null>(null);
  const [puzzleId, setPuzzleId] = useState("");
  const [mode, setMode] = useState<"daily" | "free">("free");
  const [found, setFound] = useState<string[]>([]);
  const foundRef = useRef<string[]>([]);
  const [selection, setSelection] = useState<Cell[]>([]);
  const [pendingStart, setPendingStart] = useState<Cell | null>(null);
  const [hintCells, setHintCells] = useState<string[]>([]);
  const [completed, setCompleted] = useState(false);
  const [message, setMessage] = useState("");
  const gridRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<{ id: number; start: Cell } | null>(null);
  const audioRef = useRef<MotsAudio | null>(null);
  const hintTimerRef = useRef<number | null>(null);

  if (!audioRef.current) audioRef.current = new MotsAudio();

  const applySave = useCallback((next: SaveData) => {
    const clean = normalizeSave(next);
    saveRef.current = clean;
    setSave(clean);
    persistSave(clean);
  }, []);

  useEffect(() => {
    audioRef.current?.setEnabled(save.soundEnabled);
  }, [save.soundEnabled]);

  useEffect(() => {
    return () => {
      if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
      audioRef.current?.dispose();
    };
  }, []);

  const toggleSound = () => {
    const next = normalizeSave({ ...saveRef.current, soundEnabled: !saveRef.current.soundEnabled });
    audioRef.current?.setEnabled(next.soundEnabled);
    applySave(next);
    audioRef.current?.click();
  };

  const startPuzzle = useCallback(
    (id: string, nextMode: "daily" | "free", themeIndex: number) => {
      const generated = generateGrid(themeIndex, id);
      const saved = saveRef.current.current && saveRef.current.current.id === id ? saveRef.current.current : null;
      const validFound = saved ? saved.found.filter((word) => generated.words.includes(word)) : [];
      setGrid(generated);
      setPuzzleId(id);
      setMode(nextMode);
      setFound(validFound);
      foundRef.current = validFound;
      setSelection([]);
      setPendingStart(null);
      setHintCells([]);
      setCompleted(false);
      setMessage(`${generated.theme.title} : trouvez les ${generated.words.length} mots`);
      setScreen("playing");
      audioRef.current?.click();
    },
    [],
  );

  const startDaily = () => {
    const id = `daily-${dailyKey()}`;
    startPuzzle(id, "daily", dailyThemeIndex());
  };

  const startFree = (index = 0) => {
    startPuzzle(`free-${index}`, "free", index);
  };

  const resumePuzzle = () => {
    const current = saveRef.current.current;
    if (!current) return;
    startPuzzle(current.id, current.mode, current.themeIndex);
  };

  const goMenu = () => {
    audioRef.current?.click();
    pointerRef.current = null;
    setSelection([]);
    setPendingStart(null);
    setHintCells([]);
    setScreen("menu");
  };

  const addFound = useCallback(
    (word: string) => {
      const currentGrid = grid;
      if (!currentGrid) return;
      const nextFound = foundRef.current.includes(word) ? foundRef.current : [...foundRef.current, word];
      foundRef.current = nextFound;
      setFound(nextFound);
      const complete = nextFound.length === currentGrid.words.length;
      const base = normalizeSave(saveRef.current);
      const stats = { ...base.stats, words: base.stats.words + 1, completed: base.stats.completed + (complete ? 1 : 0) };
      const current: CurrentPuzzle | null = complete
        ? null
        : { id: puzzleId, themeIndex: currentGrid.themeIndex, found: nextFound, mode };
      applySave({ ...base, stats, current });
      if (complete) {
        setCompleted(true);
        setMessage("Grille terminée ! Tous les mots sont trouvés.");
        setPendingStart(null);
        audioRef.current?.complete();
      } else {
        setMessage(`Mot trouvé : ${word}`);
        audioRef.current?.found();
      }
    },
    [applySave, grid, mode, puzzleId],
  );

  const finalizeSelection = useCallback(
    (cells: Cell[], currentGrid: GeneratedGrid) => {
      if (cells.length < 3) return;
      const unfound = currentGrid.words.filter((word) => !foundRef.current.includes(word));
      const word = matchWord(currentGrid, cells, unfound);
      if (word) {
        addFound(word);
        return;
      }
      const already = matchWord(currentGrid, cells, foundRef.current);
      if (already) {
        setMessage("Déjà trouvé !");
        audioRef.current?.click();
      } else {
        setMessage("Pas un mot de la grille.");
        audioRef.current?.miss();
      }
    },
    [addFound],
  );

  const currentGrid = grid;
  const boardCell = (event: ReactPointerEvent<HTMLDivElement>): Cell | null => {
    if (!currentGrid || !gridRef.current) return null;
    return computeCell(gridRef.current, event.clientX, event.clientY, currentGrid.size);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!currentGrid || completed || pointerRef.current) return;
    const cell = boardCell(event);
    if (!cell) return;
    event.preventDefault();
    pointerRef.current = { id: event.pointerId, start: cell };
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      /* pointeur sans capture */
    }
    setHintCells([]);
    setSelection([cell]);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const active = pointerRef.current;
    if (!active || active.id !== event.pointerId || !currentGrid) return;
    const cell = boardCell(event);
    if (!cell) return;
    event.preventDefault();
    if (cell.r !== active.start.r || cell.c !== active.start.c) setPendingStart(null);
    setSelection(lineCells(active.start, cell));
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const active = pointerRef.current;
    if (!active || active.id !== event.pointerId || !currentGrid) return;
    pointerRef.current = null;
    const cell = boardCell(event) ?? active.start;
    const cells = lineCells(active.start, cell);
    setSelection([]);
    if (cells.length === 1) {
      activateCell(active.start);
      return;
    }
    setPendingStart(null);
    finalizeSelection(cells, currentGrid);
  };

  const handlePointerCancel = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerRef.current?.id !== event.pointerId) return;
    pointerRef.current = null;
    setSelection([]);
  };

  const activateCell = (cell: Cell) => {
    if (!currentGrid || completed) return;
    if (!pendingStart) {
      setPendingStart(cell);
      setSelection([cell]);
      setHintCells([]);
      audioRef.current?.click();
      return;
    }
    if (pendingStart.r === cell.r && pendingStart.c === cell.c) {
      setPendingStart(null);
      setSelection([]);
      return;
    }
    const cells = lineCells(pendingStart, cell);
    setPendingStart(null);
    setSelection([]);
    finalizeSelection(cells, currentGrid);
  };

  const showHint = () => {
    if (!currentGrid || completed) return;
    const word = currentGrid.words.find((item) => !foundRef.current.includes(item));
    if (!word) return;
    const cells = cellsOfWord(currentGrid, word);
    if (!cells.length) return;
    const first = cells[0];
    const nextKey = cellKey(first);
    setHintCells([nextKey, ...(cells[1] ? [cellKey(cells[1])] : [])]);
    setMessage(`Indice : regardez la case ligne ${first.r + 1}, colonne ${first.c + 1}.`);
    setSelection([]);
    setPendingStart(null);
    audioRef.current?.hint();
    if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setHintCells([]), 4200);
  };

  const foundKeys = new Set<string>();
  if (currentGrid) {
    for (const word of found) {
      for (const cell of cellsOfWord(currentGrid, word)) foundKeys.add(cellKey(cell));
    }
  }
  const selectedKeys = new Set(selection.map(cellKey));
  const hintKeys = new Set(hintCells);
  const pendingKey = pendingStart ? cellKey(pendingStart) : "";
  const savedCurrent = save.current;
  const soundLabel = save.soundEnabled ? "Couper le son" : "Activer le son";

  if (screen === "menu") {
    const dailyTheme = THEMES[dailyThemeIndex()];
    return (
      <main className="mp-app mp-menu">
        <header className="mp-head">
          <p className="mp-kicker">Mots mêlés du bout des doigts</p>
          <h1>Mots à Plumer</h1>
          <p className="mp-tagline">La grille qui picore les lettres.</p>
        </header>
        <p className="mp-intro">
          Sept cases sur sept, six mots cachés dans tous les sens et une plume pour les attraper.
          Glissez du doigt d'une lettre à l'autre pour tracer un mot, ou touchez le début puis la fin
          au clavier.
        </p>
        <div className="mp-actions">
          <button type="button" className="mp-btn primary" onClick={startDaily}>
            Grille du jour
          </button>
          <button type="button" className="mp-btn" onClick={() => startFree(0)}>
            Partie libre
          </button>
          {savedCurrent && (
            <button type="button" className="mp-btn" onClick={resumePuzzle}>
              Reprendre la grille
            </button>
          )}
        </div>
        <p className="mp-daily-note">Aujourd'hui : {dailyTheme.title}</p>
        <section className="mp-menu-meta" aria-label="Statistiques et options">
          <div className="mp-stats">
            <span>Grilles terminées : {save.stats.completed}</span>
            <span>Mots trouvés : {save.stats.words}</span>
          </div>
          <button type="button" className="mp-btn small" onClick={toggleSound}>
            {soundLabel}
          </button>
        </section>
        <footer className="mp-credit">
          Créé par Geoffroy Streit (Hylst), avec l'aide d'une IA. Graphismes générés par IA.
        </footer>
      </main>
    );
  }

  if (!currentGrid) return null;

  const nextFreeIndex = (currentGrid.themeIndex + 1) % THEMES.length;

  return (
    <main className="mp-app mp-game">
      <header className="mp-game-head">
        <button type="button" className="mp-btn small" onClick={goMenu}>
          Menu
        </button>
        <div className="mp-game-title">
          <h1>Mots à Plumer</h1>
          <p>{currentGrid.theme.title}</p>
        </div>
        <button type="button" className="mp-btn small" onClick={toggleSound}>
          {soundLabel}
        </button>
      </header>

      <div className="mp-game-info">
        <span className="mp-count" data-testid="found-count">
          Trouvés : {found.length} / {currentGrid.words.length}
        </span>
        <button type="button" className="mp-btn small" onClick={showHint} disabled={completed}>
          Indice
        </button>
      </div>

      <div
        ref={gridRef}
        className="mp-grid"
        role="grid"
        aria-label={`Grille ${currentGrid.theme.title}, ${currentGrid.size} par ${currentGrid.size}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
      >
        {currentGrid.letters.map((row, r) =>
          row.map((letter, c) => {
            const key = cellKey({ r, c });
            const className = [
              "mp-cell",
              foundKeys.has(key) ? "found" : "",
              selectedKeys.has(key) ? "selected" : "",
              hintKeys.has(key) ? "hint" : "",
              pendingKey === key ? "pending" : "",
            ]
              .filter(Boolean)
              .join(" ");
            return (
              <button
                key={key}
                type="button"
                className={className}
                data-row={r}
                data-col={c}
                data-letter={letter}
                aria-label={`Ligne ${r + 1}, colonne ${c + 1}, lettre ${letter}`}
                onClick={(event) => {
                  if (event.detail === 0) activateCell({ r, c });
                }}
              >
                {letter}
              </button>
            );
          }),
        )}
      </div>

      <ul className="mp-words" aria-label="Mots à trouver">
        {currentGrid.words.map((word) => {
          const isFound = found.includes(word);
          return (
            <li key={word} className={`mp-word ${isFound ? "found" : ""}`} data-word={word} data-found={isFound ? "true" : "false"}>
              <span aria-hidden>{isFound ? "✓" : "·"}</span> {word}
            </li>
          );
        })}
      </ul>

      <p className="mp-message" role="status" aria-live="polite">
        {message}
      </p>

      {completed && (
        <div className="mp-overlay" role="dialog" aria-modal="true" aria-label="Grille terminée">
          <div className="mp-panel">
            <p className="mp-kicker">{currentGrid.theme.title}</p>
            <h2>Grille terminée !</h2>
            <p className="mp-overlay-text">
              Les six mots sont plumés. Total : {save.stats.completed} grille{save.stats.completed > 1 ? "s" : ""}{" "}
              terminée{save.stats.completed > 1 ? "s" : ""}.
            </p>
            <div className="mp-actions">
              {mode === "free" ? (
                <button type="button" className="mp-btn primary" onClick={() => startFree(nextFreeIndex)} autoFocus>
                  Grille suivante
                </button>
              ) : (
                <button type="button" className="mp-btn primary" onClick={() => startFree(0)} autoFocus>
                  Partie libre
                </button>
              )}
              <button type="button" className="mp-btn" onClick={goMenu}>
                Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
