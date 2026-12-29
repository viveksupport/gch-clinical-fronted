// WoundMovementChart.jsx
// New and closed wounds over the filter bar's date range, split into weeks (Monday to Sunday), for all the
// selected homes together: two bars per week, side by side.
//   new    = wounds recorded in the week
//   closed = wounds closed in the week
// The numbers come from POST /clinical/wound_breakdown → new_closed_wound_by_week; the first and last weeks only
// count the days inside the period, so their totals match the New wounds and Closed wounds cards.
// The header adds the range's totals. Hovering a week brings it forward (the others fade back) and shows its numbers
// beside it. Drawn as plain SVG (charts/MonthBarChart.jsx, which draws one slot per row: here a week).
//
// Props:
//   weeks     = the reply's new_closed_wound_by_week:
//               [{ week_start, week_end, week_label: "05 Oct", is_partial, new_wounds, closed_wounds }]
//   startDate = "2026-06-01", endDate = "2026-12-04": the filter bar's period
//   loading, error = from useWoundBreakdown

import { useId, useState } from "react";
import { Activity } from "lucide-react";
import MonthBarChart from "../charts/MonthBarChart";
import { PAD, barPath, niceScale, useWidth } from "../charts/monthBars";

const TIP_WIDTH = 190;   // the hover box's width (it sits beside the week)

// Date helpers. "2026-11-27" → a Date at local midnight
const toDate = (text) => new Date(`${text}T00:00:00`);
const shortDate = (date) => date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const longDate = (date) => date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default function WoundMovementChart({ weeks: rows, startDate, endDate, loading, error }) {
  const id = useId().replace(/:/g, "");           // unique gradient ids for this chart
  const [plotRef, width] = useWidth();
  const [hovered, setHovered] = useState(null);   // the week index under the mouse

  // The period as the API counts it: never after today
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const periodStart = toDate(startDate);
  const periodEnd = toDate(endDate) > today ? today : toDate(endDate);

  // Two bars per week, 2px apart. A long period has many weeks, so the bars get thinner and some labels are left out
  const band = Math.max(width - PAD.left - PAD.right, 0) / Math.max(rows.length, 1);
  const barW = Math.min(30, band * 0.38);
  const showBarValues = barW >= 20;                    // a value over each bar only when the bars are wide enough for it
  const labelEvery = Math.max(1, Math.ceil(46 / Math.max(band, 1)));   // 1 = every week, 2 = every other week ...

  // Each week as MonthBarChart needs it: month = its unique key, label = the text under the bars
  const weeks = rows.map((row, index) => ({
    ...row,
    month: row.week_start,
    label: index % labelEvery === 0 ? row.week_label : "",
  }));

  // The whole range, for the header
  const totalNew = weeks.reduce((sum, week) => sum + week.new_wounds, 0);
  const totalClosed = weeks.reduce((sum, week) => sum + week.closed_wounds, 0);

  // The y axis: a round top with room above the tallest bar for its value label
  const largest = Math.max(0, ...weeks.flatMap((week) => [week.new_wounds, week.closed_wounds]));
  const scale = { min: 0, ...niceScale(largest) };
  if (largest > scale.max - scale.step * 0.4) scale.max += scale.step;

  // new = the "in" colour, closed = the "out" colour (set for this chart in Wounds.css)
  const bars = (figures, x, slot, y, fill) => {
    const left = x + slot / 2 - barW - 1;
    return [["new_wounds", "in", left], ["closed_wounds", "out", left + barW + 2]]
      .map(([field, colour, barX]) => figures[field] > 0 && (
        <g key={field}>
          <path className="occ-chart__bar" fill={fill(colour)} d={barPath(barX, y(figures[field]), barW, y(0) - y(figures[field]), true)} />
          {showBarValues && <text x={barX + barW / 2} y={y(figures[field]) - 5} className="occ-chart__barvalue">{figures[field].toLocaleString()}</text>}
        </g>
      ));
  };

  // The hover box sits beside the week (right of it, or left near the card's right edge), so it never covers its bars
  const tip = hovered != null ? weeks[hovered] : null;
  const slotRight = PAD.left + (hovered + 1) * band;
  const tipX = slotRight + 8 + TIP_WIDTH <= width ? slotRight + 8 : PAD.left + hovered * band - 8 - TIP_WIDTH;

  let content;
  if (loading) content = <p className="occ-none">Loading wound movement…</p>;
  else if (error) content = <p className="occ-none">Could not load wound movement ({error}).</p>;
  else if (weeks.length === 0) content = <p className="occ-none">No wounds to show.</p>;
  else content = width > 0 && (
    <>
      <div className="occ-chart__legend" aria-hidden="true">
        <span><i className="occ-chart__key--in" /> New wounds</span>
        <span><i className="occ-chart__key--out" /> Closed wounds</span>
      </div>
      <div className="occ-chart__plots">
        <MonthBarChart id={id} width={width} height={250} months={weeks} scale={scale} hovered={hovered} onHover={setHovered}
          bars={bars} label="New and closed wounds per week, for the selected period" />

        {tip && (
          <div className="occ-chart__tip" style={{ left: tipX, width: TIP_WIDTH }} role="status">
            <strong>{shortDate(toDate(tip.week_start))} – {shortDate(toDate(tip.week_end))}{tip.is_partial ? " (part week)" : ""}</strong>
            <span><i className="occ-chart__key--in" /> New wounds <b>{tip.new_wounds.toLocaleString()}</b></span>
            <span><i className="occ-chart__key--out" /> Closed wounds <b>{tip.closed_wounds.toLocaleString()}</b></span>
          </div>
        )}
      </div>
    </>
  );

  return (
    <section className="occ-card occ-list occ-summary occ-movement wd-movement" aria-label="New and closed wounds for the selected period">
      <div className="occ-list__head">
        <div>
          <h2 className="occ-title"><Activity size={16} aria-hidden="true" /> Wound movement by week</h2>
          <p>New and closed wounds each week (Monday – Sunday), for the selected homes and period</p>
        </div>
        {weeks.length > 0 && !loading && !error && (
          <dl className="occ-stats" aria-label="The selected period">
            <div className="occ-stat">
              <dt><i className="occ-chart__key--in" /> New wounds</dt>
              <dd>{totalNew.toLocaleString()}</dd>
            </div>
            <div className="occ-stat">
              <dt><i className="occ-chart__key--out" /> Closed wounds</dt>
              <dd>{totalClosed.toLocaleString()}</dd>
            </div>
          </dl>
        )}
      </div>
      <div className="occ-chart" ref={plotRef}>{content}</div>
      {weeks.length > 0 && !loading && !error && (
        <div className="occ-card-foot">
          <span>Totals above are for the selected period (up to today). New = recorded in the week, closed = closed in the week. Hover a week for its numbers.</span>
          <strong>{longDate(periodStart)} – {longDate(periodEnd)}</strong>
        </div>
      )}
    </section>
  );
}
