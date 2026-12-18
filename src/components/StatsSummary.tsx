import { displayStreak, previousDateKey } from "../game/progress";
import type { SaveData } from "../game/save";

function parseDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day);
}

interface StatsSummaryProps {
  save: SaveData;
  todayKey: string;
}

export function StatsSummary({ save, todayKey }: StatsSummaryProps) {
  const streak = displayStreak(save.daily, todayKey);
  const days: string[] = [];
  let cursor = todayKey;
  for (let index = 0; index < 7; index += 1) {
    days.unshift(cursor);
    cursor = previousDateKey(cursor);
  }
  return (
    <section className="mp-summary" aria-label="Statistiques et progression">
      <div className="mp-stats">
        <span>Grilles terminées : {save.stats.completed}</span>
        <span>Mots trouvés : {save.stats.words}</span>
        <span>
          Série : {streak} jour{streak > 1 ? "s" : ""}
        </span>
        <span>
          Meilleure série : {save.daily.bestStreak} jour{save.daily.bestStreak > 1 ? "s" : ""}
        </span>
      </div>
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
    </section>
  );
}
