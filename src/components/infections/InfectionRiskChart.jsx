// InfectionRiskChart.jsx
// "Infection risk score": the open infections grouped by their weighted risk score (0 - 100), top to bottom:
//   1. three headline figures: open infections scored, priority (Critical + High) and the priority share
//   2. one stacked bar: the four bands side by side, in proportion
//   3. one row per band: colour, name, score range, what it means, count and share
// Sits between the Infection movement chart and Reviews on the Clinical overview tab. Same layout and classes as
// the Wound risk score card (WoundRiskChart.jsx, the .wd-rsc classes in Wounds.css) with the infection card's head.
// The numbers come from POST /clinical/infection_risk (useInfectionRisk):
//   bands = [{ band, min_score, max_score, count, percentage, infections: [...] }], Critical first
//
// Props:
//   bands = useInfectionRisk().bands, total = useInfectionRisk().total
//   loading, error = from useInfectionRisk

import { ShieldAlert } from "lucide-react";

// What each band means, shown under its name
const BAND_NOTES = {
  Critical: "Act now",
  High: "Review within days",
  Medium: "Monitor closely",
  Routine: "Normal care",
};

// "Critical" → "critical" (the CSS tone class)
function toneOf(band) {
  return band.toLowerCase();
}

// 75 / 100 → "75–100", 50 / 74.99 → "50–74.99"
function rangeText(row) {
  return `${Number(row.min_score)}–${Number(row.max_score)}`;
}

export default function InfectionRiskChart({ bands, total, loading, error }) {
  const priority = bands.filter((row) => row.band === "Critical" || row.band === "High")
    .reduce((sum, row) => sum + row.count, 0);
  const priorityShare = total ? Math.round((priority / total) * 100) : 0;

  let content;
  if (loading) content = <p className="occ-none">Loading infection risk scores…</p>;
  else if (error) content = <p className="occ-none">Could not load infection risk scores ({error}).</p>;
  else if (total === 0) content = <p className="occ-none">No open infections to score.</p>;
  else content = (
    <div className="wd-rsc__body">
      {/* 1. The headline figures */}
      <dl className="wd-rsc__kpis">
        <div>
          <dt>Open</dt>
          <dd>{total.toLocaleString()}</dd>
          <small>All bands</small>
        </div>
        <div>
          <dt>Priority</dt>
          <dd className="wd-rsc__kpi--alert">{priority.toLocaleString()}</dd>
          <small>Critical + High</small>
        </div>
        <div>
          <dt>Share</dt>
          <dd className="wd-rsc__kpi--alert">{priorityShare}%</dd>
          <small>of open</small>
        </div>
      </dl>

      {/* 2. The stacked bar */}
      <div className="wd-rsc__stack" role="img"
        aria-label={bands.map((row) => `${row.band} ${row.count}`).join(", ")}>
        {bands.filter((row) => row.count > 0).map((row) => (
          <span key={row.band} className={`wd-rsc__seg wd-rsc--${toneOf(row.band)}`} style={{ flexGrow: row.count }}
            title={`${row.band}: ${row.count.toLocaleString()} (${row.percentage}%)`} />
        ))}
      </div>

      {/* 3. One row per band */}
      <ul className="wd-rsc__bands">
        {bands.map((row) => (
          <li key={row.band} className={`wd-rsc__band wd-rsc--${toneOf(row.band)}`}>
            <i className="wd-rsc__dot" aria-hidden="true" />
            <span className="wd-rsc__name">
              <strong>{row.band}</strong>
              <small>Score {rangeText(row)} · {BAND_NOTES[row.band]}</small>
            </span>
            <b className="wd-rsc__count">{row.count.toLocaleString()}</b>
            <span className="wd-rsc__share">{row.percentage}%</span>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <section className="occ-card occ-list in-panel wd-rsc in-risk" aria-label="Infection risk score">
      <div className="in-panel__head">
        <div>
          <h2 className="occ-title"><ShieldAlert size={16} aria-hidden="true" /> Infection risk score</h2>
          <p>Open infections by weighted risk score (0–100)</p>
        </div>
      </div>
      {content}
      <div className="occ-card-foot">
        <span>Score 0–100: barrier nursing (60), overdue review (20) and infection age (20).</span>
      </div>
    </section>
  );
}
