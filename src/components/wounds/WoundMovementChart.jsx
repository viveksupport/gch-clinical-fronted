// WoundMovementChart.jsx
// New and closed wounds over the filter bar's date range, split into months, for all the selected homes together:
// two bars per month, side by side (the same look as the Occupancy page's resident movement chart, without net movement).
//   new    = wounds recorded in the month
//   closed = wounds closed in the month
// The numbers come from POST /clinical/wound_breakdown → new_closed_wound_by_month; the first and last months only
// count the days inside the period, so their totals match the New wounds and Closed wounds cards.
// The header adds the range's totals. Bars grow in when the chart first appears; hovering a month brings it forward
// (the others fade back) and shows its numbers beside it. Drawn as plain SVG (charts/MonthBarChart.jsx).
//
// Props:
//   months    = the reply's new_closed_wound_by_month: [{ month: "2026-10", month_label, new_wounds, closed_wounds }]
//   startDate = "2026-06-01", endDate = "2026-12-04": the filter bar's period (to mark part-months)
//   loading, error = from useWoundBreakdown

import { useId, useState } from "react";
import { Activity } from "lucide-react";
import MonthBarChart from "../charts/MonthBarChart";
import { PAD, barPath, niceScale, useWidth } from "../charts/monthBars";

const TIP_WIDTH = 190;   // the hover box's width (it sits beside the month)

// Date helpers. "2026-11-27" → a Date at local midnight
const toDate = (text) => new Date(`${text}T00:00:00`);
const shortDate = (date) => date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const longDate = (date) => date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default function WoundMovementChart({ months: rows, startDate, endDate, loading, error }) {
  const id = useId().replace(/:/g, "");           // unique gradient ids for this chart
  const [plotRef, width] = useWidth();
  const [hovered, setHovered] = useState(null);   // the month index under the mouse

  // The period as the API counts it: never after today
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const periodStart = toDate(startDate);
  const periodEnd = toDate(endDate) > today ? today : toDate(endDate);

  // Each month with its name, year and the part of it inside the period
  const crossesYear = new Set(rows.map((row) => row.month.slice(0, 4))).size > 1;
  const months = rows.map((row, index) => {
    const [year, monthNumber] = row.month.split("-").map(Number);
    const first = new Date(year, monthNumber - 1, 1);
    const last = new Date(year, monthNumber, 0);
    const from = periodStart > first ? periodStart : first;
    const to = periodEnd < last ? periodEnd : last;
    const monthName = first.toLocaleDateString("en-GB", { month: "short" });
    return {
      ...row,
      year,
      month_name: monthName,
      // when the range crosses a year, each January (and the first month) shows its year: "Jan 27"
      label: crossesYear && (index === 0 || monthNumber === 1) ? `${monthName} ${String(year).slice(2)}` : monthName,
      is_partial: from > first || to < last,
      from,
      to,
    };
  });

  // The whole range, for the header
  const totalNew = months.reduce((sum, month) => sum + month.new_wounds, 0);
  const totalClosed = months.reduce((sum, month) => sum + month.closed_wounds, 0);
  const firstMonth = months[0];
  const lastMonth = months[months.length - 1];
  const rangeName = !firstMonth ? "" : firstMonth === lastMonth ? firstMonth.month_label
    : `${firstMonth.month_label} – ${lastMonth.month_label}`;

  // The y axis: a round top with room above the tallest bar for its value label
  const largest = Math.max(0, ...months.flatMap((month) => [month.new_wounds, month.closed_wounds]));
  const scale = { min: 0, ...niceScale(largest) };
  if (largest > scale.max - scale.step * 0.4) scale.max += scale.step;

  const band = Math.max(width - PAD.left - PAD.right, 0) / Math.max(months.length, 1);
  const barW = Math.min(30, (band - 16) / 2);          // two bars per month, 2px apart; wider on a wide card
  const showBarValues = barW >= 16;                    // a value over each bar only when the bars are wide enough for it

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

  // The hover box sits beside the month (right of it, or left near the card's right edge), so it never covers its bars
  const tip = hovered != null ? months[hovered] : null;
  const slotRight = PAD.left + (hovered + 1) * band;
  const tipX = slotRight + 8 + TIP_WIDTH <= width ? slotRight + 8 : PAD.left + hovered * band - 8 - TIP_WIDTH;

  let content;
  if (loading) content = <p className="occ-none">Loading wound movement…</p>;
  else if (error) content = <p className="occ-none">Could not load wound movement ({error}).</p>;
  else if (months.length === 0) content = <p className="occ-none">No wounds to show.</p>;
  else content = width > 0 && (
    <>
      <div className="occ-chart__legend" aria-hidden="true">
        <span><i className="occ-chart__key--in" /> New wounds</span>
        <span><i className="occ-chart__key--out" /> Closed wounds</span>
      </div>
      <div className="occ-chart__plots">
        <MonthBarChart id={id} width={width} height={250} months={months} scale={scale} hovered={hovered} onHover={setHovered}
          bars={bars} label="New and closed wounds per month, for the selected period" />

        {tip && (
          <div className="occ-chart__tip" style={{ left: tipX, width: TIP_WIDTH }} role="status">
            <strong>{tip.month_label}{tip.is_partial ? ` (${shortDate(tip.from)} – ${shortDate(tip.to)})` : ""}</strong>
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
          <h2 className="occ-title"><Activity size={16} aria-hidden="true" /> Wound movement{rangeName && ` (${rangeName})`}</h2>
          <p>New and closed wounds each month, for the selected homes and period</p>
        </div>
        {months.length > 0 && !loading && !error && (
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
      {months.length > 0 && !loading && !error && (
        <div className="occ-card-foot">
          <span>Totals above are for the selected period (up to today). New = recorded in the month, closed = closed in the month. Hover a month for its numbers.</span>
          <strong>{longDate(periodStart)} – {longDate(periodEnd)}</strong>
        </div>
      )}
    </section>
  );
}
