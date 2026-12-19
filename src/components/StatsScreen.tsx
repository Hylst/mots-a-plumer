import { useEffect, useRef } from "react";
import { THEMES, illustrationThumbUrl } from "../game/content";
import { DIFFICULTIES, DIFFICULTY_ORDER } from "../game/grid";
import { achievementProgress, displayStreak, formatDuration, previousDateKey } from "../game/progress";
import type { SaveData } from "../game/save";
import { TrophyList } from "./TrophyList";

function parseDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function daysLabel(count: number): string {
  return `${count} jour${count > 1 ? "s" : ""}`;
}

interface StatsScreenProps {
  save: SaveData;
  todayKey: string;
  onBack: () => void;
  onWordBook: () => void;
}

export function StatsScreen({ save, todayKey, onBack, onWordBook }: StatsScreenProps) {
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

  const days: string[] = [];
  let cursor = todayKey;
  for (let index = 0; index < 7; index += 1) {
    days.unshift(cursor);
    cursor = previousDateKey(cursor);
  }
  const streakToday = displayStreak(save.daily, todayKey);
  const progress = achievementProgress(save);
  const mistakes = save.stats.mistakes ?? 0;

  return (
    <main className="mp-app mp-stats-screen">
      <button ref={backRef} type="button" className="mp-btn small mp-stats-back" onClick={onBack}>
        Retour
      </button>
      <header className="mp-stats-head">
        <p className="mp-kicker">Bilan de campagne</p>
        <h1>Statistiques</h1>
      </header>
      <section className="mp-stats-section" aria-labelledby="mp-stats-counters-title">
        <h2 id="mp-stats-counters-title">Compteurs</h2>
        <ul className="mp-stats-counters">
          <li>Grilles terminées : {save.stats.completed}</li>
          <li>Mots trouvés : {save.stats.words}</li>
          <li>Série en cours : {daysLabel(streakToday)}</li>
          <li>Meilleure série : {daysLabel(save.daily.bestStreak)}</li>
          <li>Indices utilisés : {save.stats.hintsUsed}</li>
          <li>Erreurs commises : {mistakes}</li>
        </ul>
      </section>
      <section className="mp-stats-section" aria-labelledby="mp-stats-week-title">
        <h2 id="mp-stats-week-title">Semaine et série</h2>
        <ul className="mp-week" aria-label="Sept derniers jours">
          {days.map((dateKey) => {
            const date = parseDateKey(dateKey);
            const done = save.daily.history.some((entry) => entry.date === dateKey);
            const longDate = date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
            const shortDate = date.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" });
            return (
              <li
                key={dateKey}
                className={`mp-day${done ? " done" : ""}${dateKey === todayKey ? " today" : ""}`}
                data-date={dateKey}
                data-done={done ? "true" : "false"}
                data-today={dateKey === todayKey ? "true" : "false"}
              >
                <span
                  className="mp-day-inner"
                  role="img"
                  aria-label={`${longDate}, grille du jour ${done ? "terminée" : "non terminée"}`}
                >
                  <span className="mp-day-label" aria-hidden>
                    {shortDate}
                  </span>
                  <span className="mp-day-dot" aria-hidden>
                    {done ? "✓" : ""}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
        <p className="mp-stats-note">
          La série progresse à chaque grille du jour terminée, et la grille du jour ne compte qu'une seule fois par date.
        </p>
      </section>
      <section className="mp-stats-section" aria-labelledby="mp-stats-themes-title">
        <h2 id="mp-stats-themes-title">Progression par thème</h2>
        <ul className="mp-stats-theme-list">
          {THEMES.map((theme) => {
            const themeProgress = save.themes[theme.id];
            const found = new Set(themeProgress?.wordsFound ?? []);
            const discovered = theme.words.filter((word) => found.has(word)).length;
            const completed = themeProgress?.completed ?? 0;
            const bestStars = themeProgress?.bestStars ?? 0;
            const times = themeProgress?.bestTimes ?? {};
            return (
              <li
                key={theme.id}
                className="mp-stats-theme"
                data-theme={theme.id}
                style={{ borderLeftColor: theme.accent }}
              >
                <div className="mp-stats-theme-head">
                  <img
                    className="mp-theme-thumb mp-wordbook-thumb"
                    src={illustrationThumbUrl(theme)}
                    alt=""
                    width={48}
                    height={48}
                    loading="lazy"
                    decoding="async"
                  />
                  <h3>{theme.title}</h3>
                  <span className="mp-wordbook-count">
                    {discovered} / {theme.words.length} mots
                  </span>
                </div>
                <p className="mp-stats-theme-meta">
                  Grilles terminées : {completed} · Meilleures étoiles : {bestStars} / 3
                </p>
                <ul className="mp-stats-difficulties">
                  {DIFFICULTY_ORDER.map((difficulty) => {
                    const time = times[difficulty];
                    const done = typeof time === "number" && time > 0;
                    return (
                      <li
                        key={difficulty}
                        data-difficulty={difficulty}
                        data-done={done ? "true" : "false"}
                      >
                        {DIFFICULTIES[difficulty].label} :{" "}
                        {done ? `meilleur temps ${formatDuration(time)}` : "Pas encore terminé"}
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="mp-stats-section mp-stats-wordbook" aria-labelledby="mp-stats-wordbook-title">
        <h2 id="mp-stats-wordbook-title">Carnet de mots</h2>
        <p className="mp-stats-note">Retrouvez les définitions des mots découverts dans chaque thème.</p>
        <button type="button" className="mp-btn small" onClick={onWordBook}>
          Ouvrir le carnet de mots
        </button>
      </section>
      <TrophyList unlocked={save.achievements} progress={progress} showProgress />
    </main>
  );
}
