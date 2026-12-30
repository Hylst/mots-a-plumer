import type { RefObject } from "react";
import { illustrationThumbUrl, type Theme } from "../game/content";
import { displayStreak } from "../game/progress";
import type { SaveData } from "../game/save";
import { StatsSummary } from "./StatsSummary";
import { TrophyList } from "./TrophyList";

interface MenuScreenProps {
  save: SaveData;
  todayKey: string;
  dailyTheme: Theme;
  dailyDoneToday: boolean;
  menuAlert: string;
  soundLabel: string;
  settingsOpen: boolean;
  helpOpen: boolean;
  menuPrimaryRef: RefObject<HTMLButtonElement | null>;
  menuWordBookRef: RefObject<HTMLButtonElement | null>;
  menuStatsRef: RefObject<HTMLButtonElement | null>;
  onDaily: () => void;
  onFree: () => void;
  onResume: () => void;
  onToggleSound: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  onStats: () => void;
  onWordBook: () => void;
}

export function MenuScreen({
  save,
  todayKey,
  dailyTheme,
  dailyDoneToday,
  menuAlert,
  soundLabel,
  settingsOpen,
  helpOpen,
  menuPrimaryRef,
  menuWordBookRef,
  menuStatsRef,
  onDaily,
  onFree,
  onResume,
  onToggleSound,
  onOpenSettings,
  onOpenHelp,
  onStats,
  onWordBook,
}: MenuScreenProps) {
  const dailyStatus = dailyDoneToday ? "Terminée aujourd'hui, rejouer en entraînement" : "À jouer aujourd'hui";
  const dateLabel = new Date().toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const streak = displayStreak(save.daily, todayKey);
  return (
    <main className="mp-app mp-menu" inert={settingsOpen || helpOpen ? true : undefined}>
      <header className="mp-head mp-menu-hero">
        <svg
          className="mp-feather-motif"
          viewBox="0 0 48 48"
          width="44"
          height="44"
          aria-hidden="true"
          focusable="false"
        >
          <path
            d="M40 7C27 9 16 18 13 32l7 4c5-11 12-18 20-21-6 5-12 12-16 21 7-1 12-4 15-10 4-6 4-12 1-19Z"
            fill="#c75b45"
          />
          <path
            d="M9 42c4-11 11-19 21-25"
            fill="none"
            stroke="#47653c"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
        <p className="mp-kicker">Mots mêlés du bout des doigts</p>
        <h1>Mots à Plumer</h1>
        <p className="mp-tagline">La grille qui picore les lettres.</p>
      </header>
      <p className="mp-intro">
        Des grilles de sept ou huit cases, des mots cachés dans tous les sens et une plume pour les attraper.
        Glissez du doigt d'une lettre à l'autre pour tracer un mot, ou touchez le début puis la fin, au doigt
        comme au clavier.
      </p>
      <div className="mp-day-card">
        <img
          className="mp-theme-thumb mp-day-thumb"
          src={illustrationThumbUrl(dailyTheme)}
          alt=""
          width={96}
          height={96}
          decoding="async"
        />
        <div className="mp-day-body">
          <p className="mp-day-kicker">Grille du jour</p>
          <p className="mp-day-date">{dateLabel}</p>
          <p className="mp-daily-note">
            Aujourd'hui : {dailyTheme.title} · {dailyStatus}
          </p>
          <p className="mp-day-streak">
            Série : {streak} jour{streak > 1 ? "s" : ""}
          </p>
        </div>
      </div>
      <div className="mp-actions mp-menu-actions">
        <button
          ref={menuPrimaryRef}
          type="button"
          className="mp-btn primary"
          onClick={onDaily}
          aria-label={`Grille du jour : ${dailyStatus}`}
        >
          Grille du jour
        </button>
        <button type="button" className="mp-btn" onClick={onFree}>
          Partie libre
        </button>
        {save.current && (
          <button type="button" className="mp-btn" onClick={onResume}>
            Reprendre la grille
          </button>
        )}
      </div>
      {menuAlert && (
        <p className="mp-alert" role="alert">
          {menuAlert}
        </p>
      )}
      <StatsSummary save={save} todayKey={todayKey} />
      <div className="mp-menu-tools">
        <button type="button" className="mp-btn small" onClick={onToggleSound}>
          {soundLabel}
        </button>
        <button type="button" className="mp-btn small" onClick={onOpenSettings}>
          Réglages
        </button>
        <button ref={menuStatsRef} type="button" className="mp-btn small" onClick={onStats}>
          Statistiques
        </button>
        <button type="button" className="mp-btn small" onClick={onOpenHelp}>
          Aide
        </button>
        <button ref={menuWordBookRef} type="button" className="mp-btn small" onClick={onWordBook}>
          Carnet de mots
        </button>
      </div>
      <TrophyList unlocked={save.achievements} />
      <footer className="mp-credit">
        Créé par Geoffroy Streit (Hylst), avec l'aide d'une IA. Graphismes générés par IA. Illustrations générées par IA.
        <span className="mp-credit-audio">
          Sons synthétisés en Web Audio. Ambiances générées par IA et orchestrées localement.
        </span>
      </footer>
    </main>
  );
}
