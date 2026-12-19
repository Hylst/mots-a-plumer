import type { CSSProperties } from "react";
import type { Cell } from "../game/grid";
import { useReducedMotion } from "../useReducedMotion";

const BURST_PARTICLES = [
  { dx: "-22px", dy: "-28px", rot: "-42deg", delay: "0ms" },
  { dx: "4px", dy: "-38px", rot: "18deg", delay: "40ms" },
  { dx: "26px", dy: "-20px", rot: "58deg", delay: "80ms" },
];

interface FeatherBurstProps {
  cells: Cell[];
  size: number;
}

export function FeatherBurst({ cells, size }: FeatherBurstProps) {
  const reducedMotion = useReducedMotion();
  if (reducedMotion || cells.length === 0 || size <= 0) return null;
  const anchors = cells.length > 1 ? [cells[0], cells[cells.length - 1]] : [cells[0]];
  return (
    <div className="mp-feather-burst" aria-hidden="true">
      {anchors.map((cell, anchorIndex) =>
        BURST_PARTICLES.map((particle, index) => (
          <span
            key={`${anchorIndex}-${index}`}
            className="mp-feather-particle"
            style={
              {
                left: `${((cell.c + 0.5) / size) * 100}%`,
                top: `${((cell.r + 0.5) / size) * 100}%`,
                "--dx": particle.dx,
                "--dy": particle.dy,
                "--rot": particle.rot,
                "--delay": particle.delay,
              } as CSSProperties
            }
          />
        )),
      )}
    </div>
  );
}

const RAIN_PARTICLES = [
  { left: "8%", drift: "-14px", rot: "-120deg", delay: "0ms" },
  { left: "19%", drift: "18px", rot: "140deg", delay: "90ms" },
  { left: "31%", drift: "-8px", rot: "-90deg", delay: "40ms" },
  { left: "44%", drift: "22px", rot: "160deg", delay: "130ms" },
  { left: "56%", drift: "-18px", rot: "-150deg", delay: "70ms" },
  { left: "68%", drift: "12px", rot: "110deg", delay: "150ms" },
  { left: "79%", drift: "-10px", rot: "-100deg", delay: "20ms" },
  { left: "90%", drift: "16px", rot: "130deg", delay: "110ms" },
];

export function FeatherRain() {
  const reducedMotion = useReducedMotion();
  if (reducedMotion) return null;
  return (
    <div className="mp-feather-rain" aria-hidden="true">
      {RAIN_PARTICLES.map((particle, index) => (
        <span
          key={index}
          className="mp-feather-rain-particle"
          style={
            {
              left: particle.left,
              "--drift": particle.drift,
              "--rot": particle.rot,
              "--delay": particle.delay,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
