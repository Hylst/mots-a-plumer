import { ACHIEVEMENTS, type AchievementProgress } from "../game/progress";

interface TrophyListProps {
  unlocked: string[];
  progress?: AchievementProgress[];
  showProgress?: boolean;
}

export function TrophyList({ unlocked, progress, showProgress = false }: TrophyListProps) {
  const owned = new Set(unlocked);
  const progressById = new Map((progress ?? []).map((item) => [item.id, item]));
  return (
    <section className="mp-trophies" aria-labelledby="mp-trophies-title">
      <h2 id="mp-trophies-title">
        Trophées <span className="mp-trophies-count">{owned.size} / {ACHIEVEMENTS.length}</span>
      </h2>
      <ul className="mp-trophy-list">
        {ACHIEVEMENTS.map((achievement) => {
          const has = owned.has(achievement.id);
          const detail = showProgress ? progressById.get(achievement.id) : undefined;
          const percent = detail ? Math.round(detail.ratio * 100) : 0;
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
                {detail && (
                  <span className="mp-trophy-progress">
                    <span className="mp-trophy-ratio">
                      {detail.current} / {detail.target}
                    </span>
                    <span className="mp-trophy-progress-track" aria-hidden="true">
                      <span
                        className="mp-trophy-progress-bar"
                        style={{ width: `${percent}%` }}
                      />
                    </span>
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
