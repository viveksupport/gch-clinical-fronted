// WoundTypeHeatmap.jsx
// "Wound types by care home": a heat map, one row per home and one column per wound type (most common first),
// each cell shaded by its count on a 5-step teal scale (one hue, light → dark: a magnitude, not categories).
// The count is always written in the cell, so the shade only helps the eye find the hot spots.
// Built on the care home table (.occ-home-table: sticky headings and total row); the name column stays put
// while the 16 type columns scroll sideways.
// Click a heading (Name, Total or a type) to sort the homes by it: numbers highest first, names A–Z; a 2nd click
// reverses it, a 3rd goes back to A–Z by name. The Portfolio total row always stays at the bottom.
//
// Props:
//   homes      = useWoundOutcome().byHome: [{ home_unique_id, care_home_name, total_wounds, <type key>: count, ... }]
//   types      = useWoundOutcome().types: [{ key, wound_type, count }] (the columns, in order; count = the total row)
//   periodText = "1 Jun 2026 – 5 Dec 2026"
//   loading, error
//   labels     = optional wording, for showing other columns (e.g. pressure injury categories) the same way:
//                { title, subtitle, columnTitle, columnNote, emptyText }; anything left out keeps the wound type wording

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Grid3x3 } from "lucide-react";

const TYPE_LABELS = {
  title: "Wound types by care home",
  subtitle: "every wound in the period, by type; darker = more wounds",
  columnTitle: "Wound type",
  columnNote: (count) => `${count} types · most common first · count = wounds in the period`,
  emptyText: "No wounds in this period.",
};

const STEPS = 5;           // shades of the scale (Wounds.css .wd-heat--1 ... --5)
const FROZEN_WIDTH = 330;  // the name (240px) and total (90px) columns, which stay put (Wounds.css)
const TYPE_WIDTH = 112;    // each wound type column, so the longest names fit on one line

// 1234 → "1,234"
function niceNumber(value) {
  return (value ?? 0).toLocaleString();
}

// A count's shade, 0 (none) to STEPS (the busiest cell in the table)
function stepOf(value, max) {
  if (!value || !max) return 0;
  return Math.max(1, Math.ceil((value / max) * STEPS));
}

// The arrow for a heading: ↕ not sorted, ↑ lowest / A–Z first, ↓ highest / Z–A first
function SortArrow({ active, dir }) {
  const Arrow = !active ? ArrowUpDown : dir === "asc" ? ArrowUp : ArrowDown;
  return <Arrow size={11} strokeWidth={2.25} aria-hidden="true" />;
}

// Sorts the homes by sort = { key, dir }: "name" by care home name, "total_wounds" or a type key by its count
// (a missing count is 0); no key = as the API sent them (A to Z)
function sortHomes(homes, sort) {
  if (!sort.key) return homes;
  const sign = sort.dir === "asc" ? 1 : -1;
  return [...homes].sort((a, b) => {
    if (sort.key === "name") {
      return (a.care_home_name || a.home_unique_id).localeCompare(b.care_home_name || b.home_unique_id) * sign;
    }
    return ((a[sort.key] ?? 0) - (b[sort.key] ?? 0)) * sign;
  });
}

