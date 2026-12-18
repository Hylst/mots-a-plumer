import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
  RefObject,
} from "react";
import { DIFFICULTIES, cellKey, type Cell, type GeneratedGrid } from "../game/grid";

interface GameScreenProps {
  grid: GeneratedGrid;
  training: boolean;
  found: string[];
  hintsLeft: number;
  message: string;
  completed: boolean;
  soundLabel: string;
  hintCells: string[];
  selectedKeys: Set<string>;
  pendingKey: string;
  focusCell: Cell;
  gridRef: RefObject<HTMLDivElement | null>;
  cellRefs: RefObject<Record<string, HTMLButtonElement | null>>;
  onGoMenu: () => void;
  onToggleSound: () => void;
  onHint: () => void;
  onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerCancel: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onGridKeyDown: (event: ReactKeyboardEvent<HTMLDivElement>) => void;
  onFocusCell: (cell: Cell) => void;
  onCellActivate: (cell: Cell) => void;
  children?: ReactNode;
}

export function GameScreen({
  grid,
  training,
  found,
  hintsLeft,
  message,
  completed,
  soundLabel,
  hintCells,
  selectedKeys,
  pendingKey,
  focusCell,
  gridRef,
  cellRefs,
  onGoMenu,
  onToggleSound,
  onHint,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onGridKeyDown,
  onFocusCell,
  onCellActivate,
  children,
}: GameScreenProps) {
  const foundKeys = new Set<string>();
  for (const word of found) {
    const placement = grid.placements.find((item) => item.word === word);
    for (const cell of placement?.cells ?? []) foundKeys.add(cellKey(cell));
  }
  const hintKeys = new Set(hintCells);
  return (
    <main className="mp-app mp-game">
      <header className="mp-game-head" inert={completed ? true : undefined}>
        <button type="button" className="mp-btn small" onClick={onGoMenu}>
          Menu
        </button>
        <div className="mp-game-title">
          <h1>Mots à Plumer</h1>
          <p>
            {grid.theme.title} · {DIFFICULTIES[grid.difficulty].label}
          </p>
        </div>
        <button type="button" className="mp-btn small" onClick={onToggleSound}>
          {soundLabel}
        </button>
      </header>

      <div className="mp-play" inert={completed ? true : undefined}>
        <div className="mp-board">
          <div
            ref={gridRef}
            className="mp-grid"
            data-size={grid.size}
            role="group"
            aria-label={`Grille ${grid.theme.title}, ${grid.size} par ${grid.size}`}
            style={{
              gridTemplateColumns: `repeat(${grid.size}, 1fr)`,
              gridTemplateRows: `repeat(${grid.size}, 1fr)`,
            }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
            onKeyDown={onGridKeyDown}
          >
            {grid.letters.map((row, r) =>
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
                    onFocus={() => onFocusCell({ r, c })}
                    aria-label={`Ligne ${r + 1}, colonne ${c + 1}, lettre ${letter}${foundKeys.has(key) ? ", mot trouvé" : ""}`}
                    onClick={(event) => {
                      if (event.detail === 0) onCellActivate({ r, c });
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
              Trouvés : {found.length} / {grid.words.length}
            </span>
            <button
              type="button"
              className="mp-btn small"
              onClick={onHint}
              disabled={completed || hintsLeft <= 0}
            >
              Indice ({hintsLeft})
            </button>
          </div>

          <ul className="mp-words" aria-label="Mots à trouver">
            {grid.words.map((word) => {
              const isFound = found.includes(word);
              return (
                <li
                  key={word}
                  className={`mp-word ${isFound ? "found" : ""}`}
                  data-word={word}
                  data-found={isFound ? "true" : "false"}
                >
                  <span aria-hidden>{isFound ? "✓" : "·"}</span> {word}
                </li>
              );
            })}
          </ul>

          <p className="mp-message" role="status" aria-live="polite">
            {message}
          </p>
          {training && <p className="mp-training">Entraînement, statistiques non comptées</p>}
        </div>
      </div>
      {children}
    </main>
  );
}
