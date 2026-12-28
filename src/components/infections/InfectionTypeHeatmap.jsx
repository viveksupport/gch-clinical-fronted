// InfectionTypeHeatmap.jsx
// "Infection types by care home": a table with one row per selected home and one column per infection type found
// in the period, the columns in three groups, each under its own heading:
//   Respiratory        the respiratory types (chest, flu, COVID 19...), then "All respiratory" (their sum)
//   UTI                urinary tract (and "All UTI" if there is ever more than one UTI type)
//   Other infections   every other type
// Each cell shows how many infections of that type the home had, shaded from light to dark in one colour against
// the busiest cell, so hot spots stand out (the group sums are shaded against the busiest group sum).
// A Total column ends each row and an "All homes" row totals each column.
// Click a heading (a type, a group sum or Total) to sort the homes by it; click again to flip the order.
// The numbers come from POST /clinical/infection_outcome → infection_types and infection_type_by_home
// (each type's infection_group says which group it belongs to).
//
// Props:
//   types      = [{ key, infection_type, infection_group, count }], most infections first
//   homes      = [{ home_unique_id, care_home_name, total_infections, <type key>: count, ... }]
//   periodText = "01 Jun 2026 – 07 Dec 2026", shown under the title
//   loading, error = from useInfectionOutcome

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Grid3x3 } from "lucide-react";

const STEPS = 5;   // the shading steps (Infections.css .in-heat__cell--1 … --5)

// The column groups, left to right: [infection_group value (null = any other), id, heading, sum column's heading]
const GROUPS = [
  ["Respiratory", "respiratory", "Respiratory", "All respiratory"],
  ["UTI", "uti", "UTI", "All UTI"],
  [null, "other", "Other infections", null],
];

// Which shading step a count falls in: 0 for none, then 1 (lightest) to STEPS (darkest) against the busiest
function step(value, max) {
  if (!value) return 0;
  return Math.max(1, Math.ceil((value / max) * STEPS));
}

