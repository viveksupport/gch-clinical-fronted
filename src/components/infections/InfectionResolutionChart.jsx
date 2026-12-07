// InfectionResolutionChart.jsx
// "Time to resolve": the infections resolved (cleared) in the period, by how many days they took to clear,
// in five ranges: 0-3, 4-7, 8-14, 15-30 and more than 30 days. One column per range, shaded from light (quick)
// to dark (slow) in one colour, with its count and its share of all resolved infections.
// The head shows three headline figures: resolved in the period, the share cleared within 7 days, and how many took
// over 30 days. The columns grow in when the data changes (no animation for reduced-motion users).
// The numbers come from POST /clinical/infection_outcome → resolution_time.
//
// Props:
//   ranges     = [{ range, min_days, max_days, count }] (always five, quickest first)
//   periodText = "01 Jun 2026 – 07 Dec 2026", shown under the title
//   loading, error = from useInfectionOutcome

import { useEffect, useMemo, useState } from "react";
import { Timer } from "lucide-react";

// share of total as "34%" ("0%" when there is no total)
function percent(part, total) {
  return total ? `${Math.round((part / total) * 100)}%` : "0%";
}

export default function InfectionResolutionChart({ ranges, periodText, loading, error }) {
  const total = ranges.reduce((sum, r) => sum + r.count, 0);
  const max = Math.max(1, ...ranges.map((r) => r.count));
  const withinWeek = ranges.filter((r) => r.max_days !== null && r.max_days <= 7).reduce((sum, r) => sum + r.count, 0);
  const overMonth = ranges.find((r) => r.max_days === null)?.count ?? 0;

  // Grow the columns whenever the data changes (two frames after drawing them at 0)
  const drawing = useMemo(() => ({}), [ranges]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [grownFor, setGrownFor] = useState(null);
  const grown = grownFor === drawing;
  useEffect(() => {
    let inner;
    const outer = requestAnimationFrame(() => { inner = requestAnimationFrame(() => setGrownFor(drawing)); });
    return () => { cancelAnimationFrame(outer); cancelAnimationFrame(inner); };
  }, [drawing]);

  let content;
  if (loading) content = <p className="occ-none">Loading resolution times…</p>;
  else if (error) content = <p className="occ-none">Could not load resolution times ({error}).</p>;
  else if (total === 0) content = <p className="occ-none">No infections were resolved in this period.</p>;
  else content = (
    <div className="in-res__plot" role="img"
      aria-label={`Infections resolved by days to clear: ${ranges.map((r) => `${r.range} ${r.count}`).join(", ")}`}>
      {ranges.map((r, index) => (
        <div key={r.range} className={`in-res__col${grown ? " is-in" : ""}`} style={{ "--i": index }}>
          <div className="in-res__track">
            <span className={`in-res__bar in-res__bar--${index + 1}`} style={{ height: grown ? `${(r.count / max) * 100}%` : 0 }}>
              <em>{r.count.toLocaleString()}</em>
            </span>
          </div>
          <span className="in-res__range">{r.range}</span>
          <span className="in-res__share">{percent(r.count, total)}</span>
        </div>
      ))}
    </div>
  );

  return (
    <section className="occ-card occ-list in-panel in-res" aria-label="Time to resolve">
      <div className="in-panel__head">
        <div>
          <h2 className="occ-title"><Timer size={16} aria-hidden="true" /> Time to resolve</h2>
          <p>Infections resolved in the period, by days from start to cleared · {periodText}</p>
        </div>
      </div>

      {!loading && !error && (
        <div className="in-res__stats">
          <div><span>Resolved in period</span><b>{total.toLocaleString()}</b></div>
          <div className="in-res__stat--good"><span>Cleared within 7 days</span><b>{percent(withinWeek, total)}</b>
            <small>{withinWeek.toLocaleString()} infections</small></div>
          <div className="in-res__stat--slow"><span>Took over 30 days</span><b>{overMonth.toLocaleString()}</b>
            <small>{percent(overMonth, total)} of resolved</small></div>
        </div>
      )}
      {content}
      <div className="occ-card-foot">
        <span>Days to resolve = cleared date − start date. Lighter = quicker, darker = slower.</span>
      </div>
    </section>
  );
}
