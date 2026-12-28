// IncidentShiftHeatmap.jsx
// The same heat map as AccidentShiftHeatmap, for incidents (the .ac-heat classes in Accidents.css).
// "Shift risk heat map": one row per day of the week (Monday first), one column per shift, all selected homes
// and every week of the period together. Each cell is shaded from light to dark (amber to red) against the
// busiest cell, so the riskiest day-and-shift slots stand out. A Total row sums each shift.
// The busiest slot is named in the card's head.
// The numbers come from POST /clinical/incident_weekly → shift_heatmap.
//
// Props:
//   heatmap    = { shifts: ["morning", ...], days: [{ day, day_label, morning, afternoon, evening, night, total }],
//                  max_count, unknown_shift }, or null while loading
//   periodText = "01 Jun 2026 – 07 Dec 2026", shown under the title
//   loading, error = from useIncidentWeekly
// Export saves the grid (one row per day, one column per shift, plus totals) as a .csv file.

import { Flame } from "lucide-react";
import AccidentExportButton from "../accidents/AccidentExportButton";
import { downloadCsv, todayText } from "./incidentFields";

const STEPS = 5;   // the shading steps (Accidents.css .ac-heat__cell--1 … --5)

// Each shift's heading and hours (UK time, the same as the ETL's shift_type)
const SHIFT_INFO = {
  morning: { name: "Morning", hours: "06:00 – 12:00" },
  afternoon: { name: "Afternoon", hours: "12:00 – 17:00" },
  evening: { name: "Evening", hours: "17:00 – 22:00" },
  night: { name: "Night", hours: "22:00 – 06:00" },
};

// Which shading step a count falls in: 0 for none, then 1 (lightest) to STEPS (darkest) against the busiest
function step(value, max) {
  if (!value || !max) return 0;
  return Math.max(1, Math.ceil((value / max) * STEPS));
}

export default function IncidentShiftHeatmap({ heatmap, periodText, loading, error }) {
  const shifts = heatmap?.shifts ?? [];
  const days = heatmap?.days ?? [];
  const total = days.reduce((sum, d) => sum + d.total, 0);
  const shiftTotals = Object.fromEntries(shifts.map((s) => [s, days.reduce((sum, d) => sum + d[s], 0)]));

  // the busiest single slot (first one wins a tie)
  let peak = null;
  days.forEach((d) => shifts.forEach((s) => { if (!peak || d[s] > peak.count) peak = { day: d.day_label, shift: s, count: d[s] }; }));

  // Saves the grid as shift-heatmap-YYYY-MM-DD.csv: a row per day, a column per shift, then a Total row
  const canExport = !loading && !error && total > 0;
  const onExport = () => downloadCsv(`incident-shift-heatmap-${todayText()}.csv`, [
    ["Day", (d) => d.day_label],
    ...shifts.map((s) => [`${SHIFT_INFO[s]?.name ?? s} (${SHIFT_INFO[s]?.hours ?? ""})`, (d) => d[s]]),
    ["Total", (d) => d.total],
  ], [...days, { day_label: "Total", ...shiftTotals, total }]);

  let content;
  if (loading) content = <p className="occ-none">Loading shift heat map…</p>;
  else if (error) content = <p className="occ-none">Could not load the shift heat map ({error}).</p>;
  else if (total === 0) content = <p className="occ-none">No incidents in this period.</p>;
  else content = (
    <div className="ac-heat__wrap">
      <table className="ac-heat__table">
        <thead>
          <tr>
            <th className="ac-heat__day">Day</th>
            {shifts.map((s) => (
              <th key={s}>
                <span className="ac-heat__shift">{SHIFT_INFO[s]?.name ?? s}</span>
                <small>{SHIFT_INFO[s]?.hours}</small>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.day}>
              <th scope="row" className="ac-heat__day">{d.day_label}</th>
              {shifts.map((s) => (
                <td key={s}>
                  <span className={`ac-heat__cell ac-heat__cell--${step(d[s], heatmap.max_count)}`}
                    title={`${d.day_label} · ${SHIFT_INFO[s]?.name ?? s}: ${d[s]} incidents`}>
                    {d[s] || "·"}
                  </span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" className="ac-heat__day">Total</th>
            {shifts.map((s) => <td key={s}>{shiftTotals[s].toLocaleString()}</td>)}
          </tr>
        </tfoot>
      </table>
    </div>
  );

  return (
    <section className="occ-card occ-list ac-heat" aria-label="Shift risk heat map">
      <div className="occ-list__head ac-panel__head">
        <div>
          <h2 className="occ-title"><Flame size={16} aria-hidden="true" /> Shift risk heat map</h2>
          <p>Incidents by day of the week and shift, all selected homes · {periodText}</p>
        </div>
        <div className="ac-panel__side">
          {canExport && (
            <div className="ac-panel__stats">
              {peak && <span>Busiest <b>{peak.day} {SHIFT_INFO[peak.shift]?.name ?? peak.shift}</b> <small>{peak.count} incidents</small></span>}
              <span className="ac-heat__legend" aria-hidden="true">
                Fewer {Array.from({ length: STEPS }, (_, index) => <i key={index} className={`ac-heat__cell--${index + 1}`} />)} More
              </span>
            </div>
          )}
          <AccidentExportButton name="shift_heatmap" onExport={onExport} disabled={!canExport}
            title="Download the shift heat map as a CSV file (opens in Excel)" />
        </div>
      </div>
      {content}
      <div className="occ-card-foot">
        <span>
          Every week of the period added together. Shifts by the time the incident was logged (UK time).
          {heatmap?.unknown_shift > 0 && <> {heatmap.unknown_shift} with no time recorded are left out.</>}
        </span>
      </div>
    </section>
  );
}
