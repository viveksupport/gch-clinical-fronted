// WoundProgressionChart.jsx
// "Wound progression": every wound in the period by its latest progression.
//
// Progression is a good / neutral / bad scale, so it is coloured as one (diverging): green Improved, grey Neutral,
// red Deteriorated (checked with the dataviz validator: colour-blind ΔE 16.3, normal vision ΔE 21.6).
// "Not recorded" is most wounds, so it is kept OUT of the split bar and the rows (it would drown the real results):
// those are "of the wounds with a progression". It gets its own data-quality note at the bottom of the card.
// Every value is written out (count and share), so nothing depends on colour alone.
//
// Class names are wd-pg-* (the wound list already uses .wd-prog for its progression badges).
//
// Props:
//   rows       = useWoundOutcome().progression: [{ progression, count }]
//   periodText = "1 Jun 2026 – 5 Dec 2026"
//   loading, error

import { Info, TrendingUp } from "lucide-react";

const NOT_RECORDED = "Not recorded";
const LABEL_FROM = 0.08;   // a part of the split bar shows its % inside only when it is at least 8% wide

// Each value's colour class (Wounds.css .wd-pg--*)
const TONES = { Improved: "improved", Neutral: "neutral", Deteriorated: "worse" };

// 1234 → "1,234"
function niceNumber(value) {
  return (value ?? 0).toLocaleString();
}

// part of whole as "12.3%" ("0%" when the whole is 0)
function percent(part, whole) {
  return whole ? `${((part / whole) * 100).toFixed(1)}%` : "0%";
}

export default function WoundProgressionChart({ rows, periodText, loading, error }) {
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  const results = rows.filter((row) => row.progression !== NOT_RECORDED);
  const recorded = results.reduce((sum, row) => sum + row.count, 0);
  const notRecorded = total - recorded;
  const countOf = (name) => rows.find((row) => row.progression === name)?.count ?? 0;

  let content;
  if (loading) content = <p className="occ-none">Loading progression…</p>;
  else if (error) content = <p className="occ-none">Could not load progression ({error}).</p>;
  else if (total === 0) content = <p className="occ-none">No wounds in this period.</p>;
  else content = (
    <div className="wd-pg-body">
      {/* the split bar: the wounds with a progression, 2px gaps between the parts, % inside the wide ones */}
      <div className="wd-pg-split">
        <div className="wd-pg-split__head">
          <span>Outcome of reviewed wounds</span>
          <span>n = {niceNumber(recorded)}</span>
        </div>
        <div className="wd-pg-split__bar" role="img"
          aria-label={results.map((row) => `${row.progression} ${percent(row.count, recorded)}`).join(", ")}>
          {recorded === 0
            ? <span className="wd-pg-split__seg wd-pg--empty" style={{ flexGrow: 1 }} />
            : results.filter((row) => row.count > 0).map((row, index) => (
              <span key={row.progression} className={`wd-pg-split__seg wd-pg--${TONES[row.progression]}`}
                style={{ flexGrow: row.count, "--row-delay": `${index * 80}ms` }}
                title={`${row.progression}: ${niceNumber(row.count)} (${percent(row.count, recorded)})`}>
                {row.count / recorded >= LABEL_FROM && percent(row.count, recorded)}
              </span>
            ))}
        </div>
      </div>

      {/* one row per result: swatch and name, a bar for its share, the count and the % */}
      <ul className="wd-pg-rows">
        {results.map((row, index) => (
          <li key={row.progression} className={`wd-pg--${TONES[row.progression]}`}>
            <span className="wd-pg-rows__name"><i aria-hidden="true" />{row.progression}</span>
            <span className="wd-pg-rows__track" aria-hidden="true">
              <span style={{ width: recorded ? `${(row.count / recorded) * 100}%` : 0, "--row-delay": `${index * 80}ms` }} />
            </span>
            <span className="wd-pg-rows__count">{niceNumber(row.count)}</span>
            <span className="wd-pg-rows__share">{percent(row.count, recorded)}</span>
          </li>
        ))}
      </ul>

      {/* data quality: how many wounds have no progression at all */}
      <div className="wd-pg-note">
        <Info size={16} aria-hidden="true" />
        <div className="wd-pg-note__text">
          <strong>{niceNumber(notRecorded)} wounds ({percent(notRecorded, total)})</strong> have no progression recorded
          <span className="wd-pg-note__meter" aria-hidden="true">
            <span style={{ width: total ? `${(recorded / total) * 100}%` : 0 }} />
          </span>
          <span className="wd-pg-note__legend">
            <span><i className="wd-pg-note__dot" /> Recorded {percent(recorded, total)}</span>
            <span><i className="wd-pg-note__dot wd-pg-note__dot--missing" /> Not recorded</span>
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <section className="occ-card wd-out-card wd-pg" aria-label="Wound progression">
      <header className="wd-out__head">
        <span className="wd-out__icon" aria-hidden="true"><TrendingUp size={17} /></span>
        <div>
          <h2>Wound progression</h2>
          <p>{periodText} · latest review of every wound in the period</p>
        </div>
      </header>

      <dl className="wd-out__stats">
        <div className="wd-pg--improved"><dt><i aria-hidden="true" />Improved</dt><dd>{percent(countOf("Improved"), recorded)}</dd></div>
        <div className="wd-pg--worse"><dt><i aria-hidden="true" />Deteriorated</dt><dd>{percent(countOf("Deteriorated"), recorded)}</dd></div>
        <div><dt>Recorded</dt><dd>{percent(recorded, total)}</dd></div>
      </dl>

      {content}
    </section>
  );
}
