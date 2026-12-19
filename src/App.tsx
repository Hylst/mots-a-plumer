import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { EndDialog, type GameResult } from "./components/EndDialog";
import { GameScreen } from "./components/GameScreen";
import { HelpDialog } from "./components/HelpDialog";
import { MenuScreen } from "./components/MenuScreen";
import { SettingsDialog } from "./components/SettingsDialog";
import { StatsScreen } from "./components/StatsScreen";
import { ThemePicker } from "./components/ThemePicker";
import { WordBookScreen } from "./components/WordBookScreen";
import { MotsAudio } from "./game/audio";
import { definitionOf } from "./game/content";
import {
  THEMES,
  cellKey,
  dailyKey,
  dailyPuzzleId,
  dailyThemeIndex,
  directionLabel,
  generateGrid,
  lineCells,
  matchWord,
  type Cell,
  type DifficultyId,
  type GeneratedGrid,
} from "./game/grid";
import {
  computeStars,
  displayStreak,
  isDailyDone,
  recordCompletion,
  recordWordFound,
} from "./game/progress";
import { loadSave, normalizeSave, persistSave, resetProgress, type CurrentPuzzle, type SaveData } from "./game/save";
import "./game.css";

type Screen = "menu" | "themes" | "playing" | "wordbook" | "stats";

interface ActiveGame {
  grid: GeneratedGrid;
  id: string;
  mode: "daily" | "free";
  difficulty: DifficultyId;
  seedKey: string;
  training: boolean;
  found: string[];
  hintsUsed: number;
  mistakes: number;
  startedAt: number;
  result: GameResult | null;
}

interface StartPuzzleOptions {
  id: string;
  mode: "daily" | "free";
  themeIndex: number;
  difficulty: DifficultyId;
  seedKey: string;
  training: boolean;
  resume?: CurrentPuzzle | null;
}

let freeSeedCounter = 0;