export default function InfectionTypeHeatmap({ types, homes, periodText, loading, error }) {
  const [sort, setSort] = useState({ key: "total_infections", desc: true });

  // The groups that have types in this period, each with its columns: its types (most infections first), then a
  // sum column when the group has more than one type
  const groups = useMemo(() => GROUPS.map(([group, id, title, sumTitle]) => {
    const members = types.filter((type) => (group ? type.infection_group === group
      : !GROUPS.some(([known]) => known && known === type.infection_group)));
    const columns = members.map((type) => ({ key: type.key, title: type.infection_type, total: type.count }));
    if (sumTitle && members.length > 1) {
      columns.push({ key: `sum_${id}`, title: sumTitle, total: members.reduce((s, t) => s + t.count, 0), sum: true,
        parts: members.map((type) => type.key) });
    }
    return { id, title, columns };
  }).filter((g) => g.columns.length > 0), [types]);
  const columns = groups.flatMap((g) => g.columns.map((column, index) => ({ ...column, group: g.id, first: index === 0 })));

  // Each home with its group sums added (sum_respiratory...), so the sums can be shown and sorted like any column
  const withSums = useMemo(() => homes.map((home) => {
    const row = { ...home };
    columns.filter((c) => c.sum).forEach((c) => { row[c.key] = c.parts.reduce((s, key) => s + (home[key] ?? 0), 0); });
    return row;
  }), [homes, columns]);

  const rows = useMemo(() => [...withSums].sort((a, b) =>
    (sort.desc ? (b[sort.key] ?? 0) - (a[sort.key] ?? 0) : (a[sort.key] ?? 0) - (b[sort.key] ?? 0))
    || a.care_home_name.localeCompare(b.care_home_name)), [withSums, sort]);

  // The busiest single type cell sets the darkest shade; sums and totals have their own scales
  const typeColumns = columns.filter((c) => !c.sum);
  const maxCell = Math.max(1, ...withSums.flatMap((home) => typeColumns.map((c) => home[c.key] ?? 0)));
  const maxSum = Math.max(1, ...withSums.flatMap((home) => columns.filter((c) => c.sum).map((c) => home[c.key] ?? 0)));
  const maxTotal = Math.max(1, ...homes.map((home) => home.total_infections));
  const grandTotal = homes.reduce((sum, home) => sum + home.total_infections, 0);

  const sortBy = (key) => setSort((old) => ({ key, desc: old.key === key ? !old.desc : true }));
  const arrow = (key) => (sort.key === key ? (sort.desc ? <ArrowDown size={11} /> : <ArrowUp size={11} />) : null);
  const ariaSort = (key) => (sort.key === key ? (sort.desc ? "descending" : "ascending") : "none");
  // the classes a column's cells share: its group's colour, a divider before each group, the sum's own look
  const columnClass = (c) => [`in-heat--${c.group}`, c.first && "in-heat__first", c.sum && "in-heat__sumcol"].filter(Boolean).join(" ");

  let content;
  if (loading) content = <p className="occ-none">Loading infection types…</p>;
  else if (error) content = <p className="occ-none">Could not load infection types ({error}).</p>;
  else if (types.length === 0) content = <p className="occ-none">No infections in this period.</p>;
  else content = (
    <div className="in-heat__wrap">
      <table className="in-heat__table">
        <thead>
          <tr className="in-heat__groups">
            <th className="in-heat__home" aria-hidden="true" />
            {groups.map((g) => (
              <th key={g.id} colSpan={g.columns.length} className={`in-heat__group in-heat--${g.id} in-heat__first`}>{g.title}</th>
            ))}
            <th className="in-heat__total" aria-hidden="true" />
          </tr>
          <tr>
            <th className="in-heat__home">Care home</th>
            {columns.map((c) => (
              <th key={c.key} className={`${columnClass(c)}${sort.key === c.key ? " is-sorted" : ""}`} aria-sort={ariaSort(c.key)}>
                <button type="button" data-track={`sort_${c.key}`} onClick={() => sortBy(c.key)} title={`Sort by ${c.title}`}>
                  <span className="in-heat__type">{c.title}{arrow(c.key)}</span>
                </button>
              </th>
            ))}
            <th className={`in-heat__total${sort.key === "total_infections" ? " is-sorted" : ""}`} aria-sort={ariaSort("total_infections")}>
              <button type="button" data-track="sort_total_infections" onClick={() => sortBy("total_infections")}>
                <span className="in-heat__type">Total{arrow("total_infections")}</span>
              </button>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((home) => (
            <tr key={home.home_unique_id} className={home.total_infections === 0 ? "is-empty" : undefined}>
              <th scope="row" className="in-heat__home">{home.care_home_name}</th>
              {columns.map((c) => {
                const value = home[c.key] ?? 0;
                return (
                  <td key={c.key} className={columnClass(c)}>
                    <span className={`in-heat__cell in-heat__cell--${step(value, c.sum ? maxSum : maxCell)}`}
                      title={`${home.care_home_name} · ${c.title}: ${value}`}>
                      {value || "·"}
                    </span>
                  </td>
                );
              })}
              <td className="in-heat__total">
                <span className="in-heat__sum">{home.total_infections.toLocaleString()}</span>
                <span className="in-heat__meter" aria-hidden="true">
                  <i style={{ width: `${(home.total_infections / maxTotal) * 100}%` }} />
                </span>
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" className="in-heat__home">All homes</th>
            {columns.map((c) => <td key={c.key} className={columnClass(c)}>{c.total.toLocaleString()}</td>)}
            <td className="in-heat__total"><span className="in-heat__sum">{grandTotal.toLocaleString()}</span></td>
          </tr>
        </tfoot>
      </table>
    </div>
  );

  return (
    <section className="occ-card occ-list in-panel in-heat" aria-label="Infection types by care home">
      <div className="in-panel__head">
        <div>
          <h2 className="occ-title"><Grid3x3 size={16} aria-hidden="true" /> Infection types by care home</h2>
          <p>Infections in the period per home and type, respiratory and UTI first · {periodText}</p>
        </div>
        {!loading && !error && types.length > 0 && (
          <div className="in-heat__legend" aria-hidden="true">
            <span>Fewer</span>
            {Array.from({ length: STEPS }, (_, index) => <i key={index} className={`in-heat__cell--${index + 1}`} />)}
            <span>More</span>
          </div>
        )}
      </div>
      {content}
      <div className="occ-card-foot">
        <span>{homes.length.toLocaleString()} homes · {types.length.toLocaleString()} infection types · click a heading to sort</span>
      </div>
    </section>
  );
}
