import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { MotsAudio } from "./game/audio";
import {
  THEMES,
  cellKey,
  dailyKey,
  dailyPuzzleId,
  dailyThemeIndex,
  generateGrid,
  isDailyId,
  lineCells,
  matchWord,
  type Cell,
  type GeneratedGrid,
} from "./game/grid";
import { loadSave, normalizeSave, persistSave, type CurrentPuzzle, type SaveData } from "./game/save";
import "./game.css";

type Screen = "menu" | "playing";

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
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const saveRef = useRef(save);
  const [screen, setScreen] = useState<Screen>("menu");
  const [grid, setGrid] = useState<GeneratedGrid | null>(null);
  const [puzzleId, setPuzzleId] = useState("");
  const [mode, setMode] = useState<"daily" | "free">("free");
  const [training, setTraining] = useState(false);
  const [found, setFound] = useState<string[]>([]);
  const foundRef = useRef<string[]>([]);
  const [selection, setSelection] = useState<Cell[]>([]);
  const [pendingStart, setPendingStart] = useState<Cell | null>(null);
  const [focusCell, setFocusCell] = useState<Cell>({ r: 0, c: 0 });
  const [hintCells, setHintCells] = useState<string[]>([]);
  const [completed, setCompleted] = useState(false);
  const [message, setMessage] = useState("");
  const [menuAlert, setMenuAlert] = useState("");
  const gridRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const menuPrimaryRef = useRef<HTMLButtonElement>(null);
  const focusMenuRef = useRef(false);
  const focusGridRef = useRef(false);
  const cellRefs = useRef<Record<string, HTMLButtonElement | null>>({});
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

  useEffect(() => {
    if (screen !== "playing" || completed) return;
    const cancelSelection = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      pointerRef.current = null;
      setPendingStart(null);
      setSelection([]);
      setHintCells([]);
      if (hintTimerRef.current !== null) {
        window.clearTimeout(hintTimerRef.current);
        hintTimerRef.current = null;
      }
    };
    window.addEventListener("keydown", cancelSelection);
    return () => window.removeEventListener("keydown", cancelSelection);
  }, [screen, completed]);

  const toggleSound = () => {
    const next = normalizeSave({ ...saveRef.current, soundEnabled: !saveRef.current.soundEnabled });
    audioRef.current?.setEnabled(next.soundEnabled);
    applySave(next);
    audioRef.current?.click();
  };

  const startPuzzle = useCallback(
    (id: string, nextMode: "daily" | "free", themeIndex: number) => {
      let generated: GeneratedGrid;
      try {
        generated = generateGrid(themeIndex, id);
      } catch {
        setMenuAlert("Impossible de préparer cette grille. Réessayez.");
        setScreen("menu");
        return;
      }
      setMenuAlert("");
      const saved = saveRef.current.current && saveRef.current.current.id === id ? saveRef.current.current : null;
      const validFound = saved ? saved.found.filter((word) => generated.words.includes(word)) : [];
      const startedAt = saved && saved.startedAt > 0 ? saved.startedAt : Date.now();
      const dailyDate = isDailyId(id) ? id.slice("daily-".length) : null;
      const isTraining = nextMode === "daily" && dailyDate !== null && saveRef.current.daily.history.some((entry) => entry.date === dailyDate);
      const base = normalizeSave(saveRef.current);
      const current: CurrentPuzzle = {
        id,
        themeIndex: generated.themeIndex,
        found: validFound,
        mode: nextMode,
        difficulty: "medium",
        seedKey: id,
        startedAt,
        activeMs: saved?.activeMs ?? 0,
        hintsUsed: saved?.hintsUsed ?? 0,
        mistakes: saved?.mistakes ?? 0,
        training: isTraining,
      };
      applySave({ ...base, current });
      setGrid(generated);
      setPuzzleId(id);
      setMode(nextMode);
      setTraining(isTraining);
      setFound(validFound);
      foundRef.current = validFound;
      setSelection([]);
      setPendingStart(null);
      setFocusCell({ r: 0, c: 0 });
      setHintCells([]);
      setCompleted(false);
      setMessage(
        isTraining
          ? `${generated.theme.title} : entraînement, trouvez les ${generated.words.length} mots`
          : `${generated.theme.title} : trouvez les ${generated.words.length} mots`,
      );
      setScreen("playing");
      audioRef.current?.click();
    },
    [applySave],
  );

  const startDaily = () => {
    startPuzzle(dailyPuzzleId(), "daily", dailyThemeIndex());
  };

  const startFree = (index = 0) => {
    startPuzzle(`free-${index}`, "free", index);
  };

  const resumePuzzle = () => {
    const current = saveRef.current.current;
    if (!current) return;
    startPuzzle(current.id, current.mode, current.themeIndex);
  };

  const goMenu = (focusPrimary = false) => {
    audioRef.current?.click();
    pointerRef.current = null;
    setSelection([]);
    setPendingStart(null);
    setHintCells([]);
    focusMenuRef.current = focusPrimary;
    setScreen("menu");
  };

  useEffect(() => {
    if (screen === "menu" && focusMenuRef.current) {
      focusMenuRef.current = false;
      menuPrimaryRef.current?.focus();
    }
  }, [screen]);

  useEffect(() => {
    if (!completed) return;
    panelRef.current?.querySelector<HTMLElement>(".mp-actions .mp-btn.primary")?.focus();
  }, [completed]);

  const addFound = useCallback(
    (word: string) => {
      const currentGrid = grid;
      if (!currentGrid) return;
      const nextFound = foundRef.current.includes(word) ? foundRef.current : [...foundRef.current, word];
      foundRef.current = nextFound;
      setFound(nextFound);
      const complete = nextFound.length === currentGrid.words.length;
      const base = normalizeSave(saveRef.current);
      const dailyDate = isDailyId(puzzleId) ? puzzleId.slice("daily-".length) : null;
      const alreadyCounted =
        mode === "daily" && dailyDate !== null && base.daily.history.some((entry) => entry.date === dailyDate);
      const counted = !training && !alreadyCounted;
      const previous = base.current && base.current.id === puzzleId ? base.current : null;
      const startedAt = previous && previous.startedAt > 0 ? previous.startedAt : Date.now();
      const nextCurrent = (foundWords: string[]): CurrentPuzzle => ({
        id: puzzleId,
        themeIndex: currentGrid.themeIndex,
        found: foundWords,
        mode,
        difficulty: previous?.difficulty ?? "medium",
        seedKey: previous?.seedKey ?? puzzleId,
        startedAt,
        activeMs: previous?.activeMs ?? 0,
        hintsUsed: previous?.hintsUsed ?? 0,
        mistakes: previous?.mistakes ?? 0,
        training,
      });
      if (complete) {
        const stats = counted
          ? { ...base.stats, words: base.stats.words + 1, completed: base.stats.completed + 1 }
          : base.stats;
        let daily = base.daily;
        if (counted && mode === "daily" && dailyDate !== null) {
          const history = [
            ...base.daily.history,
            {
              date: dailyDate,
              themeIndex: currentGrid.themeIndex,
              stars: 1,
              timeMs: previous?.activeMs ?? 0,
              hintsUsed: previous?.hintsUsed ?? 0,
              mistakes: previous?.mistakes ?? 0,
            },
          ]
            .sort((a, b) => a.date.localeCompare(b.date))
            .slice(-60);
          const streak = base.daily.lastDate === dailyDate ? base.daily.streak : base.daily.streak + 1;
          daily = {
            lastDate: dailyDate,
            streak,
            bestStreak: Math.max(base.daily.bestStreak, streak),
            history,
          };
        }
        applySave({ ...base, stats, daily, current: null });
        setCompleted(true);
        setMessage("Grille terminée ! Tous les mots sont trouvés.");
        setPendingStart(null);
        audioRef.current?.complete();
      } else {
        const stats = counted ? { ...base.stats, words: base.stats.words + 1 } : base.stats;
        applySave({ ...base, stats, current: nextCurrent(nextFound) });
        setMessage(`Mot trouvé : ${word}`);
        audioRef.current?.found();
      }
    },
    [applySave, grid, mode, puzzleId, training],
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

  useEffect(() => {
    if (screen === "playing" && currentGrid && focusGridRef.current) {
      focusGridRef.current = false;
      cellRefs.current["0-0"]?.focus();
    }
  }, [screen, currentGrid]);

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

  const handleDialogKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      goMenu(true);
      return;
    }
    if (event.key !== "Tab") return;
    const panel = panelRef.current;
    if (!panel) return;
    const focusables = Array.from(
      panel.querySelectorAll<HTMLElement>('button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'),
    ).filter((element) => element.offsetParent !== null);
    if (focusables.length === 0) {
      event.preventDefault();
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (event.shiftKey) {
      if (active === first || !panel.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last || !panel.contains(active)) {
      event.preventDefault();
      first.focus();
    }
  };

  const handleGridKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!currentGrid || completed) return;
    const target = event.target as HTMLElement;
    const row = Number(target.dataset.row);
    const col = Number(target.dataset.col);
    if (!Number.isInteger(row) || !Number.isInteger(col)) return;
    let nextRow = row;
    let nextCol = col;
    if (event.key === "ArrowUp") nextRow = Math.max(0, row - 1);
    else if (event.key === "ArrowDown") nextRow = Math.min(currentGrid.size - 1, row + 1);
    else if (event.key === "ArrowLeft") nextCol = Math.max(0, col - 1);
    else if (event.key === "ArrowRight") nextCol = Math.min(currentGrid.size - 1, col + 1);
    else return;
    event.preventDefault();
    const next = { r: nextRow, c: nextCol };
    setFocusCell(next);
    cellRefs.current[cellKey(next)]?.focus();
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
    const dailyDoneToday = save.daily.history.some((entry) => entry.date === dailyKey());
    return (
      <main className="mp-app mp-menu">
        <header className="mp-head">
          <p className="mp-kicker">Mots mêlés du bout des doigts</p>
          <h1>Mots à Plumer</h1>
          <p className="mp-tagline">La grille qui picore les lettres.</p>
        </header>
        <p className="mp-intro">
          Sept cases sur sept, six mots cachés dans tous les sens et une plume pour les attraper.
          Glissez du doigt d'une lettre à l'autre pour tracer un mot, ou touchez le début puis la fin,
          au doigt comme au clavier.
        </p>
        <div className="mp-actions">
          <button ref={menuPrimaryRef} type="button" className="mp-btn primary" onClick={startDaily}>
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
        <p className="mp-daily-note">
          Aujourd'hui : {dailyTheme.title}
          {dailyDoneToday ? " (grille terminée, rejouer en entraînement)" : ""}
        </p>
        {menuAlert && (
          <p className="mp-alert" role="alert">
            {menuAlert}
          </p>
        )}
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
      <header className="mp-game-head" inert={completed ? true : undefined}>
        <button type="button" className="mp-btn small" onClick={() => goMenu(true)}>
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

      <div className="mp-play" inert={completed ? true : undefined}>
        <div className="mp-board">
          <div
            ref={gridRef}
            className="mp-grid"
            role="group"
            aria-label={`Grille ${currentGrid.theme.title}, ${currentGrid.size} par ${currentGrid.size}`}
            style={{
              gridTemplateColumns: `repeat(${currentGrid.size}, 1fr)`,
              gridTemplateRows: `repeat(${currentGrid.size}, 1fr)`,
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            onKeyDown={handleGridKeyDown}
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
                    tabIndex={focusCell.r === r && focusCell.c === c ? 0 : -1}
                    ref={(node) => {
                      cellRefs.current[key] = node;
                    }}
                    onFocus={() => setFocusCell({ r, c })}
                    aria-label={`Ligne ${r + 1}, colonne ${c + 1}, lettre ${letter}${foundKeys.has(key) ? ", mot trouvé" : ""}`}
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
        </div>

        <div className="mp-side">
          <div className="mp-game-info">
            <span className="mp-count" data-testid="found-count">
              Trouvés : {found.length} / {currentGrid.words.length}
            </span>
            <button type="button" className="mp-btn small" onClick={showHint} disabled={completed}>
              Indice
            </button>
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
          {training && <p className="mp-training">Entraînement : statistiques non comptées</p>}
        </div>
      </div>

      {completed && (
        <div
          className="mp-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mp-end-title"
          aria-describedby="mp-end-desc"
          onKeyDown={handleDialogKeyDown}
        >
          <div className="mp-panel" ref={panelRef}>
            <p className="mp-kicker">{currentGrid.theme.title}</p>
            <h2 id="mp-end-title">Grille terminée !</h2>
            <p id="mp-end-desc" className="mp-overlay-text">
              Les {currentGrid.words.length} mots sont plumés.{" "}
              {training
                ? "Entraînement : les statistiques ne changent pas."
                : `Total : ${save.stats.completed} grille${save.stats.completed > 1 ? "s" : ""} terminée${
                    save.stats.completed > 1 ? "s" : ""
                  }.`}
            </p>
            <div className="mp-actions">
              {mode === "free" ? (
                <button
                  type="button"
                  className="mp-btn primary"
                  onClick={() => {
                    focusGridRef.current = true;
                    startFree(nextFreeIndex);
                  }}
                  autoFocus
                >
                  Grille suivante
                </button>
              ) : (
                <button
                  type="button"
                  className="mp-btn primary"
                  onClick={() => {
                    focusGridRef.current = true;
                    startFree(0);
                  }}
                  autoFocus
                >
                  Partie libre
                </button>
              )}
              <button type="button" className="mp-btn" onClick={() => goMenu(true)}>
                Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