export default function WoundTypeHeatmap({ homes, types, periodText, loading, error, labels }) {
  const text = { ...TYPE_LABELS, ...labels };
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

  // A two-line sort heading (title + count under it), shared by Total and the type columns
  const sortButton = (key, title, hint) => (
    <button type="button" className={`wd-sort wd-sort--stack${sort.key === key ? " is-active" : ""}`} data-track={`sort_${key}`} onClick={() => onSort(key)}>
      <span className="wd-col__title"><span className="wd-sort__text">{title}</span><SortArrow active={sort.key === key} dir={sort.dir} /></span>
      <span className="wd-col__hint">{hint}</span>
    </button>
  );
  // the busiest single home × type cell sets the top of the scale
  const max = Math.max(0, ...homes.flatMap((home) => types.map((type) => home[type.key] ?? 0)));
  const total = types.reduce((sum, type) => sum + type.count, 0);

  let content;
  if (loading) content = <p className="occ-none">Loading {text.title.toLowerCase()}…</p>;
  else if (error) content = <p className="occ-none">Could not load {text.title.toLowerCase()} ({error}).</p>;
  else if (homes.length === 0 || types.length === 0) content = <p className="occ-none">{text.emptyText}</p>;
  else content = (
    <div className="occ-table-wrap">
      <table className="occ-table occ-home-table wd-heat" style={{ minWidth: `${FROZEN_WIDTH + types.length * TYPE_WIDTH}px` }}>
        <colgroup>
          <col className="wd-heat__col-home" />
          <col className="wd-heat__col-total" />
          {types.map((type) => <col key={type.key} />)}
        </colgroup>
        <thead>
          <tr className="occ-group-row">
            {/* Name and Total under one heading; both columns stay put while the types scroll */}
            <th colSpan={2} className="wd-heat__frozen-grp">
              <span className="occ-grp__title">Care home</span>
              <span className="occ-grp__note">{homes.length} {homes.length === 1 ? "home" : "homes"}</span>
            </th>
            {/* left-aligned, and its text slides along so it stays in view while the types scroll */}
            <th colSpan={types.length} className="grp wd-heat__types-grp">
              <span className="wd-heat__sticky">
                <span className="occ-grp__title">{text.columnTitle}</span>
                <span className="occ-grp__note">{text.columnNote(types.length)}</span>
              </span>
            </th>
          </tr>
          <tr className="occ-sub-row">
            <th className="wd-name-col" aria-sort={ariaSort("name")}>
              <button type="button" className={`wd-sort${sort.key === "name" ? " is-active" : ""}`}
                data-track="sort_name" onClick={() => onSort("name")} title="Sort by care home name">
                Name<SortArrow active={sort.key === "name"} dir={sort.dir} />
              </button>
            </th>
            <th className="num wd-total-col" aria-sort={ariaSort("total_wounds")}>
              {sortButton("total_wounds", "Total", niceNumber(total))}
            </th>
            {types.map((type, index) => (
              <th key={type.key} className={`num ${index === 0 ? "grp" : ""}`} title={`${type.wound_type}: ${niceNumber(type.count)} wounds`}
                aria-sort={ariaSort(type.key)}>
                {sortButton(type.key, type.wound_type, niceNumber(type.count))}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sortedHomes.map((home) => (
            <tr key={home.home_unique_id}>
              <td className="occ-name wd-name-col">{home.care_home_name || home.home_unique_id}</td>
              <td className={`num wd-total-col occ-strong ${home.total_wounds ? "" : "occ-zero"}`}>{niceNumber(home.total_wounds)}</td>
              {types.map((type, index) => {
                const value = home[type.key] ?? 0;
                return (
                  <td key={type.key} className={`num wd-heat__cell ${index === 0 ? "grp" : ""}`}
                    title={`${home.care_home_name} · ${type.wound_type}: ${niceNumber(value)}`}>
                    <span className={`wd-heat__chip wd-heat--${stepOf(value, max)}`}>{value ? niceNumber(value) : "·"}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td className="wd-name-col">Portfolio total</td>
            <td className="num wd-total-col">{niceNumber(total)}</td>
            {types.map((type, index) => (
              <td key={type.key} className={`num ${index === 0 ? "grp" : ""}`}>{niceNumber(type.count)}</td>
            ))}
          </tr>
        </tfoot>
      </table>
    </div>
  );

  return (
    <section className="occ-card occ-list occ-summary wd-heat-card" aria-label={text.title}>
      <div className="occ-list__head">
        <div>
          <h2 className="occ-title"><Grid3x3 size={16} aria-hidden="true" /> {text.title}</h2>
          <p>{periodText} · {text.subtitle}</p>
        </div>
        {/* the scale: what each shade means */}
        {max > 0 && (
          <div className="wd-heat__legend" aria-label="Shade scale">
            <span>Fewer</span>
            {Array.from({ length: STEPS }, (_, index) => <i key={index} className={`wd-heat--${index + 1}`} />)}
            <span>More (up to {niceNumber(max)})</span>
          </div>
        )}
      </div>
      {content}
    </section>
  );
}
