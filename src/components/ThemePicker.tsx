import { useEffect, useRef } from "react";
import { illustrationThumbUrl } from "../game/content";
import { DIFFICULTIES, DIFFICULTY_ORDER, THEMES, type DifficultyId } from "../game/grid";
import type { SaveData } from "../game/save";

interface ThemePickerProps {
  save: SaveData;
  chosenThemeIndex: number;
  chosenDifficulty: DifficultyId;
  onChooseTheme: (index: number) => void;
  onChooseDifficulty: (difficulty: DifficultyId) => void;
  onPlay: () => void;
  onBack: () => void;
}

export function ThemePicker({
  save,
  chosenThemeIndex,
  chosenDifficulty,
  onChooseTheme,
  onChooseDifficulty,
  onPlay,
  onBack,
}: ThemePickerProps) {
  const pickerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const selected = pickerRef.current?.querySelector<HTMLButtonElement>('.mp-theme-card[aria-pressed="true"]');
    (selected ?? pickerRef.current?.querySelector<HTMLButtonElement>(".mp-theme-card"))?.focus();
  }, []);
  const config = DIFFICULTIES[chosenDifficulty];
  const hintWord = config.maxHints > 1 ? "indices disponibles" : "indice disponible";
  const note = `${config.size} cases sur ${config.size}, ${config.wordCount} mots, ${config.maxHints} ${hintWord} · ${
    config.directionMode === "orthogonal" ? "lignes droites uniquement" : "tous les sens"
  }`;
  return (
    <main className="mp-app mp-menu mp-picker" ref={pickerRef}>
      <header className="mp-head">
        <p className="mp-kicker">Partie libre</p>
        <h1>Choisir un thème</h1>
      </header>
      <section className="mp-theme-section" aria-label="Thèmes">
        <div className="mp-theme-grid" role="group" aria-label="Thèmes">
          {THEMES.map((theme, index) => {
            const progress = save.themes[theme.id];
            const stars = progress?.bestStars ?? 0;
            const completed = progress?.completed ?? 0;
            return (
              <button
                key={theme.id}
                type="button"
                className="mp-theme-card"
                aria-pressed={chosenThemeIndex === index}
                onClick={() => onChooseTheme(index)}
              >
                <img
                  className="mp-theme-thumb"
                  src={illustrationThumbUrl(theme)}
                  alt=""
                  width={64}
                  height={64}
                  loading="lazy"
                  decoding="async"
                />
                <span className="mp-theme-title">{theme.title}</span>
                <span className="mp-theme-meta">Terminées : {completed}</span>
                <span
                  className="mp-stars"
                  role="img"
                  aria-label={`${stars} étoile${stars > 1 ? "s" : ""} sur 3`}
                >
                  <span aria-hidden>
                    {"★".repeat(stars)}
                    {"☆".repeat(3 - stars)}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>
      <section className="mp-diff-section" aria-label="Difficulté">
        <h2>Difficulté</h2>
        <div className="mp-diff" role="group" aria-label="Difficulté">
          {DIFFICULTY_ORDER.map((difficulty) => (
            <button
              key={difficulty}
              type="button"
              className="mp-btn mp-diff-btn"
              aria-pressed={chosenDifficulty === difficulty}
              onClick={() => onChooseDifficulty(difficulty)}
            >
              {DIFFICULTIES[difficulty].label}
            </button>
          ))}
        </div>
        <p className="mp-diff-note">{note}</p>
      </section>
      <div className="mp-actions">
        <button type="button" className="mp-btn" onClick={onBack}>
          Retour
        </button>
        <button type="button" className="mp-btn primary" onClick={onPlay}>
          Jouer
        </button>
      </div>
    </main>
  );
}
