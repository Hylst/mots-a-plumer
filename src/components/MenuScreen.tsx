import type { RefObject } from "react";
import { illustrationUrl, type Theme } from "../game/content";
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
  menuPrimaryRef: RefObject<HTMLButtonElement | null>;
  menuWordBookRef: RefObject<HTMLButtonElement | null>;
  onDaily: () => void;
  onFree: () => void;
  onResume: () => void;
  onToggleSound: () => void;
  onWordBook: () => void;
}

export function MenuScreen({
  save,
  todayKey,
  dailyTheme,
  dailyDoneToday,
  menuAlert,
  soundLabel,
  menuPrimaryRef,
  menuWordBookRef,
  onDaily,
  onFree,
  onResume,
  onToggleSound,
  onWordBook,
}: MenuScreenProps) {
  const dailyStatus = dailyDoneToday ? "Terminée aujourd'hui, rejouer en entraînement" : "À jouer aujourd'hui";
  return (
    <main className="mp-app mp-menu">
      <header className="mp-head">
        <p className="mp-kicker">Mots mêlés du bout des doigts</p>
        <h1>Mots à Plumer</h1>
        <p className="mp-tagline">La grille qui picore les lettres.</p>
      </header>
      <p className="mp-intro">
        Des grilles de sept ou huit cases, des mots cachés dans tous les sens et une plume pour les attraper.
        Glissez du doigt d'une lettre à l'autre pour tracer un mot, ou touchez le début puis la fin, au doigt
        comme au clavier.
      </p>
      <div className="mp-actions">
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
      <div className="mp-day-card">
        <img
          className="mp-theme-thumb mp-day-thumb"
          src={illustrationUrl(dailyTheme)}
          alt=""
          width={96}
          height={96}
          decoding="async"
        />
        <p className="mp-daily-note">
          Aujourd'hui : {dailyTheme.title} · {dailyStatus}
        </p>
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
        <button ref={menuWordBookRef} type="button" className="mp-btn small" onClick={onWordBook}>
          Carnet de mots
        </button>
      </div>
      <TrophyList unlocked={save.achievements} />
      <footer className="mp-credit">
        Créé par Geoffroy Streit (Hylst), avec l'aide d'une IA. Graphismes et illustrations générés par IA.
      </footer>
    </main>
  );
}
