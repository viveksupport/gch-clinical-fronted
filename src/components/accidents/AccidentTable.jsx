// AccidentTable.jsx
// The list of accidents on the Accidents page: every accident logged in the period.
// Same look as the infection list (the .occ- / .wd- classes in Occupancy.css and Wounds.css) and the same kind of filters:
// Injury, Fall type, Location, Behaviour and Shift, each with how many rows it would show, a search box and pages of PAGE_SIZE rows.
// Behaviour is a list per accident (behaviour_type, e.g. ["confused", "agitated"]): it shows as small tags, and its
// filter keeps the accidents that include the picked behaviour (or "None recorded" for an empty list).
// Emergency call: 999 or 111. A note that mentions both numbers ("111 advised 999") counts under both.
// Click a column heading to sort by it (first click: A–Z / lowest first, second: Z–A / highest first,
// third: back to the API's order); empty values always go last.
// Click a row to open AccidentDrawer: every detail of that accident in a panel on the right.
// Export (right of the search box) saves the rows the filters, search and sort show, every page, as a .csv file for Excel.
//
// Props:
//   accidents = the period's accidents (straight from the API's data)
//   resident  = { user_id, name, at } picked in Repeat fallers, or null. Each new pick puts the name in the search box
//               (so the list shows that resident's accidents); null empties the box. Typing something else in the box
//               calls onClearResident, so Repeat fallers stops highlighting the name.

import { useCallback, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Download, Search, Siren } from "lucide-react";
import Dropdown from "../other/Dropdown";
import AccidentDrawer from "./AccidentDrawer";
import { INJURY_ORDER, downloadCsv, fullName, initials, niceDate, niceLabel, niceTime, todayText } from "./accidentFields";
import "../../css/FilterBar.css";   // the Dropdown's look (its rules also apply under .dd-host)

const PAGE_SIZE = 50;

// The value each column sorts by (text in lower case, dates as time numbers, yes / no as 1 / 0; null = empty)
const time = (value) => (value ? new Date(value).getTime() : null);
const yesNo = (value) => (value === null || value === undefined ? null : value ? 1 : 0);
const lower = (value) => (value ? String(value).toLowerCase() : null);
const SORT_VALUES = {
  resident: (a) => fullName(a).toLowerCase(),
  nature: (a) => lower(a.nature),
  fall_type: (a) => lower(a.fall_type),
  behaviour: (a) => (a.behaviour_type?.length ? behaviourText(a.behaviour_type).toLowerCase() : null),
  location: (a) => lower(a.accident_location),
  injury: (a) => (a.injury ? INJURY_ORDER.indexOf(a.injury) : null),   // worst first when ascending
  head_strike: (a) => yesNo(a.head_strike),
  emergency_call: (a) => lower(a.emergency_call),
  hospital: (a) => yesNo(a.hospital_transfer),
  obs: (a) => yesNo(a.obs_taken),
  pain: (a) => yesNo(a.pain_reported),
  prn: (a) => yesNo(a.prn_given),
  mobility: (a) => lower(a.mobility_after),
  nurse: (a) => yesNo(a.nurse_informed),
  gp: (a) => yesNo(a.gp_informed),
  family: (a) => yesNo(a.family_informed),
  logged: (a) => time(a.date_logged),
  fall_time: (a) => a.fall_time || null,
  shift: (a) => lower(a.shift_type),
  worker: (a) => lower(a.worker_name),
};

// Sorts the rows by sort = { key, dir: "asc" | "desc" }; empty values last whichever way; no key = as they are
function sortRows(rows, sort) {
  if (!sort.key) return rows;
  const valueOf = SORT_VALUES[sort.key];
  const sign = sort.dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const x = valueOf(a.accident);
    const y = valueOf(b.accident);
    if (x === null && y === null) return 0;
    if (x === null) return 1;
    if (y === null) return -1;
    if (typeof x === "string") return x.localeCompare(y) * sign;
    return (x - y) * sign;
  });
}

// A column heading that sorts: the label and an arrow (↕ not sorted, ↑ lowest first, ↓ highest first)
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

