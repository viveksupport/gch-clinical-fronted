// MonthBarChart.jsx
// One month-by-month SVG bar chart: the y grid and labels, the month names, and a hover target per month.
// Shared by occupancy/MovementChart.jsx and wounds/WoundMovementChart.jsx (their helpers are in monthBars.js).
// Styled by the .occ-chart__* rules in Occupancy.css.
//
// Props:
//   id       = a unique id for this chart's gradients
//   width, height
//   months   = [{ month (a unique key), label (the name under the bars), is_partial, ...the figures }]
//   scale    = { min, max, step } for the y axis
//   hovered  = the index of the month under the mouse, or null; onHover(index | null) sets it
//   bars(figures, x, band, y, fill) draws one month's bars; fill(name) gives a bar colour's gradient
//   label    = the chart's description for screen readers

import { PAD, ticks } from "./monthBars";

// The bar fills: each colour strong at the data end, a little lighter towards the baseline.
// [name, CSS colour, data end at the top?]
const FILLS = [["in", "var(--series-in)", true], ["out", "var(--series-out)", true], ["gain", "var(--good)", true], ["loss", "var(--bad)", false]];

function Gradients({ id }) {
  return (
    <defs>
      {FILLS.map(([name, colour, dataAtTop]) => (
        <linearGradient key={name} id={`${id}-${name}`} x1="0" y1={dataAtTop ? "0" : "1"} x2="0" y2={dataAtTop ? "1" : "0"}>
          <stop offset="0%" style={{ stopColor: colour }} />
          <stop offset="100%" style={{ stopColor: colour, stopOpacity: 0.72 }} />
        </linearGradient>
      ))}
    </defs>
  );
}

export default function MonthBarChart({ id, width, height, months, scale, hovered, onHover, bars, label }) {
  const plotW = Math.max(width - PAD.left - PAD.right, 0);
  const plotH = height - PAD.top - PAD.bottom;
  const band = plotW / months.length;                        // each month's slot
  const y = (value) => PAD.top + ((scale.max - value) / (scale.max - scale.min)) * plotH;
  const fill = (name) => `url(#${id}-${name})`;

  return (
    <svg width={width} height={height} role="img" aria-label={label} className={`occ-chart__svg${hovered != null ? " is-focus" : ""}`}>
      <Gradients id={id} />
      {ticks(scale.min, scale.max, scale.step).map((value) => (
        <g key={value}>
          <line x1={PAD.left} x2={width - PAD.right} y1={y(value)} y2={y(value)}
            className={value === 0 ? "occ-chart__zero" : "occ-chart__grid"} />
          <text x={PAD.left - 8} y={y(value)} className="occ-chart__ylabel">{value.toLocaleString()}</text>
        </g>
      ))}
      {months.map((month, index) => {
        const x = PAD.left + index * band;
        return (
          <g key={month.month} className={`occ-chart__month${hovered === index ? " is-hovered" : ""}`} style={{ "--i": index }}>
            {hovered === index && <rect x={x} y={PAD.top} width={band} height={plotH} rx="6" className="occ-chart__hover" />}
            <g className="occ-chart__bars">{bars(month, x, band, y, fill)}</g>
            <text x={x + band / 2} y={height - 8} className={`occ-chart__xlabel${month.is_partial ? " occ-chart__xlabel--now" : ""}`}>
              {month.label}
            </text>
            {/* the hover target: the whole month slot, bigger than the bars */}
            <rect x={x} y={PAD.top} width={band} height={plotH} fill="transparent"
              onMouseEnter={() => onHover(index)} onMouseLeave={() => onHover(null)} />
          </g>
        );
      })}
    </svg>
  );
}
