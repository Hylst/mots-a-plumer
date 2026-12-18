import { ACHIEVEMENTS } from "../game/progress";

interface TrophyListProps {
  unlocked: string[];
}

export function TrophyList({ unlocked }: TrophyListProps) {
  const owned = new Set(unlocked);
  return (
    <section className="mp-trophies" aria-labelledby="mp-trophies-title">
      <h2 id="mp-trophies-title">
        Trophées <span className="mp-trophies-count">{owned.size} / {ACHIEVEMENTS.length}</span>
      </h2>
      <ul className="mp-trophy-list">
        {ACHIEVEMENTS.map((achievement) => {
          const has = owned.has(achievement.id);
          return (
            <li
              key={achievement.id}
              className={`mp-trophy${has ? " unlocked" : " locked"}`}
              data-achievement={achievement.id}
              data-unlocked={has ? "true" : "false"}
            >
              <span className="mp-trophy-mark" aria-hidden>
                {has ? "✓" : "○"}
              </span>
              <span className="mp-trophy-body">
                <span className="mp-trophy-title">
                  {achievement.title} <span className="mp-trophy-state">{has ? "Obtenu" : "Verrouillé"}</span>
                </span>
                <span className="mp-trophy-desc">{achievement.description}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
