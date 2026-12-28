// InfectionHomeKpiTable.jsx
// "Care home infection summary": the KPI cards for each selected home, one row per home, with an
// "All homes" row pinned at the bottom (the same numbers as the cards).
// Columns in three groups:
//   Infections        Total (with a small active / resolved bar) · Active · Resolved · Residents · Avg days
//   Clinical actions  Overdue reviews · Barrier nursing · Prolonged (over 14 days) · Antibiotics
//   Type              Respiratory · UTI (each with its share of the home's infections)
// Click a column heading to sort by it (again to flip the order); a search box finds a home by name.
// Numbers that need attention (overdue, barrier nursing, prolonged) are tinted when above 0; zeros are quiet.
// The numbers come from POST /clinical/infection_kpi (useInfectionKpi): kpi_by_home and data.
//
// Props:
//   homes      = kpi_by_home: [{ home_unique_id, care_home_name, total_infections, active_infections, ... }]
//   total      = data: the same counts for every selected home together (the "All homes" row), or null
//   periodText = "01 Jun 2026 – 07 Dec 2026", shown under the title
//   loading, error = from useInfectionKpi

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Building2, Search } from "lucide-react";

// The columns: [field, heading, group, kind]
//   kind: "total" (number + bar), "plain", "alert" (red tint above 0), "warn" (amber tint above 0),
//         "share" (number + % of the home's total), "days" (average days, one decimal)
const COLUMNS = [
  ["total_infections", "Total", "infections", "total"],
  ["active_infections", "Active", "infections", "plain"],
  ["resolved_infections", "Resolved", "infections", "plain"],
  ["residents_infected", "Residents", "infections", "plain"],
  ["avg_days_to_resolve", "Avg days", "infections", "days"],
  ["overdue_reviews", "Overdue reviews", "actions", "alert"],
  ["barrier_nursing", "Barrier nursing", "actions", "alert"],
  ["prolonged_infections", "Prolonged", "actions", "warn"],
  ["antibiotic_infections", "Antibiotics", "actions", "share"],
  ["respiratory_infections", "Respiratory", "type", "share"],
  ["uti_infections", "UTI", "type", "share"],
];

// The column groups above the headings: [group, title, how many columns]
const GROUPS = [["infections", "Infections", 5], ["actions", "Clinical actions", 4], ["type", "Type", 2]];

// The small line under some headings
const HINTS = {
  active_infections: "open now",
  resolved_infections: "in period",
  residents_infected: "infected now",
  avg_days_to_resolve: "to resolve",
  overdue_reviews: "active",
  barrier_nursing: "needed",
  prolonged_infections: "over 14 days",
  antibiotic_infections: "started",
};

// part of total as "34%" ("–" when there is no total)
function share(part, total) {
  return total ? `${Math.round((part / total) * 100)}%` : "–";
}

// One cell, drawn by its column's kind
function Cell({ row, field, kind, maxTotal }) {
  const value = row[field];
  if (kind === "days") {
    return <td className="in-hk__num">{value == null ? <span className="in-hk__zero">–</span> : value.toFixed(1)}</td>;
  }
  const zero = !value;
  if (kind === "total") {
    const active = row.active_infections;
    const resolved = row.resolved_infections;
    return (
      <td className="in-hk__total">
        <b>{value.toLocaleString()}</b>
        <span className="in-hk__bar" aria-hidden="true">
          <i className="in-hk__bar-active" style={{ width: `${(active / maxTotal) * 100}%` }} />
          <i className="in-hk__bar-resolved" style={{ width: `${(resolved / maxTotal) * 100}%` }} />
        </span>
      </td>
    );
  }
  if (zero) return <td className="in-hk__num"><span className="in-hk__zero">0</span></td>;
  if (kind === "alert" || kind === "warn") {
    return <td className="in-hk__num"><span className={`in-hk__flag in-hk__flag--${kind}`}>{value.toLocaleString()}</span></td>;
  }
  if (kind === "share") {
    return (
      <td className="in-hk__num">
        {value.toLocaleString()}<span className="in-hk__share">{share(value, row.total_infections)}</span>
      </td>
    );
  }
  return <td className="in-hk__num">{value.toLocaleString()}</td>;
}

