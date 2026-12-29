// WoundNetMovementChart.jsx
// "Net movement": every week of the period (Monday to Sunday), a pair of columns (New in teal, Closed in grey-green) and, under
// them, the net change (new − closed): red "+12" when wounds went up, green "−9" when they came down.
// Hovering a week shows its dates and all three numbers. Above: the period's new, closed and net totals.
//
// Props:
//   rows       = useWoundCategory().movement: [{ week_start, week_end, week_label: "05 Oct", is_partial, new_wounds,
//                closed_wounds, net_movement }]
//   periodText = "1 Jun 2026 – 5 Dec 2026"
//   loading, error

import { ArrowLeftRight } from "lucide-react";

const PLOT_HEIGHT = 200; // px from the baseline to the top gridline (the same as .wd-net__grid in Wounds.css)

// 1234 → "1,234"
function niceNumber(value) {
  return (value ?? 0).toLocaleString();
}

// +12 / −9 / 0, with a real minus sign
function signed(value) {
  if (value > 0) return `+${niceNumber(value)}`;
  if (value < 0) return `−${niceNumber(-value)}`;
  return "0";
}

// "up" (more wounds: bad), "down" (fewer: good) or "flat"
function toneOf(value) {
  return value > 0 ? "up" : value < 0 ? "down" : "flat";
}

// "2026-10-05" → "5 Oct"
function shortDate(text) {
  return new Date(`${text}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

// "5 Oct – 11 Oct", plus "(part week)" when the week is cut to the period
function weekText(row) {
  return `${shortDate(row.week_start)} – ${shortDate(row.week_end)}${row.is_partial ? " (part week)" : ""}`;
}

// A round top for the y axis: 157 → 160, 76 → 80, so the gridlines land on round numbers
function niceTop(value) {
  if (value <= 0) return 4;
  const step = 10 ** Math.floor(Math.log10(value));
  const top = Math.ceil(value / step) * step;
  return top % 4 === 0 ? top : Math.ceil(value / (step / 2)) * (step / 2);
}

export default function WoundNetMovementChart({ rows, periodText, loading, error }) {
  const newTotal = rows.reduce((sum, row) => sum + row.new_wounds, 0);
  const closedTotal = rows.reduce((sum, row) => sum + row.closed_wounds, 0);
  const net = newTotal - closedTotal;
  const top = niceTop(Math.max(0, ...rows.flatMap((row) => [row.new_wounds, row.closed_wounds])));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((share) => Math.round(top * share));
  const height = (value) => `${(value / top) * PLOT_HEIGHT}px`;

  // Long periods have many weeks: smaller gaps, some labels left out, and past 30 weeks the net change only on hover
  const isLong = rows.length > 16;
  const labelEvery = Math.ceil(rows.length / 16);   // 1 = every week, 2 = every other week ...
  const showChips = rows.length <= 30;

  let content;
  if (loading) content = <p className="occ-none">Loading net movement…</p>;
  else if (error) content = <p className="occ-none">Could not load net movement ({error}).</p>;
  else if (rows.length === 0) content = <p className="occ-none">No weeks in this period.</p>;
  else content = (
    <div className="wd-net__plot">
      <div className="wd-net__grid" aria-hidden="true">
        {ticks.slice().reverse().map((tick) => (
          <div key={tick} className="wd-net__gridline"><span>{niceNumber(tick)}</span></div>
        ))}
      </div>
      <ol className="wd-net__months" style={{ "--months": rows.length, ...(isLong ? { gap: 2 } : {}) }}>
        {rows.map((row, index) => (
          <li key={row.week_start} className="wd-net__month" style={{ "--row-delay": `${index * 20}ms` }}
            aria-label={`${weekText(row)}: ${row.new_wounds} new, ${row.closed_wounds} closed, net ${signed(row.net_movement)}`}>
            <div className="wd-net__pair">
              <span className="wd-net__bar wd-net__bar--new" style={{ height: height(row.new_wounds) }} />
              <span className="wd-net__bar wd-net__bar--closed" style={{ height: height(row.closed_wounds) }} />
              <span className="wd-net__tip" role="tooltip">
                <strong>{weekText(row)}</strong>
                <span>New {niceNumber(row.new_wounds)} · Closed {niceNumber(row.closed_wounds)}</span>
                <span>Net {signed(row.net_movement)}</span>
              </span>
            </div>
            <span className="wd-net__label">{index % labelEvery === 0 ? row.week_label : "\u00a0"}</span>
            {showChips && (
              <span className={`wd-net__chip wd-net--${toneOf(row.net_movement)}`} style={isLong ? { padding: "1px 3px" } : undefined}>
                {signed(row.net_movement)}
              </span>
            )}
          </li>
        ))}
      </ol>
    </div>
  );

  return (
    <section className="occ-card wd-out-card wd-net" aria-label="Net movement">
      <header className="wd-out__head">
        <span className="wd-out__icon" aria-hidden="true"><ArrowLeftRight size={17} /></span>
        <div>
          <h2>Net movement</h2>
          <p>{periodText} · new wounds minus closed wounds, week by week</p>
        </div>
        <div className="wd-net__legend" aria-hidden="true">
          <span><i className="wd-net__bar--new" />New</span>
          <span><i className="wd-net__bar--closed" />Closed</span>
        </div>
      </header>

      <dl className="wd-out__stats">
        <div><dt>New wounds</dt><dd>{niceNumber(newTotal)}</dd></div>
        <div><dt>Closed wounds</dt><dd>{niceNumber(closedTotal)}</dd></div>
        <div><dt>Net change</dt><dd className={`wd-net--${toneOf(net)}`}>{signed(net)}</dd></div>
      </dl>

      {content}
    </section>
  );
}
