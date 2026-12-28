// WoundHomeKpiTable.jsx
// The KPI cards for each care home: one row per home, with the portfolio total (the cards' own numbers) underneath.
// Built on the Occupancy page's care home summary (HomeKpiTable.jsx, the .occ-home-table classes), with its own
// touches in Wounds.css (.wd-home-kpi): a colour stripe per group, two-line column headings, a left-aligned
// name column that stays put when the table scrolls sideways, and soft red pills for the numbers that need action.
// Click a column heading (or Name) to sort the homes by it: 1st click highest / Z–A first for numbers and A–Z for
// names, 2nd click the other way, 3rd click back to A–Z by name. The Portfolio total row always stays at the bottom.
//
// Props:
//   homes      = useWoundKpi().byHome: [{ home_unique_id, care_home_name, active_wounds, new_wounds, ... }]
//   total      = useWoundKpi().kpi: the same fields for every home together (the KPI cards)
//   periodText = "1 Jun 2026 – 4 Dec 2026"
//   loading, error

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Building2 } from "lucide-react";

// 1234 → "1,234"
function niceNumber(value) {
  return (value ?? 0).toLocaleString();
}

// The column groups, left to right: Wounds, Pressure injuries, Reviews. Each says WHEN its figures are measured (note):
// in Wounds, Total / Closed / New / Avg close count the period and Open / Residents are the wounds open right now
// (the small line under each heading says which); Pressure injuries and Reviews are open right now.
// tone = the group's colour stripe (Wounds.css .wd-grp--*).
// columns: [key (the API field), heading, the small line under it, what it counts (shown on hover), alert (a red pill above 0)]
const GROUPS = [
  {
    title: "Wounds", note: "Period & current", tone: "period",
    columns: [
      ["active_wounds", "Total", "in period", "Wounds open at any point in the period", false],
      ["open_wounds", "Open", "now", "Wounds still open now", false],
      ["closed_wounds", "Closed", "in period", "Wounds closed in the period", false],
      ["new_wounds", "New", "recorded", "Wounds recorded in the period", false],
      ["avg_days_to_close", "Avg close", "days", "Average days open of the wounds closed in the period", false],
      ["residents_with_open_wounds", "Residents", "affected", "Different residents with at least one wound still open", false],
    ],
  },
  {
    title: "Pressure injuries", note: "Current", live: true, tone: "open",
    columns: [
      ["open_pressure_injuries", "Pressure inj.", "open", "Pressure injuries still open now", true],
      ["reportable_pressure_injuries", "Reportable", "Cat III / IV / Unst.", "Open pressure injuries: Category III, IV or Unstageable", true],
    ],
  },
  {
    title: "Reviews", note: "Current", live: true, tone: "review",
    columns: [
      ["overdue_reviews", "Overdue", "all wounds", "Open wounds whose review date has passed", true],
      ["reportable_overdue_reviews", "Overdue", "reportable PI", "Open reportable pressure injuries whose review date has passed", true],
    ],
  },
];

const COLUMNS = GROUPS.flatMap((group) => group.columns);

// One number cell. Zero is faded so the numbers that matter stand out; an alert column above zero is a red pill.
// avg_days_to_close is a decimal, and "—" when nothing closed.
function Figure({ field, value, alert, first }) {
  const isAverage = field === "avg_days_to_close";
  const text = isAverage ? (value == null ? "—" : value.toFixed(1)) : niceNumber(value);
  const className = `num ${first ? "grp" : ""} ${value ? "" : "occ-zero"}`;
  return (
    <td className={className}>
      {alert && value ? <span className="wd-alert">{text}</span> : text}
    </td>
  );
}

// The number cells shared by each home's row and the total row, in the same order as GROUPS
function FigureCells({ figures }) {
  return GROUPS.flatMap((group) => group.columns.map(([field, , , , alert], index) => (
    <Figure key={field} field={field} value={figures[field]} alert={alert} first={index === 0} />
  )));
}

// The arrow for a heading: ↕ not sorted, ↑ lowest / A–Z first, ↓ highest / Z–A first
function SortArrow({ active, dir }) {
  const Arrow = !active ? ArrowUpDown : dir === "asc" ? ArrowUp : ArrowDown;
  return <Arrow size={11} strokeWidth={2.25} aria-hidden="true" />;
}

