import type { Cell, GeneratedGrid } from "../game/grid";
import { TRACE_SELECTION_COLOR, cellCenter, traceColorFor, tracePoints, wordSegment } from "../game/trace";

interface TraceLayerProps {
  size: number;
  grid: GeneratedGrid;
  found: string[];
  selection: Cell[];
}

const FEATHER_PATH = "M 0 -0.3 C 0.17 -0.16 0.16 0.1 0 0.28 C -0.16 0.1 -0.17 -0.16 0 -0.3 Z";

export function TraceLayer({ size, grid, found, selection }: TraceLayerProps) {
  const foundPlacements = grid.placements.filter((placement) => found.includes(placement.word));
  const last = selection.length > 0 ? selection[selection.length - 1] : null;
  const previous = selection.length > 1 ? selection[selection.length - 2] : null;
  const tip = last ? cellCenter(last) : null;
  let featherTransform = "";
  if (tip) {
    let angle = -35;
    if (previous && last) {
      const from = cellCenter(previous);
      angle = (Math.atan2(tip.y - from.y, tip.x - from.x) * 180) / Math.PI + 90;
    }
    featherTransform = `translate(${tip.x} ${tip.y}) rotate(${angle})`;
  }

  return (
    <svg
      className="mp-trace"
      viewBox={`0 0 ${size} ${size}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <g className="mp-trace-found-group">
        {foundPlacements.map((placement) => {
          const segment = wordSegment(placement.cells);
          if (!segment) return null;
          const color = traceColorFor(grid, placement.word);
          return (
            <line
              key={placement.word}
              className="mp-trace-found"
              data-word={placement.word}
              x1={segment.x1}
              y1={segment.y1}
              x2={segment.x2}
              y2={segment.y2}
              stroke={color}
              strokeWidth={0.14}
              strokeLinecap="round"
              strokeOpacity={0.45}
              pathLength={1}
            />
          );
        })}
      </g>
      {selection.length > 0 && (
        <g className="mp-trace-selection">
          <polyline
            className="mp-trace-select"
            points={tracePoints(selection)}
            fill="none"
            stroke={TRACE_SELECTION_COLOR}
            strokeWidth={0.14}
            strokeOpacity={0.55}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {tip && (
            <>
              <circle className="mp-trace-tip" cx={tip.x} cy={tip.y} r={0.17} fill="#d9a441" />
              <path className="mp-trace-feather" d={FEATHER_PATH} fill="#c75b45" transform={featherTransform} />
            </>
          )}
        </g>
      )}
    </svg>
  );
}