// The export's columns, in order: [heading, (accident) => value]. Same values as the list, plus the full note.
const label = (value) => (value ? niceLabel(value) : "");   // "dining_room" -> "Dining room", empty -> ""
const EXPORT_COLUMNS = [
  ["Resident", (a) => fullName(a)],
  ["Home", (a) => a.care_home_name],
  ["Nature", (a) => a.nature],
  ["Fall type", (a) => label(a.fall_type)],
  ["Location", (a) => label(a.accident_location)],
  ["Injury", (a) => label(a.injury)],
  ["Head strike", (a) => a.head_strike],
  ["Behaviour", (a) => behaviourText(a.behaviour_type)],
  ["Emergency call", (a) => a.emergency_call],
  ["Hospital", (a) => a.hospital_transfer],
  ["Obs taken", (a) => a.obs_taken],
  ["Pain", (a) => a.pain_reported],
  ["PRN given", (a) => a.prn_given],
  ["Mobility after", (a) => label(a.mobility_after)],
  ["Nurse informed", (a) => a.nurse_informed],
  ["GP informed", (a) => a.gp_informed],
  ["Family informed", (a) => a.family_informed],
  ["Logged date", (a) => (a.date_logged ? niceDate(a.date_logged) : "")],
  ["Logged time", (a) => niceTime(a.date_logged)],
  ["Fall time", (a) => a.fall_time],
  ["Shift", (a) => label(a.shift_type)],
  ["Logged by", (a) => a.worker_name],
  ["Description", (a) => a.description],
];

// The behaviours as one text: ["confused", "agitated"] -> "Confused, Agitated"; [] / null -> ""
function behaviourText(list) {
  return (list ?? []).map((value) => niceLabel(value)).join(", ");
}

// The text a row is searched by
function searchText(row) {
  return [row.care_home_name, fullName(row), row.nature, row.accident_location, behaviourText(row.behaviour_type),
    row.worker_name, row.description]
    .filter(Boolean).join(" ").toLowerCase();
}

// The Behaviour filter's choices: "All", every behaviour in the data (most common first), then "None recorded".
// An accident with two behaviours counts in both.
function behaviourChoices(rows) {
  const counts = {};
  rows.forEach(({ accident }) => {
    const list = accident.behaviour_type?.length ? accident.behaviour_type : ["none"];
    list.forEach((value) => { counts[value] = (counts[value] ?? 0) + 1; });
  });
  const values = Object.keys(counts).filter((v) => v !== "none")
    .sort((a, b) => counts[b] - counts[a] || a.localeCompare(b));
  if (counts.none) values.push("none");
  return withCount([["all", "All"], ...values.map((v) => [v, v === "none" ? "None recorded" : niceLabel(v)])], counts);
}

// The Emergency call filter's choices: "All", "999 call", "111 call", each with its count.
// emergency_call holds "999", "111" or both (e.g. "999, 111"), so a call is matched by the number it includes.
const CALLS = ["999", "111"];
const callsOf = (accident) => CALLS.filter((number) => (accident.emergency_call ?? "").includes(number));

function callChoices(rows) {
  const counts = {};
  rows.forEach(({ accident }) => {
    callsOf(accident).forEach((value) => { counts[value] = (counts[value] ?? 0) + 1; });
  });
  const values = CALLS.filter((value) => counts[value]);   // only the ones in the data, 999 first
  return withCount([["all", "All"], ...values.map((v) => [v, `${v} call`])], counts);
}

// Small tags for the behaviours, — when none
function Behaviours({ list }) {
  if (!list?.length) return <span className="wd-muted">—</span>;
  return <span className="ac-tags">{list.map((value) => <span key={value}>{niceLabel(value)}</span>)}</span>;
}

// "Major (3)"; "All" keeps no count
function withCount(choices, counts) {
  return choices.map(([value, text]) => [value, value === "all" ? text : `${text} (${(counts[value] ?? 0).toLocaleString()})`]);
}

