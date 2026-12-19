import type { KeyboardEvent as ReactKeyboardEvent, RefObject } from "react";
import { illustrationUrl } from "../game/content";
import { DIFFICULTIES, THEMES, type DifficultyId } from "../game/grid";
import { ACHIEVEMENTS, formatDuration, type Stars } from "../game/progress";
import { FeatherRain } from "./Feathers";

export interface GameResult {
  stars: Stars;
  timeMs: number;
  hintsUsed: number;
  mistakes: number;
  unlocked: string[];
  mode: "daily" | "free";
  themeId: string;
  themeTitle: string;
  difficulty: DifficultyId;
  training: boolean;
  streak: number | null;
  completedTotal: number;
  wordsCount: number;
}

interface EndDialogProps {
  result: GameResult;
  primaryLabel: string;
  onPrimary: () => void;
  onWordBook: () => void;
  onMenu: () => void;
  panelRef: RefObject<HTMLDivElement | null>;
  onKeyDown: (event: ReactKeyboardEvent<HTMLDivElement>) => void;
}

export function EndDialog({
  result,
  primaryLabel,
  onPrimary,
  onWordBook,
  onMenu,
  panelRef,
  onKeyDown,
}: EndDialogProps) {
  const starsLabel = `${result.stars} étoile${result.stars > 1 ? "s" : ""} sur 3`;
  const unlockedTitles = ACHIEVEMENTS.filter((achievement) => result.unlocked.includes(achievement.id));
  const theme = THEMES.find((item) => item.id === result.themeId);
  return (
    <div
      className="mp-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mp-end-title"
      aria-describedby="mp-end-desc"
      onKeyDown={onKeyDown}
    >
      <div className="mp-panel" ref={panelRef}>
        <FeatherRain />
        <div className="mp-panel-content">
        {theme && (
          <img
            className="mp-theme-thumb mp-panel-thumb"
            src={illustrationUrl(theme)}
            alt=""
            width={96}
            height={96}
            decoding="async"
          />
        )}
        <p className="mp-kicker">
          {result.themeTitle} · {DIFFICULTIES[result.difficulty].label}
        </p>
        <h2 id="mp-end-title">Grille terminée !</h2>
        <p className="mp-stars mp-result-stars" role="img" aria-label={starsLabel}>
          <span aria-hidden>
            {"★".repeat(result.stars)}
            {"☆".repeat(3 - result.stars)}
          </span>
        </p>
        <p id="mp-end-desc" className="mp-overlay-text">
          Les {result.wordsCount} mots sont plumés.{" "}
          {result.training
            ? "Entraînement : les statistiques ne changent pas."
            : `Total : ${result.completedTotal} grille${result.completedTotal > 1 ? "s" : ""} terminée${
                result.completedTotal > 1 ? "s" : ""
              }.`}
        </p>
        <ul className="mp-result-stats">
          <li>Temps : {formatDuration(result.timeMs)}</li>
          <li>Indices : {result.hintsUsed}</li>
          <li>Erreurs : {result.mistakes}</li>
        </ul>
        {result.training && <p className="mp-training">Entraînement, statistiques non comptées</p>}
        {result.streak !== null && result.streak > 0 && (
          <p className="mp-result-streak">
            Série : {result.streak} jour{result.streak > 1 ? "s" : ""}
          </p>
        )}
        {unlockedTitles.length > 0 && (
          <div className="mp-result-trophies">
            <h3>Trophées débloqués</h3>
            <ul>
              {unlockedTitles.map((achievement) => (
                <li key={achievement.id}>{achievement.title}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="mp-actions">
          <button type="button" className="mp-btn primary" onClick={onPrimary} autoFocus>
            {primaryLabel}
          </button>
          <button type="button" className="mp-btn" onClick={onWordBook}>
            Carnet de mots
          </button>
          <button type="button" className="mp-btn" onClick={onMenu}>
            Menu
          </button>
        </div>
        </div>
      </div>
    </div>
  );
}