export default function InfectionHomeKpiTable({ homes, total, periodText, loading, error }) {
  const [sort, setSort] = useState({ field: "total_infections", desc: true });
  const [search, setSearch] = useState("");

  // Search by name, then sort by the chosen column (empty averages last); ties go A to Z
  const rows = useMemo(() => {
    const words = search.trim().toLowerCase();
    const found = words ? homes.filter((home) => home.care_home_name.toLowerCase().includes(words)) : homes;
    return [...found].sort((a, b) => {
      const x = a[sort.field] ?? -1;
      const y = b[sort.field] ?? -1;
      return (sort.desc ? y - x : x - y) || a.care_home_name.localeCompare(b.care_home_name);
    });
  }, [homes, search, sort]);

  const maxTotal = Math.max(1, ...homes.map((home) => home.total_infections));
  const withActive = homes.filter((home) => home.active_infections > 0).length;

  // A heading click: a new column sorts high to low; the same column flips the order
  const sortBy = (field) => setSort((old) => ({ field, desc: old.field === field ? !old.desc : true }));

  let content;
  if (loading) content = <p className="occ-none">Loading care homes…</p>;
  else if (error) content = <p className="occ-none">Could not load the care home summary ({error}).</p>;
  else if (homes.length === 0) content = <p className="occ-none">No care homes selected.</p>;
  else content = (
    <div className="in-hk__wrap">
      <table className="in-hk__table">
        <thead>
          <tr className="in-hk__groups">
            <th aria-hidden="true" />
            {GROUPS.map(([group, title, span]) => (
              <th key={group} colSpan={span} className={`in-hk__group in-hk__group--${group}`}>{title}</th>
            ))}
          </tr>
          <tr>
            <th className="in-hk__home">Care home</th>
            {COLUMNS.map(([field, heading, group]) => {
              const on = sort.field === field;
              return (
                <th key={field} className={`in-hk__head in-hk__head--${group}${on ? " is-sorted" : ""}`}
                  aria-sort={on ? (sort.desc ? "descending" : "ascending") : "none"}>
                  <button type="button" data-track={`sort_${field}`} onClick={() => sortBy(field)}>
                    <span>{heading}{on && (sort.desc ? <ArrowDown size={11} /> : <ArrowUp size={11} />)}</span>
                    {HINTS[field] && <small>{HINTS[field]}</small>}
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((home) => (
            <tr key={home.home_unique_id} className={home.total_infections === 0 ? "is-empty" : undefined}>
              <th scope="row" className="in-hk__home">
                <span className={`in-hk__dot${home.active_infections > 0 ? " is-active" : ""}`} aria-hidden="true" />
                {home.care_home_name}
              </th>
              {COLUMNS.map(([field, , , kind]) => (
                <Cell key={field} row={home} field={field} kind={kind} maxTotal={maxTotal} />
              ))}
            </tr>
          ))}
          {rows.length === 0 && (
            <tr><td colSpan={COLUMNS.length + 1} className="occ-none">No care home matches “{search}”.</td></tr>
          )}
        </tbody>
        {total && (
          <tfoot>
            <tr>
              <th scope="row" className="in-hk__home">All homes</th>
              {COLUMNS.map(([field, , , kind]) => (
                <Cell key={field} row={total} field={field} kind={kind === "total" ? "plain" : kind} maxTotal={maxTotal} />
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );

  return (
    <section className="occ-card occ-list in-panel in-hk" aria-label="Care home infection summary">
      <div className="in-panel__head">
        <div>
          <h2 className="occ-title"><Building2 size={16} aria-hidden="true" /> Care home infection summary</h2>
          <p>{periodText} · {withActive.toLocaleString()} of {homes.length.toLocaleString()} homes with an active infection</p>
        </div>
        <label className="occ-search in-hk__search">
          <Search size={15} aria-hidden="true" />
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)}
            placeholder="Find a care home…" aria-label="Find a care home" />
        </label>
      </div>
      {content}
      <div className="occ-card-foot">
        <span>
          <i className="in-key in-key--new" />Active <i className="in-key in-key--resolved" />Resolved in the Total bar ·
          click a heading to sort · Residents and Avg days are not sums, so All homes is worked out across every home.
        </span>
      </div>
    </section>
  );
}