// The choices for one field: "All", then every value in the data (in `order` if given, else A–Z), each with its count
function choicesFor(rows, field, order) {
  const counts = {};
  rows.forEach(({ accident }) => {
    const value = accident[field] || "not_recorded";
    counts[value] = (counts[value] ?? 0) + 1;
  });
  const values = Object.keys(counts).sort((a, b) => {
    if (!order) return a.localeCompare(b);
    const ia = order.indexOf(a), ib = order.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
  return withCount([["all", "All"], ...values.map((value) => [value, niceLabel(value)])], counts);
}

// ---- Small cells ----

// Yes / No / — (null = the note doesn't say). `bad` = a Yes that needs attention (head strike, pain).
function YesNo({ value, bad }) {
  if (value === null || value === undefined) return <span className="wd-muted">—</span>;
  if (!value) return <span className="ac-yn ac-yn--no">No</span>;
  return <span className={`ac-yn ${bad ? "ac-yn--bad" : "ac-yn--yes"}`}>Yes</span>;
}

// Injury: a coloured pill, worst = red. (The whole row opens the details panel.)
function Injury({ value }) {
  const injury = value || "unknown";
  return (
    <span className={`wd-status ac-injury--${injury}`} title={niceLabel(injury)}>
      <i aria-hidden="true" />{niceLabel(injury)}
    </span>
  );
}

// Emergency call: 999 / 111 with a siren, — when none
function EmergencyCall({ value }) {
  if (!value) return <span className="wd-muted">—</span>;
  return (
    <span className={`ac-call ac-call--${value}`}>
      <Siren size={12} strokeWidth={2.25} aria-hidden="true" />{value}
    </span>
  );
}

export default function AccidentTable({ accidents, resident, onClearResident }) {
  const [injury, setInjury] = useState("all");
  const [fallType, setFallType] = useState("all");
  const [location, setLocation] = useState("all");
  const [shift, setShift] = useState("all");
  const [behaviour, setBehaviour] = useState("all");
  const [call, setCall] = useState("all");   // emergency call: "all" / "999" / "111"
  const [sort, setSort] = useState({ key: null, dir: "asc" });   // the column the list is sorted by
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState(null);   // the accident shown in the side panel (null = closed)

  // A new pick in Repeat fallers: put the name in the search box and go to page 1. When the pick is cleared
  // (same name clicked again, or Reset), empty the box, but only if it still holds that name: when the pick was
  // cleared because the user typed something else, what they typed stays.
  // This sets state while rendering when the prop changes (React's "adjust state when a prop changes" pattern),
  // so there is no extra render with the old search, as there would be with useEffect.
  const [lastPick, setLastPick] = useState(resident);
  if (resident !== lastPick) {
    setLastPick(resident);
    if (resident) setSearch(resident.name);
    else if (lastPick && search === lastPick.name) setSearch("");
    setPage(0);
  }

  const rows = useMemo(() => accidents.map((accident) => ({ accident, text: searchText(accident) })), [accidents]);

  const injuryOptions = useMemo(() => choicesFor(rows, "injury", INJURY_ORDER), [rows]);
  const fallTypeOptions = useMemo(() => choicesFor(rows, "fall_type"), [rows]);
  const locationOptions = useMemo(() => choicesFor(rows, "accident_location"), [rows]);
  const shiftOptions = useMemo(() => choicesFor(rows, "shift_type", ["morning", "afternoon", "evening", "night"]), [rows]);
  const behaviourOptions = useMemo(() => behaviourChoices(rows), [rows]);
  const callOptions = useMemo(() => callChoices(rows), [rows]);

  // One filter: keep the rows whose field matches the picked value ("all" keeps every row)
  const keep = (list, field, value) =>
    value === "all" ? list : list.filter(({ accident }) => (accident[field] || "not_recorded") === value);

  // Behaviour: keep the accidents whose list includes the picked behaviour ("none" = the ones with an empty list)
  const keepBehaviour = (list) => {
    if (behaviour === "all") return list;
    if (behaviour === "none") return list.filter(({ accident }) => !accident.behaviour_type?.length);
    return list.filter(({ accident }) => accident.behaviour_type?.includes(behaviour));
  };

  // Emergency call: keep the accidents whose call includes the picked number
  const keepCall = (list) => {
    if (call === "all") return list;
    return list.filter(({ accident }) => callsOf(accident).includes(call));
  };

  const filtered = keepCall(keepBehaviour(
    keep(keep(keep(keep(rows, "injury", injury), "fall_type", fallType), "accident_location", location), "shift_type", shift)));
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matching = words.length ? filtered.filter((row) => words.every((word) => row.text.includes(word))) : filtered;

  const sorted = useMemo(() => sortRows(matching, sort), [matching, sort]);

  const pageCount = Math.max(1, Math.ceil(matching.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);   // the list got shorter: stay in range
  const shown = sorted.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);

  const closeDrawer = useCallback(() => setSelected(null), []);

  // Saves what the list shows (filters, search and sort, every page) as accidents-YYYY-MM-DD.csv
  const onExport = () => downloadCsv(`accidents-${todayText()}.csv`, EXPORT_COLUMNS, sorted.map((row) => row.accident));   // the same function every render (the panel's Esc listener uses it)

  // Changing a filter or the search goes back to page 1
  const resetPage = (setter) => (value) => { setter(value); setPage(0); };
  const onSearch = (event) => {
    setSearch(event.target.value);
    setPage(0);
    if (resident && event.target.value !== resident.name) onClearResident?.();   // typed over the picked name
  };
  // Same column: ascending → descending → not sorted; a new column starts ascending
  const onSort = (key) => {
    setSort((old) => {
      if (old.key !== key) return { key, dir: "asc" };
      if (old.dir === "asc") return { key, dir: "desc" };
      return { key: null, dir: "asc" };
    });
    setPage(0);
  };

  return (
    <section className="occ-card occ-list" aria-label="Accidents">
      <div className="occ-list__head">
        <div>
          <h2>Accidents</h2>
          <p>{matching.length.toLocaleString()} {matching.length === 1 ? "accident" : "accidents"} in the period</p>
        </div>
        <div className="ac-head-actions">
          <label className="occ-search">
            <Search size={15} aria-hidden="true" />
            <input type="search" value={search} onChange={onSearch} placeholder="Search resident, home, location, staff…" aria-label="Search accidents" />
          </label>
          <button type="button" className="ac-export" data-track="export_table" onClick={onExport} disabled={matching.length === 0}
            title="Download the accidents shown as a CSV file (opens in Excel)">
            <Download size={14} strokeWidth={2.25} aria-hidden="true" />Export
          </button>
        </div>
      </div>

      <div className="occ-list__filters">
        <div className="occ-filter dd-host">
          <span className="occ-filter__label">Injury</span>
          <Dropdown className="pill" label="Injury" value={injury} active={injury !== "all"}
            options={injuryOptions} onChange={resetPage(setInjury)} />
        </div>
        <div className="occ-filter dd-host">
          <span className="occ-filter__label">Fall type</span>
          <Dropdown className="pill" label="Fall type" value={fallType} active={fallType !== "all"}
            options={fallTypeOptions} onChange={resetPage(setFallType)} />
        </div>
        <div className="occ-filter occ-filter--wide dd-host">
          <span className="occ-filter__label">Location</span>
          <Dropdown className="pill" label="Location" value={location} active={location !== "all"}
            options={locationOptions} onChange={resetPage(setLocation)} />
        </div>
        <div className="occ-filter occ-filter--wide dd-host">
          <span className="occ-filter__label">Behaviour</span>
          <Dropdown className="pill" label="Behaviour" value={behaviour} active={behaviour !== "all"}
            options={behaviourOptions} onChange={resetPage(setBehaviour)} />
        </div>
        <div className="occ-filter dd-host">
          <span className="occ-filter__label">Emergency call</span>
          <Dropdown className="pill" label="Emergency call" value={call} active={call !== "all"}
            options={callOptions} onChange={resetPage(setCall)} />
        </div>
        <div className="occ-filter dd-host">
          <span className="occ-filter__label">Shift</span>
          <Dropdown className="pill" label="Shift" value={shift} active={shift !== "all"}
            options={shiftOptions} onChange={resetPage(setShift)} />
        </div>
      </div>

      <div className="occ-table-wrap wd-table-wrap">
        <table className="occ-table wd-table ac-table">
          <thead>
            {/* Group headings over the columns: the accident, the response, who was told, then when */}
            <tr className="wd-groups">
              <th aria-hidden="true"></th>
              <th colSpan={6} className="wd-group">Accident</th>
              <th colSpan={6} className="wd-group wd-group--next">Response</th>
              <th colSpan={3} className="wd-group wd-group--next">Informed</th>
              <th colSpan={4} className="wd-group wd-group--next">Timeline</th>
            </tr>
            <tr>
              <SortHeader label="Resident" sortKey="resident" sort={sort} onSort={onSort} className="occ-left wd-sticky" />
              <SortHeader label="Nature" sortKey="nature" sort={sort} onSort={onSort} className="occ-left" />
              <SortHeader label="Fall type" sortKey="fall_type" sort={sort} onSort={onSort} />
              <SortHeader label="Location" sortKey="location" sort={sort} onSort={onSort} />
              <SortHeader label="Injury" sortKey="injury" sort={sort} onSort={onSort} />
              <SortHeader label="Head strike" sortKey="head_strike" sort={sort} onSort={onSort} />
              <SortHeader label="Behaviour" sortKey="behaviour" sort={sort} onSort={onSort} className="occ-left" />
              <SortHeader label="Emergency call" sortKey="emergency_call" sort={sort} onSort={onSort} className="wd-next" />
              <SortHeader label="Hospital" sortKey="hospital" sort={sort} onSort={onSort} />
              <SortHeader label="Obs taken" sortKey="obs" sort={sort} onSort={onSort} />
              <SortHeader label="Pain" sortKey="pain" sort={sort} onSort={onSort} />
              <SortHeader label="PRN given" sortKey="prn" sort={sort} onSort={onSort} />
              <SortHeader label="Mobility after" sortKey="mobility" sort={sort} onSort={onSort} />
              <SortHeader label="Nurse" sortKey="nurse" sort={sort} onSort={onSort} className="wd-next" />
              <SortHeader label="GP" sortKey="gp" sort={sort} onSort={onSort} />
              <SortHeader label="Family" sortKey="family" sort={sort} onSort={onSort} />
              <SortHeader label="Logged" sortKey="logged" sort={sort} onSort={onSort} className="wd-next" />
              <SortHeader label="Fall time" sortKey="fall_time" sort={sort} onSort={onSort} />
              <SortHeader label="Shift" sortKey="shift" sort={sort} onSort={onSort} />
              <SortHeader label="Logged by" sortKey="worker" sort={sort} onSort={onSort} className="occ-left" />
            </tr>
          </thead>
          <tbody>
            {shown.map(({ accident }) => (
              <tr key={accident.accident_id} className={`ac-row${selected?.accident_id === accident.accident_id ? " ac-row--open" : ""}`}
                tabIndex={0} role="button" aria-label={`Open record for ${fullName(accident)}`}
                data-track="open_record"
                onClick={() => setSelected(accident)}
                onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setSelected(accident); } }}>
                {/* Resident: initials, name, and their care home underneath */}
                <td className="occ-left wd-sticky">
                  <div className="wd-person">
                    <span className="wd-avatar" aria-hidden="true">{initials(accident)}</span>
                    <span>
                      <span className="wd-main">{fullName(accident)}</span>
                      <span className="wd-sub">{accident.care_home_name || "—"}</span>
                    </span>
                  </div>
                </td>
                {/* Nature, with the full note as a tooltip */}
                <td className="occ-left">
                  <span className="wd-desc" title={accident.description || undefined}>{accident.nature || "—"}</span>
                </td>
                <td>{niceLabel(accident.fall_type)}</td>
                <td>{niceLabel(accident.accident_location)}</td>
                <td><Injury value={accident.injury} /></td>
                <td><YesNo value={accident.head_strike} bad /></td>
                <td className="occ-left"><Behaviours list={accident.behaviour_type} /></td>
                <td className="wd-next"><EmergencyCall value={accident.emergency_call} /></td>
                <td><YesNo value={accident.hospital_transfer} bad /></td>
                <td><YesNo value={accident.obs_taken} /></td>
                <td><YesNo value={accident.pain_reported} bad /></td>
                <td><YesNo value={accident.prn_given} /></td>
                <td>{niceLabel(accident.mobility_after)}</td>
                <td className="wd-next"><YesNo value={accident.nurse_informed} /></td>
                <td><YesNo value={accident.gp_informed} /></td>
                <td><YesNo value={accident.family_informed} /></td>
                <td className="wd-next">
                  <span className="wd-main">{niceDate(accident.date_logged)}</span>
                  <span className="wd-sub">{niceTime(accident.date_logged)}</span>
                </td>
                <td>{accident.fall_time || <span className="wd-muted">—</span>}</td>
                <td>{niceLabel(accident.shift_type)}</td>
                <td className="occ-left">{accident.worker_name || "—"}</td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr><td colSpan={20} className="occ-none">No accidents match.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {pageCount > 1 && (
        <div className="occ-pager">
          <span>
            {(currentPage * PAGE_SIZE + 1).toLocaleString()}–{Math.min((currentPage + 1) * PAGE_SIZE, matching.length).toLocaleString()} of {matching.length.toLocaleString()}
          </span>
          <button type="button" data-track="page_previous" onClick={() => setPage(currentPage - 1)} disabled={currentPage === 0} aria-label="Previous page"><ChevronLeft size={16} /></button>
          <span>Page {currentPage + 1} of {pageCount}</span>
          <button type="button" data-track="page_next" onClick={() => setPage(currentPage + 1)} disabled={currentPage >= pageCount - 1} aria-label="Next page"><ChevronRight size={16} /></button>
        </div>
      )}

      {/* The full details of the clicked accident, in a panel on the right */}
      <AccidentDrawer accident={selected} onClose={closeDrawer} />
    </section>
  );
}
