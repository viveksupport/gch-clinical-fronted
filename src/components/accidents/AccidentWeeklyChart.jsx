// AccidentWeeklyChart.jsx
// "Weekly accident trend": one column per week (Monday to Sunday) of the period, all selected homes together.
//   bar height   = accidents logged that week, on a scale with light gridlines
//   dashed line  = the weekly average over the full weeks (partial weeks would pull it down)
//   lighter bar  = a partial week (the first / last week, cut to the period)
// Hovering a week highlights it and shows its dates and count beside it.
// The numbers come from POST /clinical/accident_weekly → weekly_trend.
//
// Props:
//   weeks      = [{ week_start, week_end, week_label, is_partial, accidents }], oldest first
//   periodText = "01 Jun 2026 – 07 Dec 2026", shown under the title
//   loading, error = from useAccidentWeekly
// Export saves every week (start, end, part week, accidents, vs average) as a .csv file.

import { useState } from "react";
import { TrendingUp } from "lucide-react";
import AccidentExportButton from "./AccidentExportButton";
import { downloadCsv, todayText } from "./accidentFields";

// A round top for the scale: 7 → 10, 23 → 25, 91 → 100, 255 → 400
function niceMax(value) {
  if (value <= 5) return 5;
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 4, 5, 10].find((s) => s * power >= value);
  return step * power;
}

// "2026-12-08" → "08 Dec"
function shortDate(text) {
  return new Date(`${text}T00:00:00`).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

export default function AccidentWeeklyChart({ weeks, periodText, loading, error }) {
  const [hovered, setHovered] = useState(null);   // the week_start under the pointer

  const total = weeks.reduce((sum, w) => sum + w.accidents, 0);
  const full = weeks.filter((w) => !w.is_partial);
  const average = full.length ? full.reduce((sum, w) => sum + w.accidents, 0) / full.length : 0;
  const peak = weeks.reduce((best, w) => (!best || w.accidents > best.accidents ? w : best), null);

  const top = niceMax(Math.max(1, ...weeks.map((w) => w.accidents)));
  const ticks = [top, (top * 3) / 4, top / 2, top / 4, 0];
  const percent = (value) => `${(value / top) * 100}%`;
  const showEvery = weeks.length > 18 ? 2 : 1;      // long periods: label every other week so labels never collide

  // Saves the weeks as weekly-accidents-YYYY-MM-DD.csv; "vs average" is blank for part weeks (the average leaves them out)
  const canExport = !loading && !error && weeks.length > 0;
  const onExport = () => downloadCsv(`weekly-accidents-${todayText()}.csv`, [
    ["Week starting", (w) => w.week_start],
    ["Week ending", (w) => w.week_end],
    ["Week", (w) => w.week_label],
    ["Part week", (w) => w.is_partial],
    ["Accidents", (w) => w.accidents],
    ["vs weekly average", (w) => (w.is_partial || !average ? "" : (w.accidents - average).toFixed(1))],
  ], weeks);

  let content;
  if (loading) content = <p className="occ-none">Loading weekly trend…</p>;
  else if (error) content = <p className="occ-none">Could not load the weekly trend ({error}).</p>;
  else if (weeks.length === 0) content = <p className="occ-none">No weeks in this period.</p>;
  else content = (
    <div className="ac-wk__chart">
      <div className="ac-wk__axis" aria-hidden="true">
        {ticks.map((tick) => <span key={tick} style={{ bottom: percent(tick) }}>{Math.round(tick).toLocaleString()}</span>)}
      </div>

      <div className="ac-wk__plot" role="img"
        aria-label={`Accidents per week: ${weeks.map((w) => `week of ${w.week_label} ${w.accidents}`).join("; ")}`}>
        {ticks.map((tick) => <span key={tick} className="ac-wk__grid" style={{ bottom: percent(tick) }} aria-hidden="true" />)}
        {average > 0 && (
          <span className="ac-wk__avg" style={{ bottom: percent(average) }} aria-hidden="true">
            <em>Avg {average.toFixed(1)}</em>
          </span>
        )}

        {weeks.map((w, index) => (
          <div key={w.week_start} className={`ac-wk__col${hovered === w.week_start ? " is-hover" : ""}`}
            onMouseEnter={() => setHovered(w.week_start)} onMouseLeave={() => setHovered(null)}>
            <span className={`ac-wk__bar${w.is_partial ? " ac-wk__bar--partial" : ""}${w === peak ? " ac-wk__bar--peak" : ""}`}
              style={{ height: percent(w.accidents) }}>
              {w.accidents > 0 && <em>{w.accidents.toLocaleString()}</em>}
            </span>

            {hovered === w.week_start && (
              <div className={`ac-wk__tip${index >= weeks.length / 2 ? " ac-wk__tip--left" : ""}`} role="tooltip">
                <b>{shortDate(w.week_start)} – {shortDate(w.week_end)}</b>
                <span>Accidents <em>{w.accidents.toLocaleString()}</em></span>
                {average > 0 && <span>vs average <em>{w.accidents >= average ? "+" : "−"}{Math.abs(w.accidents - average).toFixed(1)}</em></span>}
                {w.is_partial && <small>Part week (cut to the period)</small>}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="ac-wk__labels" aria-hidden="true">
        {weeks.map((w, index) => (
          <span key={w.week_start} className={hovered === w.week_start ? "is-hover" : undefined}>
            {index % showEvery === 0 ? w.week_label : ""}
          </span>
        ))}
      </div>
    </div>
  );

  return (
    <section className="occ-card occ-list ac-wk" aria-label="Weekly accident trend">
      <div className="occ-list__head ac-panel__head">
        <div>
          <h2 className="occ-title"><TrendingUp size={16} aria-hidden="true" /> Weekly accident trend</h2>
          <p>Accidents each week (Monday – Sunday), all selected homes · {periodText}</p>
        </div>
        <div className="ac-panel__side">
          {canExport && (
            <div className="ac-panel__stats">
              <span>Total <b>{total.toLocaleString()}</b></span>
              <span>Weekly avg <b>{average.toFixed(1)}</b></span>
              {peak && <span>Peak <b>{peak.accidents.toLocaleString()}</b> <small>w/c {peak.week_label}</small></span>}
            </div>
          )}
          <AccidentExportButton name="weekly_trend" onExport={onExport} disabled={!canExport}
            title="Download the weekly trend as a CSV file (opens in Excel)" />
        </div>
      </div>
      {content}
      <div className="occ-card-foot">
        <span>Weeks start on Monday. Lighter bars are part weeks at the start or end of the period; the average leaves them out.</span>
      </div>
    </section>
  );
}
