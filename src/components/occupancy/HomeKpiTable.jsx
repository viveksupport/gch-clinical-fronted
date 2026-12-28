// HomeKpiTable.jsx
// The care home summary on the Occupancy page: one row per care home for ONE month, with a portfolio total underneath.
// The month and year are picked in the bar above the table.
//
// Props:
//   month         = the month shown now: "2026-10"
//   onMonthChange = called with the new month ("2026-09") when a different month or year is picked
//   result        = useHomeKpis(): { data: [home rows], total, loading, error }

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Building2, Download } from "lucide-react";
import Dropdown from "../other/Dropdown";
import { downloadCsv } from "../accidents/accidentFields";
import { thisMonth } from "../../utils/filterDates";
import "../../css/FilterBar.css";   // the Dropdown's look (its rules also apply under .dd-host)

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LONG_MONTH_NAMES = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];
const YEARS_BACK = 4;   // the year list: this year and the 4 before it

// The month choices for a year: every month, but only up to this month in the current year (no future months)
function monthOptions(year) {
  const [nowYear, nowMonth] = thisMonth().split("-").map(Number);
  const lastMonth = year === nowYear ? nowMonth : 12;
  return MONTH_NAMES.slice(0, lastMonth).map((name, index) => [String(index + 1).padStart(2, "0"), name]);
}

// The year choices: this year and the few before it, newest first
function yearOptions() {
  const nowYear = Number(thisMonth().slice(0, 4));
  return Array.from({ length: YEARS_BACK + 1 }, (_, index) => [String(nowYear - index), String(nowYear - index)]);
}