// Sorts the homes by sort = { key, dir }: "name" by care home name, else by that field's number
// (an empty number, e.g. no average, always last); no key = as the API sent them (A to Z)
function sortHomes(homes, sort) {
  if (!sort.key) return homes;
  const sign = sort.dir === "asc" ? 1 : -1;
  return [...homes].sort((a, b) => {
    if (sort.key === "name") {
      return (a.care_home_name || a.home_unique_id).localeCompare(b.care_home_name || b.home_unique_id) * sign;
    }
    const x = a[sort.key];
    const y = b[sort.key];
    if (x == null && y == null) return 0;
    if (x == null) return 1;
    if (y == null) return -1;
    return (x - y) * sign;
  });
}

export default function WoundHomeKpiTable({ homes, total, periodText, loading, error }) {
  const [sort, setSort] = useState({ key: null, dir: "desc" });
  const sortedHomes = useMemo(() => sortHomes(homes, sort), [homes, sort]);

  // A new column starts with the biggest numbers first (names A–Z); the same column flips, then clears
  const onSort = (key) => setSort((old) => {
    const first = key === "name" ? "asc" : "desc";
    if (old.key !== key) return { key, dir: first };
    if (old.dir === first) return { key, dir: first === "asc" ? "desc" : "asc" };
    return { key: null, dir: "desc" };
  });
  const ariaSort = (key) => (sort.key === key ? (sort.dir === "asc" ? "ascending" : "descending") : "none");

  let content;
  if (loading) content = <p className="occ-none">Loading care home summary…</p>;
  else if (error) content = <p className="occ-none">Could not load the care home summary ({error}).</p>;
  else if (homes.length === 0) content = <p className="occ-none">No care homes to show.</p>;
  else content = (
    <div className="occ-table-wrap">
      <table className="occ-table occ-home-table wd-home-kpi">
        <colgroup>
          <col className="occ-col-home" />
          {COLUMNS.map(([field]) => <col key={field} />)}
        </colgroup>
        <thead>
          <tr className="occ-group-row">
            <th className="wd-name-col">
              <span className="occ-grp__title">Care home</span>
              <span className="occ-grp__note">{homes.length} {homes.length === 1 ? "home" : "homes"}</span>
            </th>
            {GROUPS.map((group) => (
              <th key={group.title} colSpan={group.columns.length} className={`grp wd-grp--${group.tone}`}>
                <span className="occ-grp__title">{group.title}</span>
                <span className={`occ-grp__note ${group.live ? "occ-grp__note--live" : ""}`}>{group.note}</span>
              </th>
            ))}
          </tr>
          <tr className="occ-sub-row">
            <th className="wd-name-col" aria-sort={ariaSort("name")}>
              <button type="button" className={`wd-sort${sort.key === "name" ? " is-active" : ""}`}
                data-track="sort_name" onClick={() => onSort("name")} title="Sort by care home name">
                Name<SortArrow active={sort.key === "name"} dir={sort.dir} />
              </button>
            </th>
            {GROUPS.flatMap((group) => group.columns.map(([field, title, hint, help], index) => (
              <th key={field} className={`num ${index === 0 ? "grp" : ""}`} title={help} aria-sort={ariaSort(field)}>
                <button type="button" className={`wd-sort wd-sort--stack${sort.key === field ? " is-active" : ""}`}
                  data-track={`sort_${field}`} onClick={() => onSort(field)}>
                  <span className="wd-col__title">{title}<SortArrow active={sort.key === field} dir={sort.dir} /></span>
                  <span className="wd-col__hint">{hint}</span>
                </button>
              </th>
            )))}
          </tr>
        </thead>
        <tbody>
          {sortedHomes.map((home) => (
            <tr key={home.home_unique_id}>
              <td className="occ-name wd-name-col">{home.care_home_name || home.home_unique_id}</td>
              <FigureCells figures={home} />
            </tr>
          ))}
        </tbody>
        {total && (
          <tfoot>
            <tr>
              <td className="wd-name-col">Portfolio total</td>
              <FigureCells figures={total} />
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );

  return (
    <section className="occ-card occ-list occ-summary wd-home-kpi-card" aria-label="Wounds by care home">
      <div className="occ-list__head">
        <div>
          <h2 className="occ-title"><Building2 size={16} aria-hidden="true" /> Wounds by care home</h2>
          <p>{periodText} · wounds in the period, with the pressure injuries and reviews open now</p>
        </div>
      </div>
      {content}
    </section>
  );
}
