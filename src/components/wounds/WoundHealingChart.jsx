// WoundHealingChart.jsx
// "Healing time": the wounds closed in the period, by how many days they were open (0-7 ... more than 90 days).
// One series, so one colour (teal) and no legend; the title names it. Each column has its count on top and its
// share of the closed wounds under the range; hovering a column shows both in a tooltip.
// Above the chart: the closed total, the share healed within 30 days, and the range the middle wound falls in.
//
// Props:
//   rows       = useWoundOutcome().healing: [{ range, min_days, max_days, count }]
//   periodText = "1 Jun 2026 – 5 Dec 2026"
//   loading, error

import { Timer } from "lucide-react";

const QUICK_DAYS = 30;   // "healed within 30 days" = the ranges that end on or before day 30
const PLOT_HEIGHT = 220; // px from the baseline to the top gridline (the same as .wd-heal__grid in Wounds.css)

// 1234 → "1,234"
function niceNumber(value) {
  return (value ?? 0).toLocaleString();
}

// part of whole as "12.3%" ("0%" when the whole is 0)
function percent(part, whole) {
  return whole ? `${((part / whole) * 100).toFixed(1)}%` : "0%";
}

// A round top for the y axis: 1817 → 2000, 374 → 400, so the gridlines land on round numbers
function niceTop(value) {
  if (value <= 0) return 4;
  const step = 10 ** Math.floor(Math.log10(value));
  const top = Math.ceil(value / step) * step;
  return top % 4 === 0 ? top : Math.ceil(value / (step / 2)) * (step / 2);
}

// The range the middle closed wound falls in (half the wounds healed by the end of it)
function middleRange(rows, total) {
  let seen = 0;
  for (const row of rows) {
    seen += row.count;
    if (seen * 2 >= total) return row.range;
  }
  return "—";
}

export default function WoundHealingChart({ rows, periodText, loading, error }) {
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  const quick = rows.filter((row) => row.max_days != null && row.max_days <= QUICK_DAYS).reduce((sum, row) => sum + row.count, 0);
  const top = niceTop(Math.max(0, ...rows.map((row) => row.count)));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((share) => Math.round(top * share));

  let content;
  if (loading) content = <p className="occ-none">Loading healing time…</p>;
  else if (error) content = <p className="occ-none">Could not load healing time ({error}).</p>;
  else if (total === 0) content = <p className="occ-none">No wounds were closed in this period.</p>;
  else content = (
    <div className="wd-heal__plot">
      {/* the y axis: round numbers with faint gridlines behind the columns */}
      <div className="wd-heal__grid" aria-hidden="true">
        {ticks.slice().reverse().map((tick) => (
          <div key={tick} className="wd-heal__gridline"><span>{niceNumber(tick)}</span></div>
        ))}
      </div>
      <ol className="wd-heal__cols">
        {rows.map((row, index) => {
          const share = percent(row.count, total);
          return (
            <li key={row.range} className="wd-heal__col" style={{ "--row-delay": `${index * 60}ms` }}
              aria-label={`${row.range}: ${niceNumber(row.count)} wounds, ${share} of closed wounds`}>
              <div className="wd-heal__track">
                <span className="wd-heal__value">{niceNumber(row.count)}</span>
                <span className="wd-heal__bar" style={{ height: `${(row.count / top) * PLOT_HEIGHT}px` }} />
                {/* the hover box */}
                <span className="wd-heal__tip" role="tooltip">
                  <strong>{row.range}</strong>
                  <span>{niceNumber(row.count)} wounds · {share}</span>
                </span>
              </div>
              <span className="wd-heal__label">{row.range.replace(" days", "")}</span>
              <span className="wd-heal__share">{share}</span>
            </li>
          );
        })}
      </ol>
      <p className="wd-heal__axis">Days open, from recorded to closed</p>
    </div>
  );

  return (
    <section className="occ-card wd-out-card wd-heal" aria-label="Healing time">
      <header className="wd-out__head">
        <span className="wd-out__icon" aria-hidden="true"><Timer size={17} /></span>
        <div>
          <h2>Healing time</h2>
          <p>{periodText} · wounds closed in the period, by days open</p>
        </div>
      </header>

      {/* the three headline figures */}
      <dl className="wd-out__stats">
        <div><dt>Closed wounds</dt><dd>{niceNumber(total)}</dd></div>
        <div><dt>Healed within {QUICK_DAYS} days</dt><dd>{percent(quick, total)}</dd></div>
        <div><dt>Half healed within</dt><dd>{total ? middleRange(rows, total) : "—"}</dd></div>
      </dl>

      {content}
    </section>
  );
}