// "2026-10" → "October 2026"
function monthTitle(month) {
  return `${LONG_MONTH_NAMES[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
}

// 1234 → "1,234"
function niceNumber(value) {
  return (value ?? 0).toLocaleString();
}

// An average with one decimal: 112.6 → "112.6", 120 → "120.0"
function niceAverage(value) {
  return (value ?? 0).toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

// 96.04 → "96.0%", nothing → "—" (a home with no CQC beds)
function nicePercent(value) {
  return value == null ? "—" : `${value.toFixed(1)}%`;
}

// Net movement with its sign: 2 → "+2", -1 → "−1", 0 → "0"
function signedNumber(value) {
  if (value > 0) return `+${niceNumber(value)}`;
  if (value < 0) return `−${niceNumber(Math.abs(value))}`;   // a real minus sign, not a hyphen
  return "0";
}

// Occupancy % band: "good" from 95%, "warn" from 90%, "bad" below (also used by the legend)
function rateBand(value) {
  if (value == null) return "none";
  if (value >= 95) return "good";
  if (value >= 90) return "warn";
  return "bad";
}

// Budget variance in percentage points: 3.4 → "+3.4%", -2 → "−2.0%", nothing → null (no budget for the month)
function niceVariance(value) {
  if (value == null) return null;
  const text = Math.abs(value).toFixed(1);
  if (value > 0) return `+${text}%`;
  if (value < 0) return `−${text}%`;   // a real minus sign, not a hyphen
  return "0.0%";
}

// Net movement colour: green when more arrived, red when more left, grey when even
function netBand(value) {
  if (value > 0) return "good";
  if (value < 0) return "bad";
  return "zero";
}

// The CQC rating's colour: "Requires Improvement" → "requires-improvement"
function ratingClass(rating) {
  const known = ["outstanding", "good", "requires-improvement", "inadequate"];
  const key = (rating || "").trim().toLowerCase().replace(/\s+/g, "-");
  return known.includes(key) ? key : "none";
}

// The rating as CQC writes it ("Requires improvement"), whatever case the data has; nothing → "Not rated"
function ratingText(rating) {
  const text = (rating || "").trim().toLowerCase();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "Not rated";
}

// The column groups, left to right. Each says WHEN its figures are measured (note), because they differ:
// capacity is a monthly average, movement and deaths happen within the month, and suspension is the
// status right now (suspended_status today, open files only), not a count of events in the month.
// columns: [key, heading, what it counts (shown on hover), the API field it shows (also what it sorts by)]
const GROUPS = [
  {
    title: "Capacity", note: "Monthly average",
    columns: [
      ["beds", "CQC beds", "Registered beds from the home's CQC record", "cqc_bed_count"],
      ["occupied", "Avg occupied", "Average beds in use per day: each resident's days in the home this month, added up, ÷ days in the month", "occupancy"],
      ["rate", "Occupancy %", "Avg occupied ÷ CQC beds", "occupancy_rate"],
      ["available", "Available beds", "CQC beds − avg occupied: the beds free on an average day", "available_beds"],
      ["budget", "Budgeted occ.", "Beds the budget expects to be in use this month (from Occupancy Budget in the admin panel)", "beds_budget"],
      ["variance", "Budget variance", "(Avg occupied − budgeted occ.) ÷ CQC beds, in percentage points. Met = at or above budget", "budget_variance"],
    ],
  },
  {
    title: "Resident movement", note: "In the month",
    columns: [
      ["admissions", "Admissions", "Residents who moved in during the month", "new_admission"],
      ["discharges", "Discharges", "Files closed during the month, for any reason (deaths included)", "recent_discharge"],
      ["net", "Net change", "Admissions − discharges", "net_movement"],
    ],
  },
  {
    title: "Deaths", note: "In the month",
    columns: [
      ["deaths", "Deaths", "Files closed during the month as Deceased (expected or unexpected); also counted in Discharges", "recent_deaths"],
    ],
  },
  {
    title: "Suspension", note: "Current", live: true,
    columns: [
      ["hospital", "Hospital admission", "Open files suspended right now with the category Hospital admission", "hospital_admission"],
      ["suspended", "All suspended", "Open files suspended right now, for any reason (hospital admissions included)", "suspended_profiles"],
    ],
  },
];

// Every number column in order, for the column widths
const COLUMNS = GROUPS.flatMap((group) => group.columns);

// ---- Sorting: click a column heading (A–Z / lowest first, then the other way, then as the API sent them) ----
// The CQC ratings, best first, so sorting the rating column ascending puts Outstanding on top
const RATING_ORDER = ["outstanding", "good", "requires-improvement", "inadequate"];
// The value each column sorts by: the name in lower case, the rating's place in RATING_ORDER, the number columns'
// API field as it is (null = empty, sorted last)
const SORT_VALUES = {
  name: (home) => (home.care_home_name || home.home_unique_id || "").toLowerCase(),
  rating: (home) => {
    const place = RATING_ORDER.indexOf(ratingClass(home.cqc_rating));
    return place === -1 ? null : place;   // not rated: last
  },
  ...Object.fromEntries(COLUMNS.map(([key, , , field]) => [key, (home) => home[field] ?? null])),
};

// A column heading that sorts: the label and an arrow (↕ not sorted, ↑ lowest / A first, ↓ highest / Z first).
// help = what the column counts, shown on hover (optional).
// The arrow is kept on the same line as the label's last word, so a heading that wraps ("Avg / occupied ↕")
// never leaves the arrow on a line of its own or beside a two-line block.
function SortHeader({ label, sortKey, sort, onSort, className, help }) {
  const active = sort.key === sortKey;
  const Arrow = !active ? ArrowUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown;
  const words = label.split(" ");
  const lastWord = words.pop();
  return (
    <th className={className} title={help} aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
      <button type="button" className={`occ-sort${active ? " is-active" : ""}`} data-track={`sort_${sortKey}`} onClick={() => onSort(sortKey)}
        title={help ? undefined : `Sort by ${label.toLowerCase()}`}>
        {words.length > 0 && `${words.join(" ")} `}
        <span className="occ-sort__end">{lastWord}<Arrow size={11} strokeWidth={2.5} aria-hidden="true" /></span>
      </button>
    </th>
  );
}

// Sorts items by sort = { key, dir: "asc" | "desc" } using valueOf[key](item); empty values last whichever way;
// no key = the order the API sent
function sortItems(items, sort, valueOf) {
  if (!sort.key) return items;
  const getValue = valueOf[sort.key];
  const sign = sort.dir === "asc" ? 1 : -1;
  return [...items].sort((a, b) => {
    const x = getValue(a);
    const y = getValue(b);
    if (x == null && y == null) return 0;
    if (x == null) return 1;
    if (y == null) return -1;
    if (typeof x === "string") return x.localeCompare(y) * sign;
    return (x - y) * sign;
  });
}

// Same column: ascending → descending → not sorted; a new column starts ascending
const nextSort = (old, key) => {
  if (old.key !== key) return { key, dir: "asc" };
  if (old.dir === "asc") return { key, dir: "desc" };
  return { key: null, dir: "asc" };
};

// ---- Export: one line per home, then the portfolio total, with every column of the table ----
// 96.0412 → 96.0, nothing → "" (an empty cell)
const oneDecimal = (value) => (value == null ? "" : Math.round(value * 10) / 10);

// The export's columns, in order: [heading, (line) => value]. line = { name, rating, figures }
// The headings say when each figure is measured, like the table's group notes.
const EXPORT_COLUMNS = [
  ["Care home", (line) => line.name],
  ["CQC rating", (line) => line.rating],
  ["CQC beds", (line) => line.figures.cqc_bed_count],
  ["Avg occupied", (line) => oneDecimal(line.figures.occupancy)],
  ["Occupancy %", (line) => oneDecimal(line.figures.occupancy_rate)],
  ["Available beds", (line) => oneDecimal(line.figures.available_beds)],
  ["Budgeted occ.", (line) => line.figures.beds_budget],
  ["Budget variance %", (line) => oneDecimal(line.figures.budget_variance)],
  ["Admissions", (line) => line.figures.new_admission],
  ["Discharges", (line) => line.figures.recent_discharge],
  ["Net change", (line) => line.figures.net_movement],
  ["Deaths", (line) => line.figures.recent_deaths],
  ["Hospital admission (current)", (line) => line.figures.hospital_admission],
  ["All suspended (current)", (line) => line.figures.suspended_profiles],
];

// A count cell: zero is shown faded, so the numbers that matter stand out
function Count({ value, className = "" }) {
  return <td className={`num ${className} ${value ? "" : "occ-zero"}`}>{niceNumber(value)}</td>;
}

// Occupancy %: the number, coloured by its RAG band (green / amber / red)
function RateCell({ value }) {
  return (
    <td className="num">
      <span className={`occ-rate occ-rate--${rateBand(value)}`}>{nicePercent(value)}</span>
    </td>
  );
}

// Budget variance: a small bar growing from a centre line (right = above budget, left = below), then the points.
// Green when the budget is met, red when below; hover says "Met budget" / "Below budget". "—" when the month has no budget.
const VARIANCE_SCALE = 10;   // a full half-bar = 10 pp; bigger gaps are capped at the end of the bar

function VarianceCell({ value }) {
  const text = niceVariance(value);
  if (text == null) return <td className="num occ-zero">—</td>;
  const met = value >= 0;
  const half = Math.min(Math.abs(value) / VARIANCE_SCALE, 1) * 50;   // % of the track, 0–50
  const barStyle = met ? { left: "50%", width: `${half}%` } : { right: "50%", width: `${half}%` };
  return (
    <td className="num" title={met ? "Met budget" : "Below budget"}>
      <span className={`occ-variance occ-variance--${met ? "met" : "below"}`}>
        <span className="occ-variance__track" aria-hidden="true"><span className="occ-variance__bar" style={barStyle} /></span>
        <span className="occ-variance__value">{text}</span>
      </span>
    </td>
  );
}

// The number cells shared by each home's row and the total row, in the same order as GROUPS
function FigureCells({ figures }) {
  return (
    <>
      {/* Capacity */}
      <td className="num grp">{niceNumber(figures.cqc_bed_count)}</td>
      <td className="num occ-strong">{niceAverage(figures.occupancy)}</td>
      <RateCell value={figures.occupancy_rate} />
      <td className={`num ${figures.available_beds == null ? "occ-zero" : ""} ${figures.available_beds < 0 ? "occ-net--bad" : ""}`}>
        {figures.available_beds == null ? "—" : niceAverage(figures.available_beds)}
      </td>
      <td className={`num ${figures.beds_budget == null ? "occ-zero" : ""}`}>
        {figures.beds_budget == null ? "—" : niceNumber(figures.beds_budget)}
      </td>
      <VarianceCell value={figures.budget_variance} />
      {/* Resident movement */}
      <Count value={figures.new_admission} className="grp" />
      <Count value={figures.recent_discharge} />
      <td className={`num occ-strong occ-net--${netBand(figures.net_movement)}`}>{signedNumber(figures.net_movement)}</td>
      {/* Deaths */}
      <Count value={figures.recent_deaths} className="grp" />
      {/* Suspension (current) */}
      <Count value={figures.hospital_admission} className="grp" />
      <Count value={figures.suspended_profiles} className="occ-strong" />
    </>
  );
}

export default function HomeKpiTable({ month, onMonthChange, result }) {
  const year = month.slice(0, 4);
  const monthNumber = month.slice(5, 7);

  const [sort, setSort] = useState({ key: null, dir: "asc" });   // the column the homes are sorted by
  const onSort = (key) => setSort((old) => nextSort(old, key));
  // The homes in the picked order; the portfolio total stays underneath, unsorted
  const homes = useMemo(() => sortItems(result.data || [], sort, SORT_VALUES), [result.data, sort]);

  const onMonth = (value) => onMonthChange(`${year}-${value}`);

  // A new year: keep the same month, unless it would be in the future (then use this month)
  const onYear = (value) => {
    const wanted = `${value}-${monthNumber}`;
    onMonthChange(wanted > thisMonth() ? thisMonth() : wanted);   // "YYYY-MM" text sorts like a date
  };

  // Saves the month's homes in the order shown (and the portfolio total last) as care-home-summary-2026-10.csv
  const onExport = () => {
    const lines = homes.map((home) => ({
      name: home.care_home_name || home.home_unique_id,
      rating: ratingText(home.cqc_rating),
      figures: home,
    }));
    if (result.total) lines.push({ name: "Portfolio total", rating: "", figures: result.total });
    downloadCsv(`care-home-summary-${month}.csv`, EXPORT_COLUMNS, lines);
  };

  let content;
  if (result.loading) content = <p className="occ-none">Loading care home summary…</p>;
  else if (result.error) content = <p className="occ-none">Could not load the care home summary ({result.error}).</p>;
  else if (result.data.length === 0) content = <p className="occ-none">No care homes to show.</p>;
  else content = (
    <div className="occ-table-wrap">
      <table className="occ-table occ-home-table">
        {/* column widths: the name and rating, a wider occupancy column (bar + %), then equal number columns */}
        <colgroup>
          <col className="occ-col-home" />
          <col className="occ-col-rating" />
          {COLUMNS.map(([key]) => <col key={key} className={`occ-col-${key}`} />)}
        </colgroup>
        <thead>
          <tr className="occ-group-row">
            <th colSpan={2}>
              <span className="occ-grp__title">Care home</span>
              <span className="occ-grp__note">Latest CQC report</span>
            </th>
            {GROUPS.map((group) => (
              <th key={group.title} colSpan={group.columns.length} className="grp">
                <span className="occ-grp__title">{group.title}</span>
                <span className={`occ-grp__note ${group.live ? "occ-grp__note--live" : ""}`}>{group.note}</span>
              </th>
            ))}
          </tr>
          <tr className="occ-sub-row">
            <SortHeader label="Name" sortKey="name" sort={sort} onSort={onSort} />
            <SortHeader label="CQC rating" sortKey="rating" sort={sort} onSort={onSort} />
            {GROUPS.flatMap((group) => group.columns.map(([key, title, help], index) => (
              <SortHeader key={key} label={title} sortKey={key} sort={sort} onSort={onSort}
                className={`num ${index === 0 ? "grp" : ""}`} help={help} />
            )))}
          </tr>
        </thead>
        <tbody>
          {homes.map((home) => (
            <tr key={home.home_unique_id}>
              <td className="occ-name">{home.care_home_name || home.home_unique_id}</td>
              <td>
                <span className={`occ-rating occ-rating--${ratingClass(home.cqc_rating)}`}>
                  <span className="occ-rating__dot" aria-hidden="true" />
                  {ratingText(home.cqc_rating)}
                </span>
              </td>
              <FigureCells figures={home} />
            </tr>
          ))}
        </tbody>
        {result.total && (
          <tfoot>
            <tr>
              <td>Portfolio total</td>
              <td className="occ-foot-note">{result.data.length} {result.data.length === 1 ? "home" : "homes"}</td>
              <FigureCells figures={result.total} />
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );

  return (
    <section className="occ-card occ-list occ-summary" aria-label="Care home summary">
      <div className="occ-list__head">
        <div>
          <h2 className="occ-title"><Building2 size={16} aria-hidden="true" /> Care home summary</h2>
          <p>{monthTitle(month)} · average daily occupancy, movement and deaths within the month, and who is suspended now</p>
        </div>
        <div className="occ-head-actions">
          <button type="button" className="occ-export" data-track="export_home_kpis" onClick={onExport}
            disabled={result.loading || Boolean(result.error) || !result.data?.length}
            title={`Download the ${monthTitle(month)} summary as a CSV file (opens in Excel)`}>
            <Download size={14} strokeWidth={2.25} aria-hidden="true" />Export
          </button>
        </div>
      </div>

      {/* The month and year bar, on top of the list */}
      <div className="occ-list__filters">
        <div className="occ-filter dd-host">
          <span className="occ-filter__label">Month</span>
          <Dropdown className="pill" label="Month" value={monthNumber} options={monthOptions(Number(year))} onChange={onMonth} />
        </div>
        <div className="occ-filter dd-host">
          <span className="occ-filter__label">Year</span>
          <Dropdown className="pill" label="Year" value={year} options={yearOptions()} onChange={onYear} />
        </div>

        {/* what the occupancy colours mean */}
        <div className="occ-legend" aria-label="Occupancy colours">
          <span className="occ-legend__item occ-rate--good"><i /> 95% and above</span>
          <span className="occ-legend__item occ-rate--warn"><i /> 90–94.9%</span>
          <span className="occ-legend__item occ-rate--bad"><i /> Below 90%</span>
        </div>
      </div>

      {content}
    </section>
  );
}