function createFreeSeed(themeId: string): string {
  freeSeedCounter += 1;
  return `free-${themeId}-${Date.now().toString(36)}-${freeSeedCounter.toString(36)}`;
}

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
  const [game, setGame] = useState<ActiveGame | null>(null);
  const gameRef = useRef<ActiveGame | null>(null);
  const [chosenThemeIndex, setChosenThemeIndex] = useState(0);
  const [chosenDifficulty, setChosenDifficulty] = useState<DifficultyId>("medium");
  const [selection, setSelection] = useState<Cell[]>([]);
  const [pendingStart, setPendingStart] = useState<Cell | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [focusCell, setFocusCell] = useState<Cell>({ r: 0, c: 0 });
  const [hintCells, setHintCells] = useState<string[]>([]);
  const [displayMs, setDisplayMs] = useState(0);
  const [message, setMessage] = useState("");
  const [menuAlert, setMenuAlert] = useState("");
  const [burst, setBurst] = useState<{ word: string; cells: Cell[]; size: number; key: number } | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const menuPrimaryRef = useRef<HTMLButtonElement>(null);
  const menuWordBookRef = useRef<HTMLButtonElement>(null);
  const menuStatsRef = useRef<HTMLButtonElement>(null);
  const wordbookReturnRef = useRef<"menu" | "end" | "stats">("menu");
  const focusMenuRef = useRef(false);
  const focusWordBookRef = useRef(false);
  const focusStatsRef = useRef(false);
  const focusGridRef = useRef(false);
  const cellRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const pointerRef = useRef<{ id: number; start: Cell } | null>(null);
  const audioRef = useRef<MotsAudio | null>(null);
  const hintTimerRef = useRef<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const accumulatedRef = useRef(0);
  const segmentStartRef = useRef<number | null>(null);
  const settingsTriggerRef = useRef<HTMLElement | null>(null);
  const settingsWasOpenRef = useRef(false);
  const helpTriggerRef = useRef<HTMLElement | null>(null);
  const helpWasOpenRef = useRef(false);
  const lastHoverKeyRef = useRef<string | null>(null);

  if (!audioRef.current) audioRef.current = new MotsAudio();

  const applySave = useCallback((next: SaveData) => {
    const clean = normalizeSave(next);
    saveRef.current = clean;
    setSave(clean);
    persistSave(clean);
  }, []);

  const commitGame = useCallback((next: ActiveGame | null) => {
    gameRef.current = next;
    setGame(next);
  }, []);

  const clearHint = useCallback(() => {
    if (hintTimerRef.current !== null) {
      window.clearTimeout(hintTimerRef.current);
      hintTimerRef.current = null;
    }
    setHintCells([]);
  }, []);

  const cancelSelection = useCallback(() => {
    pointerRef.current = null;
    setPendingStart(null);
    setSelection([]);
    if (hintTimerRef.current !== null) {
      window.clearTimeout(hintTimerRef.current);
      hintTimerRef.current = null;
    }
    setHintCells([]);
  }, []);

  const clearBurst = useCallback(() => {
    if (burstTimerRef.current !== null) {
      window.clearTimeout(burstTimerRef.current);
      burstTimerRef.current = null;
    }
    setBurst(null);
  }, []);

  const elapsedNow = useCallback((): number => {
    const running = segmentStartRef.current !== null ? Math.max(0, performance.now() - segmentStartRef.current) : 0;
    return Math.max(0, Math.floor(accumulatedRef.current + running));
  }, []);

  const freezeChrono = useCallback((): number => {
    if (segmentStartRef.current !== null) {
      accumulatedRef.current += Math.max(0, performance.now() - segmentStartRef.current);
      segmentStartRef.current = null;
    }
    return Math.max(0, Math.floor(accumulatedRef.current));
  }, []);

  useEffect(() => {
    audioRef.current?.setSettings({
      enabled: save.soundEnabled,
      volume: save.volume,
      ambienceEnabled: save.ambienceEnabled,
    });
  }, [save.soundEnabled, save.volume, save.ambienceEnabled]);

  useEffect(() => {
    const unlock = () => {
      audioRef.current?.unlock();
      window.removeEventListener("pointerdown", unlock, true);
      window.removeEventListener("keydown", unlock, true);
      window.removeEventListener("touchstart", unlock, true);
    };
    window.addEventListener("pointerdown", unlock, { capture: true, passive: true });
    window.addEventListener("keydown", unlock, { capture: true, passive: true });
    window.addEventListener("touchstart", unlock, { capture: true, passive: true });
    return () => {
      window.removeEventListener("pointerdown", unlock, true);
      window.removeEventListener("keydown", unlock, true);
      window.removeEventListener("touchstart", unlock, true);
    };
  }, []);

  useEffect(() => {
    const onVisibility = () => {
      audioRef.current?.handleVisibility(document.visibilityState === "hidden");
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    return () => {
      if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
      if (burstTimerRef.current !== null) window.clearTimeout(burstTimerRef.current);
      audioRef.current?.dispose();
    };
  }, []);

  const ambienceKey = screen === "playing" && game
    ? game.grid.theme.ambience
    : screen === "themes"
      ? THEMES[chosenThemeIndex].ambience
      : null;

  useEffect(() => {
    audioRef.current?.setAmbience(ambienceKey);
  }, [ambienceKey]);

  useEffect(() => {
    if (settingsOpen) {
      settingsWasOpenRef.current = true;
      return;
    }
    if (settingsWasOpenRef.current) {
      settingsWasOpenRef.current = false;
      settingsTriggerRef.current?.focus();
      settingsTriggerRef.current = null;
    }
  }, [settingsOpen]);

  useEffect(() => {
    if (helpOpen) {
      helpWasOpenRef.current = true;
      return;
    }
    if (helpWasOpenRef.current) {
      helpWasOpenRef.current = false;
      helpTriggerRef.current?.focus();
      helpTriggerRef.current = null;
    }
  }, [helpOpen]);

  const chronoPlayingId = screen === "playing" && game && !game.result ? game.id : null;

  useEffect(() => {
    if (!chronoPlayingId) return;
    const startSegment = () => {
      if (segmentStartRef.current === null && document.visibilityState === "visible") {
        segmentStartRef.current = performance.now();
      }
    };
    const stopSegment = () => {
      if (segmentStartRef.current !== null) {
        accumulatedRef.current += Math.max(0, performance.now() - segmentStartRef.current);
        segmentStartRef.current = null;
      }
    };
    const persistTime = () => {
      const active = gameRef.current;
      const current = saveRef.current.current;
      if (active && !active.result && current && current.id === active.id) {
        applySave({ ...saveRef.current, current: { ...current, activeMs: Math.floor(accumulatedRef.current) } });
      }
    };
    startSegment();
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        stopSegment();
        persistTime();
      } else {
        startSegment();
      }
    };
    const onPageHide = () => {
      stopSegment();
      persistTime();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    const interval = window.setInterval(() => {
      const active = gameRef.current;
      const current = saveRef.current.current;
      if (!active || active.result || !current || current.id !== active.id) return;
      const running = segmentStartRef.current !== null ? Math.max(0, performance.now() - segmentStartRef.current) : 0;
      const total = accumulatedRef.current + running;
      setDisplayMs(Math.floor(total));
      applySave({ ...saveRef.current, current: { ...current, activeMs: Math.floor(total) } });
    }, 1000);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      window.clearInterval(interval);
      stopSegment();
    };
  }, [chronoPlayingId, applySave]);

  useEffect(() => {
    if (screen === "playing" && game?.result) {
      panelRef.current?.querySelector<HTMLElement>(".mp-actions .mp-btn.primary")?.focus();
      if (panelRef.current) panelRef.current.scrollTop = 0;
    }
  }, [screen, game?.result]);

  useEffect(() => {
    if (screen === "playing" && game && focusGridRef.current) {
      focusGridRef.current = false;
      cellRefs.current["0-0"]?.focus();
    }
  }, [screen, game]);

  useEffect(() => {
    if (screen !== "playing" || !game || game.result || settingsOpen || helpOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      cancelSelection();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [screen, game, settingsOpen, helpOpen, cancelSelection]);

  useEffect(() => {
    if (screen === "menu" && focusMenuRef.current) {
      focusMenuRef.current = false;
      menuPrimaryRef.current?.focus();
    }
  }, [screen]);

  useEffect(() => {
    if (screen === "menu" && focusWordBookRef.current) {
      focusWordBookRef.current = false;
      menuWordBookRef.current?.focus();
    }
  }, [screen]);

  useEffect(() => {
    if (screen === "menu" && focusStatsRef.current) {
      focusStatsRef.current = false;
      menuStatsRef.current?.focus();
    }
  }, [screen]);

  const openWordBookFromMenu = () => {
    audioRef.current?.click();
    wordbookReturnRef.current = "menu";
    setScreen("wordbook");
  };

  const openStats = () => {
    audioRef.current?.click();
    setScreen("stats");
  };

  const closeStats = useCallback(() => {
    audioRef.current?.click();
    focusStatsRef.current = true;
    setScreen("menu");
  }, []);

  const openWordBookFromStats = () => {
    audioRef.current?.click();
    wordbookReturnRef.current = "stats";
    setScreen("wordbook");
  };

  const closeWordBook = useCallback(() => {
    audioRef.current?.click();
    if (wordbookReturnRef.current === "end") {
      setScreen("playing");
      return;
    }
    if (wordbookReturnRef.current === "stats") {
      setScreen("stats");
      return;
    }
    focusWordBookRef.current = true;
    setScreen("menu");
  }, []);

  const toggleSound = () => {
    const next = normalizeSave({ ...saveRef.current, soundEnabled: !saveRef.current.soundEnabled });
    audioRef.current?.setSettings({
      enabled: next.soundEnabled,
      volume: next.volume,
      ambienceEnabled: next.ambienceEnabled,
    });
    applySave(next);
    audioRef.current?.click();
  };

  const openSettings = () => {
    const active = document.activeElement;
    settingsTriggerRef.current = active instanceof HTMLElement ? active : null;
    audioRef.current?.click();
    setSettingsOpen(true);
  };

  const closeSettings = useCallback(() => {
    setSettingsOpen(false);
  }, []);

  const resetStatistics = () => {
    applySave(resetProgress(saveRef.current, dailyKey()));
  };

  const openHelp = () => {
    const active = document.activeElement;
    helpTriggerRef.current = active instanceof HTMLElement ? active : null;
    audioRef.current?.click();
    setHelpOpen(true);
  };

  const closeHelp = useCallback(() => {
    setHelpOpen(false);
  }, []);

  const startPuzzle = (options: StartPuzzleOptions) => {
    const { id, mode: nextMode, themeIndex, difficulty, seedKey, training: nextTraining, resume } = options;
    let generated: GeneratedGrid;
    try {
      generated = generateGrid(themeIndex, seedKey, difficulty);
    } catch {
      setMenuAlert("Impossible de préparer cette grille. Réessayez.");
      commitGame(null);
      setScreen("menu");
      return;
    }
    setMenuAlert("");
    const resumeFound = resume ? resume.found.filter((word) => generated.words.includes(word)) : [];
    const startedAt = resume && resume.startedAt > 0 ? resume.startedAt : Date.now();
    const base = normalizeSave(saveRef.current);
    const current: CurrentPuzzle = {
      id,
      themeIndex: generated.themeIndex,
      found: resumeFound,
      mode: nextMode,
      difficulty: generated.difficulty,
      seedKey,
      startedAt,
      activeMs: resume?.activeMs ?? 0,
      hintsUsed: Math.min(resume?.hintsUsed ?? 0, generated.maxHints),
      mistakes: resume?.mistakes ?? 0,
      training: nextTraining,
    };
    applySave({ ...base, current });
    accumulatedRef.current = current.activeMs;
    setDisplayMs(current.activeMs);
    segmentStartRef.current = null;
    pointerRef.current = null;
    setSelection([]);
    setPendingStart(null);
    setFocusCell({ r: 0, c: 0 });
    clearHint();
    clearBurst();
    focusGridRef.current = true;
    setMessage(
      nextTraining
        ? `${generated.theme.title} : entraînement, trouvez les ${generated.words.length} mots`
        : `${generated.theme.title} : trouvez les ${generated.words.length} mots`,
    );
    commitGame({
      grid: generated,
      id,
      mode: nextMode,
      difficulty: generated.difficulty,
      seedKey,
      training: nextTraining,
      found: resumeFound,
      hintsUsed: current.hintsUsed,
      mistakes: current.mistakes,
      startedAt,
      result: null,
    });
    setScreen("playing");
  };

  const startDaily = () => {
    audioRef.current?.click();
    const today = dailyKey();
    const id = dailyPuzzleId();
    const saved = saveRef.current.current;
    const existing = saved && saved.id === id ? saved : null;
    const training = isDailyDone(saveRef.current, today) || Boolean(existing?.training);
    startPuzzle({
      id,
      mode: "daily",
      themeIndex: dailyThemeIndex(),
      difficulty: "medium",
      seedKey: id,
      training,
      resume: existing,
    });
  };

  const startFree = (themeIndex = chosenThemeIndex, difficulty = chosenDifficulty) => {
    const normalized = ((themeIndex % THEMES.length) + THEMES.length) % THEMES.length;
    const theme = THEMES[normalized];
    const seedKey = createFreeSeed(theme.id);
    startPuzzle({ id: seedKey, mode: "free", themeIndex: normalized, difficulty, seedKey, training: false });
  };

  const openThemes = () => {
    audioRef.current?.click();
    pointerRef.current = null;
    setSelection([]);
    setPendingStart(null);
    clearHint();
    setMenuAlert("");
    commitGame(null);
    setScreen("themes");
  };

  const resumePuzzle = () => {
    const current = saveRef.current.current;
    if (!current) return;
    audioRef.current?.click();
    startPuzzle({
      id: current.id,
      mode: current.mode,
      themeIndex: current.themeIndex,
      difficulty: current.difficulty,
      seedKey: current.seedKey,
      training: current.training,
      resume: current,
    });
  };

  const goMenu = (focusPrimary = false) => {
    audioRef.current?.click();
    pointerRef.current = null;
    setSelection([]);
    setPendingStart(null);
    clearHint();
    clearBurst();
    const active = gameRef.current;
    if (active && !active.result) {
      const timeMs = freezeChrono();
      const current = saveRef.current.current;
      if (current && current.id === active.id) {
        applySave({ ...saveRef.current, current: { ...current, activeMs: timeMs } });
      }
    }
    commitGame(null);
    focusMenuRef.current = focusPrimary;
    setScreen("menu");
  };

  const addFound = (word: string) => {
    const active = gameRef.current;
    if (!active || active.result) return;
    if (!active.grid.words.includes(word)) return;
    if (!active.found.includes(word)) {
      if (burstTimerRef.current !== null) window.clearTimeout(burstTimerRef.current);
      setBurst({ word, cells: cellsOfWord(active.grid, word), size: active.grid.size, key: Date.now() });
      burstTimerRef.current = window.setTimeout(() => {
        setBurst(null);
        burstTimerRef.current = null;
      }, 750);
    }
    const nextFound = active.found.includes(word) ? active.found : [...active.found, word];
    const complete = nextFound.length === active.grid.words.length;
    const base = normalizeSave(saveRef.current);
    const beforeAchievements = base.achievements;
    const withWord = active.training ? base : recordWordFound(base, active.grid.theme.id, word);
    clearHint();
    if (complete) {
      const timeMs = freezeChrono();
      setDisplayMs(timeMs);
      const stars = computeStars(active.hintsUsed, active.mistakes);
      const completedSave = recordCompletion(withWord, {
        mode: active.mode,
        training: active.training,
        themeIndex: active.grid.themeIndex,
        difficulty: active.difficulty,
        stars,
        timeMs,
        hintsUsed: active.hintsUsed,
        mistakes: active.mistakes,
        date: new Date(),
      });
      applySave(completedSave);
      const unlocked = completedSave.achievements.filter((id) => !beforeAchievements.includes(id));
      const streakToday = displayStreak(completedSave.daily, dailyKey());
      const result: GameResult = {
        stars,
        timeMs,
        hintsUsed: active.hintsUsed,
        mistakes: active.mistakes,
        unlocked,
        mode: active.mode,
        themeId: active.grid.theme.id,
        themeTitle: active.grid.theme.title,
        difficulty: active.difficulty,
        training: active.training,
        streak: active.mode === "daily" && streakToday > 0 ? streakToday : null,
        completedTotal: completedSave.stats.completed,
        wordsCount: active.grid.words.length,
      };
      pointerRef.current = null;
      setSelection([]);
      setPendingStart(null);
      setMessage("Grille terminée ! Tous les mots sont trouvés.");
      commitGame({ ...active, found: nextFound, result });
      audioRef.current?.complete();
      return;
    }
    const current: CurrentPuzzle = {
      id: active.id,
      themeIndex: active.grid.themeIndex,
      found: nextFound,
      mode: active.mode,
      difficulty: active.difficulty,
      seedKey: active.seedKey,
      startedAt: active.startedAt,
      activeMs: elapsedNow(),
      hintsUsed: active.hintsUsed,
      mistakes: active.mistakes,
      training: active.training,
    };
    applySave({ ...withWord, current });
    commitGame({ ...active, found: nextFound });
    const definition = definitionOf(active.grid.theme, word);
    setMessage(definition ? `Mot trouvé : ${word}. ${definition}` : `Mot trouvé : ${word}`);
    audioRef.current?.found();
  };

  const finalizeSelection = (cells: Cell[], currentGrid: GeneratedGrid) => {
    const active = gameRef.current;
    if (!active || active.result) return;
    if (cells.length < 3) return;
    const unfound = currentGrid.words.filter((word) => !active.found.includes(word));
    const word = matchWord(currentGrid, cells, unfound);
    if (word) {
      addFound(word);
      return;
    }
    const already = matchWord(currentGrid, cells, active.found);
    if (already) {
      setMessage("Déjà trouvé !");
      audioRef.current?.alreadyFound();
      return;
    }
    const mistakes = active.mistakes + 1;
    commitGame({ ...active, mistakes });
    const current = saveRef.current.current;
    if (current && current.id === active.id) {
      applySave({ ...saveRef.current, current: { ...current, mistakes, activeMs: elapsedNow() } });
    }
    setMessage("Pas un mot de la grille.");
    audioRef.current?.miss();
  };

  const activateCell = (cell: Cell, silent = false) => {
    const active = gameRef.current;
    if (!active || active.result) return;
    clearHint();
    if (!pendingStart) {
      setPendingStart(cell);
      setSelection([cell]);
      if (!silent) audioRef.current?.tap();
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
    finalizeSelection(cells, active.grid);
  };

  const boardCell = (event: ReactPointerEvent<HTMLDivElement>): Cell | null => {
    const active = gameRef.current;
    if (!active || !gridRef.current) return null;
    return computeCell(gridRef.current, event.clientX, event.clientY, active.grid.size);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const active = gameRef.current;
    if (!active || active.result || pointerRef.current) return;
    const cell = boardCell(event);
    if (!cell) return;
    event.preventDefault();
    pointerRef.current = { id: event.pointerId, start: cell };
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      /* pointeur sans capture */
    }
    clearHint();
    lastHoverKeyRef.current = cellKey(cell);
    setSelection([cell]);
    audioRef.current?.tap();
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const active = gameRef.current;
    const pointer = pointerRef.current;
    if (!pointer || pointer.id !== event.pointerId || !active || active.result) return;
    const cell = boardCell(event);
    if (!cell) return;
    event.preventDefault();
    if (cell.r !== pointer.start.r || cell.c !== pointer.start.c) setPendingStart(null);
    const key = cellKey(cell);
    if (key !== lastHoverKeyRef.current) {
      lastHoverKeyRef.current = key;
      audioRef.current?.tick();
    }
    setSelection(lineCells(pointer.start, cell));
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const active = gameRef.current;
    const pointer = pointerRef.current;
    if (!pointer || pointer.id !== event.pointerId || !active || active.result) return;
    pointerRef.current = null;
    lastHoverKeyRef.current = null;
    const cell = boardCell(event) ?? pointer.start;
    const cells = lineCells(pointer.start, cell);
    setSelection([]);
    if (cells.length === 1) {
      activateCell(pointer.start, true);
      return;
    }
    setPendingStart(null);
    finalizeSelection(cells, active.grid);
  };

  const handlePointerCancel = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerRef.current?.id !== event.pointerId) return;
    pointerRef.current = null;
    lastHoverKeyRef.current = null;
    setSelection([]);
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
      panel.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((element) => element.offsetParent !== null);
    if (focusables.length === 0) {
      event.preventDefault();
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const activeEl = document.activeElement;
    if (event.shiftKey) {
      if (activeEl === first || !panel.contains(activeEl)) {
        event.preventDefault();
        last.focus();
      }
    } else if (activeEl === last || !panel.contains(activeEl)) {
      event.preventDefault();
      first.focus();
    }
  };

  const handleGridKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const active = gameRef.current;
    if (!active || active.result) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      cancelSelection();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if ((event.key === "h" || event.key === "H") && !event.repeat) {
      event.preventDefault();
      showHint();
      return;
    }
    const target = event.target as HTMLElement;
    const row = Number(target.dataset.row);
    const col = Number(target.dataset.col);
    if (!Number.isInteger(row) || !Number.isInteger(col)) return;
    let nextRow = row;
    let nextCol = col;
    if (event.key === "ArrowUp") nextRow = Math.max(0, row - 1);
    else if (event.key === "ArrowDown") nextRow = Math.min(active.grid.size - 1, row + 1);
    else if (event.key === "ArrowLeft") nextCol = Math.max(0, col - 1);
    else if (event.key === "ArrowRight") nextCol = Math.min(active.grid.size - 1, col + 1);
    else return;
    event.preventDefault();
    const next = { r: nextRow, c: nextCol };
    setFocusCell(next);
    cellRefs.current[cellKey(next)]?.focus();
  };

  const showHint = () => {
    const active = gameRef.current;
    if (!active || active.result) return;
    const hintsLeft = active.grid.maxHints - active.hintsUsed;
    if (hintsLeft <= 0) return;
    const word = active.grid.words.find((item) => !active.found.includes(item));
    if (!word) return;
    const cells = cellsOfWord(active.grid, word);
    if (!cells.length) return;
    const first = cells[0];
    const hintsUsed = active.hintsUsed + 1;
    commitGame({ ...active, hintsUsed });
    const current = saveRef.current.current;
    if (current && current.id === active.id) {
      applySave({ ...saveRef.current, current: { ...current, hintsUsed, activeMs: elapsedNow() } });
    }
    setHintCells([cellKey(first)]);
    setMessage(
      `Indice : le mot commence en ligne ${first.r + 1}, colonne ${first.c + 1}, ${directionLabel(cells)}.`,
    );
    setSelection([]);
    setPendingStart(null);
    audioRef.current?.hint();
    if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => {
      setHintCells([]);
      hintTimerRef.current = null;
    }, 4200);
  };

  const soundLabel = save.soundEnabled ? "Couper le son" : "Activer le son";
  const todayKey = dailyKey();

  if (screen === "menu") {
    return (
      <>
        <MenuScreen
          save={save}
          todayKey={todayKey}
          dailyTheme={THEMES[dailyThemeIndex()]}
          dailyDoneToday={isDailyDone(save, todayKey)}
          menuAlert={menuAlert}
          soundLabel={soundLabel}
          settingsOpen={settingsOpen}
          helpOpen={helpOpen}
          menuPrimaryRef={menuPrimaryRef}
          menuWordBookRef={menuWordBookRef}
          menuStatsRef={menuStatsRef}
          onDaily={startDaily}
          onFree={openThemes}
          onResume={resumePuzzle}
          onToggleSound={toggleSound}
          onOpenSettings={openSettings}
          onOpenHelp={openHelp}
          onStats={openStats}
          onWordBook={openWordBookFromMenu}
        />
        {settingsOpen && (
          <SettingsDialog save={save} onChange={applySave} onReset={resetStatistics} onClose={closeSettings} />
        )}
        {helpOpen && <HelpDialog onClose={closeHelp} />}
      </>
    );
  }

  if (screen === "wordbook") {
    return <WordBookScreen save={save} onBack={closeWordBook} />;
  }

  if (screen === "stats") {
    return (
      <StatsScreen
        save={save}
        todayKey={todayKey}
        onBack={closeStats}
        onWordBook={openWordBookFromStats}
      />
    );
  }

  if (screen === "themes") {
    return (
      <ThemePicker
        save={save}
        chosenThemeIndex={chosenThemeIndex}
        chosenDifficulty={chosenDifficulty}
        onChooseTheme={(index) => {
          audioRef.current?.select();
          setChosenThemeIndex(index);
        }}
        onChooseDifficulty={(difficulty) => {
          audioRef.current?.select();
          setChosenDifficulty(difficulty);
        }}
        onPlay={() => {
          audioRef.current?.select();
          startFree(chosenThemeIndex, chosenDifficulty);
        }}
        onBack={() => goMenu(true)}
      />
    );
  }

  if (!game) return null;

  const completed = Boolean(game.result);
  const result = game.result;
  const hintsLeft = Math.max(0, game.grid.maxHints - game.hintsUsed);
  const nextFreeIndex = (game.grid.themeIndex + 1) % THEMES.length;
  const dialogPrimaryLabel = game.mode === "free" ? "Grille suivante" : "Partie libre";
  const selectedKeys = new Set(selection.map(cellKey));
  const pendingKey = pendingStart ? cellKey(pendingStart) : "";

  return (
    <>
      <GameScreen
        grid={game.grid}
        training={game.training}
        found={game.found}
        hintsLeft={hintsLeft}
        message={message}
        completed={completed}
        settingsOpen={settingsOpen}
        helpOpen={helpOpen}
        showTimer={save.showTimer}
        elapsedMs={displayMs}
        soundLabel={soundLabel}
        hintCells={hintCells}
        selection={selection}
        burst={burst}
        selectedKeys={selectedKeys}
        pendingKey={pendingKey}
        focusCell={focusCell}
        gridRef={gridRef}
        cellRefs={cellRefs}
        onGoMenu={() => goMenu(true)}
        onToggleSound={toggleSound}
        onOpenSettings={openSettings}
        onOpenHelp={openHelp}
        onHint={showHint}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onGridKeyDown={handleGridKeyDown}
        onFocusCell={setFocusCell}
        onCellActivate={activateCell}
      >
        {completed && result && (
          <EndDialog
            result={result}
            primaryLabel={dialogPrimaryLabel}
            onPrimary={() => {
              if (game.mode === "free") {
                audioRef.current?.next();
                startFree(nextFreeIndex, game.difficulty);
              } else {
                openThemes();
              }
            }}
            onWordBook={() => {
              audioRef.current?.click();
              wordbookReturnRef.current = "end";
              setScreen("wordbook");
            }}
            onReplay={startDaily}
            onMenu={() => goMenu(true)}
            panelRef={panelRef}
            onKeyDown={handleDialogKeyDown}
          />
        )}
      </GameScreen>
      {settingsOpen && (
        <SettingsDialog save={save} onChange={applySave} onReset={resetStatistics} onClose={closeSettings} />
      )}
      {helpOpen && <HelpDialog onClose={closeHelp} />}
    </>
  );
}
