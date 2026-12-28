// CqcDomainBars.jsx
// "Domain performance": one bar per CQC key question (Safe, Effective, Caring, Responsive, Well-led),
// split into the ratings the homes hold for it, so you can see which question is weakest across the group.
// The same split the API gives at GET /cqc_category_rates, worked out here so it follows the page's filters.
//
// Clicking a part of a bar filters the page by that rating for that key question; clicking the picked
// one again clears it.
//
// Props:
//   rowsByColumn = for each key question, the homes the OTHER filters leave: { safe_rate: [...], ... }
//                  (its own filter is left out, so picking a rating highlights it instead of
//                  collapsing its bar to a single block)
//   rates        = the rating picked for each column now, or "all"
//   onSelect     = call with (column, rate) to pick or clear one

import { ATTENTION_RATES, DOMAINS, cleanRate, countByRate, niceNumber, rateTone } from "./cqcFields";

export default function CqcDomainBars({ rowsByColumn, rates = {}, onSelect }) {
  // One row per key question: its ratings, and how many homes need attention for it
  const rows = DOMAINS.map(({ column, label }) => {
    const homes = rowsByColumn?.[column] ?? [];
    return {
      column,
      label,
      rates: countByRate(homes, column),
      attention: homes.filter((home) => ATTENTION_RATES.includes(cleanRate(home[column]))).length,
      picked: rates[column] && rates[column] !== "all" ? rates[column] : null,
    };
  });

  const anyHomes = rows.some((row) => row.rates.length > 0);

  return (
    <section className="occ-card cq-panel" aria-label="Domain performance">
      <div className="cq-panel__head">
        <h2>Domain performance</h2>
        <span className="cq-panel__note">Compare strengths and concerns across the visible portfolio</span>
      </div>

      {!anyHomes ? (
        <p className="empty cq-panel__empty">No care homes match the filters.</p>
      ) : (
        <ul className="cq-domains">
          {rows.map((row) => (
            <li key={row.column} className="cq-domain">
              <div className="cq-domain__name">
                <span className="cq-domain__label">{row.label}</span>
                <span className={`cq-domain__note${row.attention ? " is-attention" : ""}`}>
                  {row.attention ? `${niceNumber(row.attention)} requiring attention` : "None requiring attention"}
                </span>
              </div>

              <div className="cq-bar" role="group" aria-label={`${row.label} ratings`}>
                {row.rates.map((rate) => (
                  <button
                    type="button"
                    key={rate.rate}
                    aria-pressed={row.picked === rate.rate}
                    className={`cq-bar__part cq-tone--${rateTone(rate.rate)}`
                      + (row.picked === rate.rate ? " is-on" : row.picked ? " is-dim" : "")}
                    style={{ width: `${rate.percent}%` }}
                    title={`${row.label} · ${rate.rate}: ${niceNumber(rate.count)} (${rate.percent.toFixed(1)}%) — click to filter`}
                    data-track={`cqc_domain_${row.column}`}
                    onClick={() => onSelect?.(row.column, rate.rate)}
                  >
                    {/* the number is hidden on a part too narrow to hold it (CSS) */}
                    <span className="cq-bar__count">{niceNumber(rate.count)}</span>
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
