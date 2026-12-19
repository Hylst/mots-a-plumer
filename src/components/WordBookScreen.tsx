import { useEffect, useRef } from "react";
import { THEMES, definitionOf, illustrationThumbUrl } from "../game/content";
import type { SaveData } from "../game/save";

interface WordBookScreenProps {
  save: SaveData;
  onBack: () => void;
}

export function WordBookScreen({ save, onBack }: WordBookScreenProps) {
  const backRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    backRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      onBack();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onBack]);

  const discoveredTotal = THEMES.reduce(
    (total, theme) => total + (save.themes[theme.id]?.wordsFound.length ?? 0),
    0,
  );
  const totalWords = THEMES.reduce((total, theme) => total + theme.words.length, 0);
  const totalLabel = `${discoveredTotal} mot${discoveredTotal > 1 ? "s" : ""} découvert${
    discoveredTotal > 1 ? "s" : ""
  } sur ${totalWords}`;

  return (
    <main className="mp-app mp-wordbook">
      <button ref={backRef} type="button" className="mp-btn small mp-wordbook-back" onClick={onBack}>
        Retour
      </button>
      <header className="mp-wordbook-head">
        <p className="mp-kicker">Carnet de campagne</p>
        <h1>Carnet de mots</h1>
        <p className="mp-wordbook-total" data-testid="wordbook-total">
          {totalLabel}
        </p>
      </header>
      <p className="mp-intro">
        Chaque mot trouvé dans une grille s'ajoute ici avec sa définition. Revenez compléter le carnet au fil
        des thèmes.
      </p>
      <div className="mp-wordbook-themes">
        {THEMES.map((theme) => {
          const found = new Set(save.themes[theme.id]?.wordsFound ?? []);
          const discovered = theme.words.filter((word) => found.has(word));
          return (
            <section
              key={theme.id}
              className="mp-wordbook-theme"
              style={{ borderLeftColor: theme.accent }}
              data-theme={theme.id}
            >
              <div className="mp-wordbook-theme-head">
                <img
                  className="mp-theme-thumb mp-wordbook-thumb"
                  src={illustrationThumbUrl(theme)}
                  alt=""
                  width={48}
                  height={48}
                  loading="lazy"
                  decoding="async"
                />
                <h2>{theme.title}</h2>
                <span className="mp-wordbook-count">
                  {discovered.length} / {theme.words.length}
                </span>
              </div>
              {discovered.length > 0 ? (
                <dl className="mp-wordbook-list">
                  {discovered.map((word) => (
                    <div key={word} className="mp-wordbook-entry" data-word={word}>
                      <dt>{word}</dt>
                      <dd>{definitionOf(theme, word)}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="mp-wordbook-empty">Aucun mot découvert pour ce thème.</p>
              )}
            </section>
          );
        })}
      </div>
    </main>
  );
}
