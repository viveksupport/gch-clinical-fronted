// CqcTable.jsx
// The list of care homes on the CQC page: each home's overall rating and its five key questions,
// with a search box and an Export button. Every home is listed (no pages); the list scrolls inside
// its card, so a long portfolio does not push the rest of the page down.
// Click a column heading to sort by it (first click best first, second worst first, third back to A-Z by home).
//
// Props:
//   homes = the CQC records the filters left

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Download, Search } from "lucide-react";
import {
  DOMAINS, cleanRate, downloadCsv, niceDate, niceNumber, ratePosition, rateTone, todayText,
} from "./cqcFields";
import "../../css/FilterBar.css";

// Every rating column in the table, in order: the overall rating, then the five key questions
const RATING_COLUMNS = [{ column: "overall_rate", label: "Overall rating" }, ...DOMAINS];

// The export's columns: [heading, (home) => value]
const EXPORT_COLUMNS = [
  ["Care home", (home) => home.care_home_name],
  ["Postcode", (home) => home.postal_code],
  ...RATING_COLUMNS.map(({ column, label }) => [label, (home) => cleanRate(home[column])]),
  ["Beds", (home) => home.bed],
  ["Manager", (home) => (home.has_cqc === false ? "No CQC record" : home.manager)],
  ["Report date", (home) => (home.report_date ? niceDate(home.report_date) : "")],
  ["Location ID", (home) => home.location_id],
];

// A column heading that sorts: the label and an arrow (↕ not sorted, ↑ best first, ↓ worst first)
function SortHeader({ label, sortKey, sort, onSort, className }) {
  const active = sort.key === sortKey;
  const Arrow = !active ? ArrowUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <th className={className} aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
      <button type="button" className={`in-sort${active ? " is-active" : ""}`} data-track={`sort_${sortKey}`} onClick={() => onSort(sortKey)}
        title={`Sort by ${label.toLowerCase()}`}>
        {label}<Arrow size={12} strokeWidth={2.25} aria-hidden="true" />
      </button>
    </th>
  );
}

// One rating as a coloured pill
function Rating({ value }) {
  const rate = cleanRate(value);
  return <span className={`cq-pill cq-tone--${rateTone(rate)}`}>{rate}</span>;
}

// The text a row is searched by
function searchText(home) {
  return [home.care_home_name, home.postal_code, home.manager, cleanRate(home.overall_rate)]
    .filter(Boolean).join(" ").toLowerCase();
}

export default function CqcTable({ homes }) {
  const [sort, setSort] = useState({ key: null, dir: "asc" });
  const [search, setSearch] = useState("");

  const rows = useMemo(() => homes.map((home) => ({ home, text: searchText(home) })), [homes]);

  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matching = words.length ? rows.filter((row) => words.every((word) => row.text.includes(word))) : rows;

  // Sorted by name, or by a rating column when one is picked (best first, then by name inside a rating)
  const sorted = useMemo(() => {
    const byName = (a, b) => (a.home.care_home_name || "").localeCompare(b.home.care_home_name || "");
    if (!sort.key) return [...matching].sort(byName);
    const sign = sort.dir === "asc" ? 1 : -1;
    return [...matching].sort((a, b) => {
      const difference = ratePosition(cleanRate(a.home[sort.key])) - ratePosition(cleanRate(b.home[sort.key]));
      return difference !== 0 ? difference * sign : byName(a, b);
    });
  }, [matching, sort]);

  const onSearch = (event) => setSearch(event.target.value);
  // Same column: best first → worst first → not sorted; a new column starts best first
  const onSort = (key) => {
    setSort((old) => {
      if (old.key !== key) return { key, dir: "asc" };
      if (old.dir === "asc") return { key, dir: "desc" };
      return { key: null, dir: "asc" };
    });
  };

  // Saves what the list shows (search and sort) as cqc-ratings-YYYY-MM-DD.csv
  const onExport = () => downloadCsv(`cqc-ratings-${todayText()}.csv`, EXPORT_COLUMNS, sorted.map((row) => row.home));

  return (
    <section className="occ-card occ-list" aria-label="Care homes">
      <div className="occ-list__head">
        <div>
          <h2>Care homes</h2>
          <p>{niceNumber(matching.length)} {matching.length === 1 ? "care home" : "care homes"}</p>
        </div>
        <div className="cq-head-actions">
          <label className="occ-search">
            <Search size={15} aria-hidden="true" />
            <input type="search" value={search} onChange={onSearch} placeholder="Search home, postcode or manager…"
              aria-label="Search care homes" />
          </label>
          <button type="button" className="cq-export" data-track="export_table" onClick={onExport} disabled={matching.length === 0}
            title="Download the care homes shown as a CSV file (opens in Excel)">
            <Download size={14} strokeWidth={2.25} aria-hidden="true" />Export
          </button>
        </div>
      </div>

      <div className="occ-table-wrap">
        <table className="occ-table cq-table">
          <thead>
            <tr>
              <th className="occ-left">Care home</th>
              <th>Postcode</th>
              {RATING_COLUMNS.map(({ column, label }) => (
                <SortHeader key={column} label={label} sortKey={column} sort={sort} onSort={onSort} />
              ))}
              <th>Beds</th>
              <th>Last report</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map(({ home }) => (
              <tr key={home.location_id}>
                <td className="occ-left cq-home">
                  <span className="cq-home__name">{home.care_home_name || "—"}</span>
                  <span className="cq-home__sub">
                    {home.has_cqc === false ? "No CQC record" : home.manager || "No registered manager"}
                  </span>
                </td>
                <td>{home.postal_code || "—"}</td>
                {RATING_COLUMNS.map(({ column }) => (
                  <td key={column}><Rating value={home[column]} /></td>
                ))}
                <td>{home.bed ?? "—"}</td>
                <td>{niceDate(home.report_date)}</td>
              </tr>
            ))}
            {sorted.length === 0 && (
              <tr><td colSpan={RATING_COLUMNS.length + 4} className="occ-none">No care homes match.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
