// MovementChart.jsx
// Resident movement over the filter bar's date range, split into months, for all the selected homes together:
//   1. Admissions and discharges: two bars per month, side by side.
//   2. Net movement (admissions − discharges): one bar per month, up for a gain, down for a loss.
// Discharges = files closed in the month for any reason, deaths included (recent_discharge from the API).
// The header adds the range's totals (admissions, discharges, net). Bars grow in when the chart first appears;
// hovering a month brings it forward in both charts (the others fade back) and shows its numbers beside it.
// The first and last months can be part-months; the hover box shows their dates. Drawn as plain SVG (no chart
// library), sized to the card's width. The chart drawing is shared: charts/MonthBarChart.jsx and charts/monthBars.js.
//
// Props:
//   result = useMovement(): { data: the API reply or null, loading, error }

import { useId, useState } from "react";
import { TrendingUp } from "lucide-react";
import Chart from "../charts/MonthBarChart";
import { PAD, barPath, niceScale, useWidth } from "../charts/monthBars";

const TIP_WIDTH = 180;                                        // the hover box's width (it sits beside the month)

// "2026-11-27" → "27 Nov"
const shortDate = (text) => new Date(`${text}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
// "2026-11-27" → "27 Nov 2026"
const longDate = (text) => new Date(`${text}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const signed = (value) => (value > 0 ? `+${value.toLocaleString()}` : value < 0 ? `−${Math.abs(value).toLocaleString()}` : "0");
const netClass = (value) => (value > 0 ? "occ-net--good" : value < 0 ? "occ-net--bad" : "occ-net--zero");

export default function MovementChart({ result }) {
  const id = useId().replace(/:/g, "");           // unique gradient ids for this chart
  const [plotRef, width] = useWidth();
  const [hovered, setHovered] = useState(null);   // the month index under the mouse, in either chart
  const reply = result.data;

  // The range's months; when the range crosses a year, each January (and the first month) shows its year: "Jan 27"
  const crossesYear = new Set((reply?.months ?? []).map((month) => month.year)).size > 1;
  const months = (reply?.months ?? []).map((month, index) => ({
    ...month,
    label: crossesYear && (index === 0 || month.month_name === "Jan") ? `${month.month_name} ${String(month.year).slice(2)}` : month.month_name,
  }));

  // The whole range, for the header
  const admissions = reply?.total.new_admission ?? 0;
  const discharges = reply?.total.recent_discharge ?? 0;
  const net = reply?.total.net_movement ?? 0;

  // "Sep 2026 – Dec 2026", or one month: "Dec 2026"
  const first = months[0];
  const last = months[months.length - 1];
  const rangeName = !first ? "" : first === last ? `${first.month_name} ${first.year}`
    : `${first.month_name} ${first.year} – ${last.month_name} ${last.year}`;

  const largest = Math.max(0, ...months.flatMap((m) => [m.new_admission, m.recent_discharge]));
  const movementScale = { min: 0, ...niceScale(largest) };
  // room above the tallest bar for its value label
  if (largest > movementScale.max - movementScale.step * 0.4) movementScale.max += movementScale.step;
  // Net movement: the step comes from the whole range (gains + losses), so there are about 5 gridlines in all,
  // not a line for every unit; then each side is only as deep as its own biggest value
  // (+3 and −4 give +4 .. −6 in steps of 2, not +3 .. −5 in steps of 1)
  const nets = months.map((m) => m.net_movement);
  const biggestGain = Math.max(0, ...nets);
  const biggestLoss = Math.max(0, ...nets.map((value) => -value));
  const { step: netStep } = niceScale(biggestGain + biggestLoss);
  const netScale = {
    // a loss's label sits under its bar: when the biggest loss nearly reaches the bottom line, go one step deeper,
    // so the label never runs into the month names
    min: biggestLoss ? -Math.ceil(biggestLoss / netStep + 0.4) * netStep : 0,
    max: Math.max(Math.ceil(biggestGain / netStep), biggestLoss ? 0 : 1) * netStep,   // all zero: still one step up
    step: netStep,
  };

  const band = (Math.max(width - PAD.left - PAD.right, 0)) / Math.max(months.length, 1);
  const barW = Math.min(26, (band - 16) / 2);          // two bars per month, 2px apart; wider on a wide card
  const showBarValues = barW >= 16;                    // a value over each bar only when the bars are wide enough for it

  const movementBars = (figures, x, slot, y, fill) => {
    const left = x + slot / 2 - barW - 1;
    return [["new_admission", "in", left], ["recent_discharge", "out", left + barW + 2]]
      .map(([field, colour, barX]) => figures[field] > 0 && (
        <g key={field}>
          <path className="occ-chart__bar" fill={fill(colour)} d={barPath(barX, y(figures[field]), barW, y(0) - y(figures[field]), true)} />
          {showBarValues && <text x={barX + barW / 2} y={y(figures[field]) - 5} className="occ-chart__barvalue">{figures[field]}</text>}
        </g>
      ));
  };

  const netW = Math.min(40, band - 16);
  const netBars = (figures, x, slot, y, fill) => {
    const value = figures.net_movement;
    const barX = x + slot / 2 - netW / 2;
    const top = y(Math.max(value, 0));
    const height = Math.abs(y(value) - y(0));
    return (
      <>
        {value !== 0 && (
          <path className={`occ-chart__bar${value < 0 ? " occ-chart__bar--down" : ""}`} fill={fill(value > 0 ? "gain" : "loss")}
            d={barPath(barX, top, netW, height, value > 0)} />
        )}
        <text x={x + slot / 2} y={value >= 0 ? y(value) - 6 : y(value) + 14} className="occ-chart__value">{signed(value)}</text>
      </>
    );
  };

  // The hover box sits beside the month (right of it, or left near the card's right edge), so it never covers its bars
  const tip = hovered != null ? months[hovered] : null;
  const slotRight = PAD.left + (hovered + 1) * band;
  const tipX = slotRight + 8 + TIP_WIDTH <= width ? slotRight + 8 : PAD.left + hovered * band - 8 - TIP_WIDTH;

  let content;
  if (result.loading) content = <p className="occ-none">Loading resident movement…</p>;
  else if (result.error) content = <p className="occ-none">Could not load resident movement ({result.error}).</p>;
  else if (!reply || months.length === 0) content = <p className="occ-none">No movement to show.</p>;
  else content = width > 0 && (
    <>
      <div className="occ-chart__legend" aria-hidden="true">
        <span><i className="occ-chart__key--in" /> Admissions</span>
        <span><i className="occ-chart__key--out" /> Discharges</span>
      </div>
      <div className="occ-chart__plots">
        <Chart id={`${id}a`} width={width} height={230} months={months} scale={movementScale} hovered={hovered} onHover={setHovered}
          bars={movementBars} label="Admissions and discharges per month, for the selected period" />

        <h3 className="occ-chart__title">Net movement <span>admissions − discharges · up = gain, down = loss</span></h3>
        <Chart id={`${id}b`} width={width} height={170} months={months} scale={netScale} hovered={hovered} onHover={setHovered}
          bars={netBars} label="Net movement per month, for the selected period" />

        {tip && (
          <div className="occ-chart__tip" style={{ left: tipX, width: TIP_WIDTH }} role="status">
            <strong>{tip.month_name} {tip.year}{tip.is_partial ? ` (${shortDate(tip.start_date)} – ${shortDate(tip.end_date)})` : ""}</strong>
            <span><i className="occ-chart__key--in" /> Admissions <b>{tip.new_admission}</b></span>
            <span><i className="occ-chart__key--out" /> Discharges <b>{tip.recent_discharge}</b></span>
            <span className="occ-chart__tip-net">Net movement <b className={netClass(tip.net_movement)}>{signed(tip.net_movement)}</b></span>
          </div>
        )}
      </div>
    </>
  );

  return (
    <section className="occ-card occ-list occ-summary occ-movement" aria-label="Resident movement for the selected period">
      <div className="occ-list__head">
        <div>
          <h2 className="occ-title"><TrendingUp size={16} aria-hidden="true" /> Resident movement{rangeName && ` (${rangeName})`}</h2>
          <p>Admissions and discharges each month, and the net change, for the selected homes and period</p>
        </div>
        {months.length > 0 && (
          <dl className="occ-stats" aria-label="The selected period">
            <div className="occ-stat">
              <dt><i className="occ-chart__key--in" /> Admissions</dt>
              <dd>{admissions.toLocaleString()}</dd>
            </div>
            <div className="occ-stat">
              <dt><i className="occ-chart__key--out" /> Discharges</dt>
              <dd>{discharges.toLocaleString()}</dd>
            </div>
            <div className="occ-stat">
              <dt>Net movement</dt>
              <dd className={netClass(net)}>{signed(net)}</dd>
            </div>
          </dl>
        )}
      </div>
      <div className="occ-chart" ref={plotRef}>{content}</div>
      {reply && (
        <div className="occ-card-foot">
          <span>Totals above are for the selected period (up to today). Discharges include every reason a file closed, deaths included. Hover a month for its numbers.</span>
          <strong>{longDate(reply.start_date)} – {longDate(reply.end_date)}</strong>
        </div>
      )}
    </section>
  );
}
