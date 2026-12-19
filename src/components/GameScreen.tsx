import type {
  CSSProperties,
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
  RefObject,
} from "react";
import { formatDuration } from "../game/progress";
import { illustrationThumbUrl } from "../game/content";
import { traceColorFor } from "../game/trace";
import { DIFFICULTIES, cellKey, type Cell, type GeneratedGrid } from "../game/grid";
import { FeatherBurst } from "./Feathers";
import { TraceLayer } from "./TraceLayer";

interface GameScreenProps {
  grid: GeneratedGrid;
  training: boolean;
  found: string[];
  hintsLeft: number;
  message: string;
  completed: boolean;
  settingsOpen: boolean;
  helpOpen: boolean;
  showTimer: boolean;
  elapsedMs: number;
  soundLabel: string;
  hintCells: string[];
  selection: Cell[];
  burst: { word: string; cells: Cell[]; size: number; key: number } | null;
  selectedKeys: Set<string>;
  pendingKey: string;
  focusCell: Cell;
  gridRef: RefObject<HTMLDivElement | null>;
  cellRefs: RefObject<Record<string, HTMLButtonElement | null>>;
  onGoMenu: () => void;
  onToggleSound: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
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
  settingsOpen,
  helpOpen,
  showTimer,
  elapsedMs,
  soundLabel,
  hintCells,
  selection,
  burst,
  selectedKeys,
  pendingKey,
  focusCell,
  gridRef,
  cellRefs,
  onGoMenu,
  onToggleSound,
  onOpenSettings,
  onOpenHelp,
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
  const foundTints = new Map<string, string>();
  for (const placement of grid.placements) {
    if (!found.includes(placement.word)) continue;
    const color = traceColorFor(grid, placement.word);
    for (const cell of placement.cells) {
      const key = cellKey(cell);
      foundKeys.add(key);
      if (!foundTints.has(key)) foundTints.set(key, color);
    }
  }
  const hintKeys = new Set(hintCells);
  return (
    <main className="mp-app mp-game">
      <header className="mp-game-head" inert={completed || settingsOpen || helpOpen ? true : undefined}>
        <button type="button" className="mp-btn small" onClick={onGoMenu}>
          Menu
        </button>
        <div className="mp-game-title">
          <img
            className="mp-theme-thumb mp-game-thumb"
            src={illustrationThumbUrl(grid.theme)}
            alt=""
            aria-hidden="true"
            width={40}
            height={40}
            decoding="async"
          />
          <div className="mp-game-heading">
            <h1>Mots à Plumer</h1>
            <p>
              {grid.theme.title} · {DIFFICULTIES[grid.difficulty].label}
            </p>
          </div>
        </div>
        <div className="mp-game-head-actions">
          <button
            type="button"
            className="mp-btn small"
            onClick={onToggleSound}
            aria-label={soundLabel}
          >
            <span className="mp-sound-long">{soundLabel}</span>
            <span className="mp-sound-short" aria-hidden="true">
              Son
            </span>
          </button>
          <button type="button" className="mp-btn small" onClick={onOpenHelp}>
            Aide
          </button>
        </div>
      </header>

      <div className="mp-play" inert={completed || settingsOpen || helpOpen ? true : undefined}>
        <div className="mp-board">
          <div className="mp-grid-wrap">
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
                const tint = foundTints.get(key);
                return (
                  <button
                    key={key}
                    type="button"
                    className={className}
                    data-row={r}
                    data-col={c}
                    data-letter={letter}
                    data-tint={tint}
                    style={tint ? ({ "--mp-cell-tint": tint } as CSSProperties) : undefined}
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
            <TraceLayer size={grid.size} grid={grid} found={found} selection={selection} />
            {burst && <FeatherBurst key={burst.key} cells={burst.cells} size={burst.size} />}
          </div>
        </div>

        <div className="mp-side">
          <div className="mp-game-info">
            <div className="mp-game-status">
              <span className="mp-count" data-testid="found-count">
                Trouvés : {found.length} / {grid.words.length}
              </span>
              {showTimer && !completed && (
                <span className="mp-timer">Temps : {formatDuration(elapsedMs)}</span>
              )}
            </div>
            <div className="mp-game-info-buttons">
              <button
                type="button"
                className="mp-btn small"
                onClick={onHint}
                disabled={completed || hintsLeft <= 0}
              >
                Indice ({hintsLeft})
              </button>
              <button type="button" className="mp-btn small" onClick={onOpenSettings}>
                Réglages
              </button>
            </div>
          </div>

          <ul className="mp-words" aria-label="Mots à trouver">
            {grid.words.map((word) => {
              const isFound = found.includes(word);
              const color = traceColorFor(grid, word);
              return (
                <li
                  key={word}
                  className={`mp-word ${isFound ? "found" : ""}`}
                  data-word={word}
                  data-found={isFound ? "true" : "false"}
                  style={isFound ? ({ "--mp-word-color": color } as CSSProperties) : undefined}
                >
                  <span className="mp-word-check" aria-hidden>
                    {isFound ? "✓" : "·"}
                  </span>
                  <span
                    className="mp-word-dot"
                    aria-hidden="true"
                    style={isFound ? { backgroundColor: color } : undefined}
                  />
                  {word}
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
