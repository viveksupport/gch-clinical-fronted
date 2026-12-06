// WoundCategoryChart.jsx
// "Pressure injuries by category": one horizontal bar per category (Category I → IV, Unstageable, Suspected DTI),
// coloured by severity (amber for Category I, deepening to dark red for Category IV; Unstageable and Suspected
// DTI in purple tones).
// Above the bars: the pressure injuries in the period, how many are reportable, and their share.
//
// Props:
//   rows       = useWoundCategory().categories: [{ key, category, count }]
//   total      = useWoundCategory().total (every category added up)
//   periodText = "1 Jun 2026 – 5 Dec 2026"
//   loading, error

import { Layers } from "lucide-react";

// Category III, IV and Unstageable must be reported (the same list as the backend's REPORTABLE_CATEGORIES)
const REPORTABLE = new Set(["category_iii", "category_iv", "unstageable"]);

// 1234 → "1,234"
function niceNumber(value) {
  return (value ?? 0).toLocaleString();
}

// part of whole as "12.3%" ("0%" when the whole is 0)
function percent(part, whole) {
  return whole ? `${((part / whole) * 100).toFixed(1)}%` : "0%";
}

export default function WoundCategoryChart({ rows, total, periodText, loading, error }) {
  const max = Math.max(0, ...rows.map((row) => row.count));
  const reportable = rows.filter((row) => REPORTABLE.has(row.key)).reduce((sum, row) => sum + row.count, 0);

  let content;
  if (loading) content = <p className="occ-none">Loading pressure injury categories…</p>;
  else if (error) content = <p className="occ-none">Could not load the categories ({error}).</p>;
  else if (total === 0) content = <p className="occ-none">No pressure injuries in this period.</p>;
  else content = (
    <ol className="wd-cat__rows">
      {rows.map((row, index) => {
        const share = percent(row.count, total);
        return (
          <li key={row.key} className={`wd-cat__row wd-cat--${row.key}`} style={{ "--row-delay": `${index * 60}ms` }}
            aria-label={`${row.category}: ${niceNumber(row.count)} pressure injuries, ${share}`}>
            <span className="wd-cat__name">
              <i aria-hidden="true" />
              <span className="wd-cat__label">{row.category}</span>
            </span>
            <span className="wd-cat__track">
              <span className="wd-cat__bar" style={{ width: `${max ? (row.count / max) * 100 : 0}%` }} />
            </span>
            <span className="wd-cat__value">{niceNumber(row.count)}</span>
            <span className="wd-cat__share">{share}</span>
          </li>
        );
      })}
    </ol>
  );

  return (
    <section className="occ-card wd-out-card wd-cat" aria-label="Pressure injuries by category">
      <header className="wd-out__head">
        <span className="wd-out__icon" aria-hidden="true"><Layers size={17} /></span>
        <div>
          <h2>Pressure injuries by category</h2>
          <p>{periodText} · every pressure injury in the period, by category</p>
        </div>
      </header>

      <dl className="wd-out__stats">
        <div><dt>Pressure injuries</dt><dd>{niceNumber(total)}</dd></div>
        <div><dt>Reportable (III, IV, Unst.)</dt><dd className="wd-cat__bad">{niceNumber(reportable)}</dd></div>
        <div><dt>Reportable share</dt><dd>{percent(reportable, total)}</dd></div>
      </dl>

      {content}
    </section>
  );
}
