// IncidentTable.jsx
// The list of incidents on the Incidents page: every incident logged in the period.
// Same look as the accident list (the .occ- / .wd- / .ac- classes in Occupancy.css, Wounds.css and Accidents.css)
// and the same kind of filters: Type, Injury, Location, Emergency call and Shift, each with how many rows it would show,
// a search box and pages of PAGE_SIZE rows.
// Click a column heading to sort by it (first click: A–Z / lowest first, second: Z–A / highest first,
// third: back to the API's order); empty values always go last.
// Click a row to open IncidentDrawer: every detail of that incident in a panel on the right.
// Export (right of the search box) saves the rows the filters, search and sort show, every page, as a .csv file for Excel.
//
// Props:
//   incidents = the period's incidents (straight from the API's data)
//   resident  = { user_id, name, at } picked in Repeat incidents, or null. Each new pick puts the name in the search box
//               (so the list shows that resident's incidents); null empties the box. Typing something else in the box
//               calls onClearResident, so Repeat incidents stops highlighting the name.

import { useCallback, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Download, Search, Siren } from "lucide-react";
import Dropdown from "../other/Dropdown";
import IncidentDrawer from "./IncidentDrawer";
import {
  INJURY_ORDER, downloadCsv, fullName, initials, niceDate, niceInvolved, niceLabel, niceTime, todayText, typeTone,
} from "./incidentFields";
import "../../css/FilterBar.css";   // the Dropdown's look (its rules also apply under .dd-host)

const PAGE_SIZE = 50;

// The value each column sorts by (text in lower case, dates as time numbers, yes / no as 1 / 0; null = empty)
const time = (value) => (value ? new Date(value).getTime() : null);
const yesNo = (value) => (value === null || value === undefined ? null : value ? 1 : 0);
const lower = (value) => (value ? String(value).toLowerCase() : null);
const SORT_VALUES = {
  resident: (i) => fullName(i).toLowerCase(),
  nature: (i) => lower(i.nature),
  type: (i) => lower(i.incident_type),
  location: (i) => lower(i.incident_location),
  involved: (i) => (i.involved?.length ? niceInvolved(i.involved).toLowerCase() : null),
  injury: (i) => (i.injury ? INJURY_ORDER.indexOf(i.injury) : null),   // worst first when ascending
  emergency_call: (i) => lower(i.emergency_call),
  hospital: (i) => yesNo(i.hospital_transfer),
  police: (i) => yesNo(i.police_informed),
  safeguarding: (i) => yesNo(i.safeguarding_raised),
  cqc: (i) => yesNo(i.cqc_notified),
  nurse: (i) => yesNo(i.nurse_informed),
  gp: (i) => yesNo(i.gp_informed),
  family: (i) => yesNo(i.family_informed),
  logged: (i) => time(i.date_logged),
  shift: (i) => lower(i.shift_type),
  worker: (i) => lower(i.worker_name),
};

// Sorts the rows by sort = { key, dir: "asc" | "desc" }; empty values last whichever way; no key = as they are
function sortRows(rows, sort) {
  if (!sort.key) return rows;
  const valueOf = SORT_VALUES[sort.key];
  const sign = sort.dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const x = valueOf(a.incident);
    const y = valueOf(b.incident);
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

// The export's columns, in order: [heading, (incident) => value]. Same values as the list, plus the full note.
const label = (value) => (value ? niceLabel(value) : "");   // "dining_room" -> "Dining room", empty -> ""
const EXPORT_COLUMNS = [
  ["Resident", (i) => fullName(i)],
  ["Home", (i) => i.care_home_name],
  ["Nature", (i) => i.nature],
  ["Type", (i) => i.incident_type],
  ["Location", (i) => label(i.incident_location)],
  ["Involved", (i) => (i.involved?.length ? niceInvolved(i.involved) : "")],
  ["Injury", (i) => label(i.injury)],
  ["Emergency call", (i) => i.emergency_call],
  ["Hospital", (i) => i.hospital_transfer],
  ["Police informed", (i) => i.police_informed],
  ["Safeguarding raised", (i) => i.safeguarding_raised],
  ["CQC notified", (i) => i.cqc_notified],
  ["Nurse informed", (i) => i.nurse_informed],
  ["GP informed", (i) => i.gp_informed],
  ["Family informed", (i) => i.family_informed],
  ["Logged date", (i) => (i.date_logged ? niceDate(i.date_logged) : "")],
  ["Logged time", (i) => niceTime(i.date_logged)],
  ["Shift", (i) => label(i.shift_type)],
  ["Logged by", (i) => i.worker_name],
  ["Description", (i) => i.description],
];

// The text a row is searched by
function searchText(row) {
  return [row.care_home_name, fullName(row), row.nature, row.incident_type, row.incident_location, row.worker_name, row.description]
    .filter(Boolean).join(" ").toLowerCase();
}

// "Major (3)"; "All" keeps no count
function withCount(choices, counts) {
  return choices.map(([value, text]) => [value, value === "all" ? text : `${text} (${(counts[value] ?? 0).toLocaleString()})`]);
}

// The choices for one field: "All", then every value in the data (in `order` if given, else A–Z), each with its count.
// `asIs` keeps the value's own wording (incident types are already "Physical aggression", not "physical_aggression").
function choicesFor(rows, field, order, asIs = false) {
  const counts = {};
  rows.forEach(({ incident }) => {
    const value = incident[field] || "not_recorded";
    counts[value] = (counts[value] ?? 0) + 1;
  });
  const values = Object.keys(counts).sort((a, b) => {
    if (!order) return a.localeCompare(b);
    const ia = order.indexOf(a), ib = order.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
  return withCount([["all", "All"], ...values.map((value) => [value, asIs ? value : niceLabel(value)])], counts);
}

// The Emergency call filter's choices: "All", "999 call", "111 call", each with its count (as on the accident list).
// emergency_call holds "999", "111" or both, so a call is matched by the number it includes: a note that
// mentions both counts under both.
const CALLS = ["999", "111"];
const callsOf = (incident) => CALLS.filter((number) => (incident.emergency_call ?? "").includes(number));

function callChoices(rows) {
  const counts = {};
  rows.forEach(({ incident }) => {
    callsOf(incident).forEach((value) => { counts[value] = (counts[value] ?? 0) + 1; });
  });
  const values = CALLS.filter((value) => counts[value]);   // only the ones in the data, 999 first
  return withCount([["all", "All"], ...values.map((v) => [v, `${v} call`])], counts);
}

// ---- Small cells ----

// Yes / No / — (null = the note doesn't say). `bad` = a Yes that needs attention (hospital, police, safeguarding).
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

// Incident type: a small tag, red / amber / grey by how serious the type is
function IncidentType({ value }) {
  if (!value) return <span className="wd-muted">—</span>;
  return <span className={`ic-type ic-type--${typeTone(value)}`}>{value}</span>;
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

export default function IncidentTable({ incidents, resident, onClearResident }) {
  const [type, setType] = useState("all");
  const [injury, setInjury] = useState("all");
  const [location, setLocation] = useState("all");
  const [shift, setShift] = useState("all");
  const [call, setCall] = useState("all");   // emergency call: "all" / "999" / "111"
  const [sort, setSort] = useState({ key: null, dir: "asc" });   // the column the list is sorted by
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState(null);   // the incident shown in the side panel (null = closed)

  // A new pick in Repeat incidents: put the name in the search box and go to page 1. When the pick is cleared
  // (same name clicked again, or Reset), empty the box, but only if it still holds that name: when the pick was
  // cleared because the user typed something else, what they typed stays.
  // (React's "adjust state when a prop changes" pattern: no extra render with the old search, as useEffect would give.)
  const [lastPick, setLastPick] = useState(resident);
  if (resident !== lastPick) {
    setLastPick(resident);
    if (resident) setSearch(resident.name);
    else if (lastPick && search === lastPick.name) setSearch("");
    setPage(0);
  }

  const rows = useMemo(() => incidents.map((incident) => ({ incident, text: searchText(incident) })), [incidents]);

  const typeOptions = useMemo(() => choicesFor(rows, "incident_type", null, true), [rows]);
  const injuryOptions = useMemo(() => choicesFor(rows, "injury", INJURY_ORDER), [rows]);
  const locationOptions = useMemo(() => choicesFor(rows, "incident_location"), [rows]);
  const shiftOptions = useMemo(() => choicesFor(rows, "shift_type", ["morning", "afternoon", "evening", "night"]), [rows]);
  const callOptions = useMemo(() => callChoices(rows), [rows]);

  // One filter: keep the rows whose field matches the picked value ("all" keeps every row)
  const keep = (list, field, value) =>
    value === "all" ? list : list.filter(({ incident }) => (incident[field] || "not_recorded") === value);

  // Emergency call: keep the incidents whose call includes the picked number
  const keepCall = (list) => (call === "all" ? list : list.filter(({ incident }) => callsOf(incident).includes(call)));

  const filtered = keepCall(
    keep(keep(keep(keep(rows, "incident_type", type), "injury", injury), "incident_location", location), "shift_type", shift));
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matching = words.length ? filtered.filter((row) => words.every((word) => row.text.includes(word))) : filtered;

  const sorted = useMemo(() => sortRows(matching, sort), [matching, sort]);

  const pageCount = Math.max(1, Math.ceil(matching.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);   // the list got shorter: stay in range
  const shown = sorted.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);

  const closeDrawer = useCallback(() => setSelected(null), []);   // the same function every render (the panel's Esc listener uses it)

  // Saves what the list shows (filters, search and sort, every page) as incidents-YYYY-MM-DD.csv
  const onExport = () => downloadCsv(`incidents-${todayText()}.csv`, EXPORT_COLUMNS, sorted.map((row) => row.incident));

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
    <section className="occ-card occ-list" aria-label="Incidents">
      <div className="occ-list__head">
        <div>
          <h2>Incidents</h2>
          <p>{matching.length.toLocaleString()} {matching.length === 1 ? "incident" : "incidents"} in the period</p>
        </div>
        <div className="ac-head-actions">
          <label className="occ-search">
            <Search size={15} aria-hidden="true" />
            <input type="search" value={search} onChange={onSearch} placeholder="Search resident, home, type, location, staff…" aria-label="Search incidents" />
          </label>
          <button type="button" className="ac-export" data-track="export_table" onClick={onExport} disabled={matching.length === 0}
            title="Download the incidents shown as a CSV file (opens in Excel)">
            <Download size={14} strokeWidth={2.25} aria-hidden="true" />Export
          </button>
        </div>
      </div>

      <div className="occ-list__filters">
        <div className="occ-filter occ-filter--wide dd-host">
          <span className="occ-filter__label">Type</span>
          <Dropdown className="pill" label="Type" value={type} active={type !== "all"}
            options={typeOptions} onChange={resetPage(setType)} />
        </div>
        <div className="occ-filter dd-host">
          <span className="occ-filter__label">Injury</span>
          <Dropdown className="pill" label="Injury" value={injury} active={injury !== "all"}
            options={injuryOptions} onChange={resetPage(setInjury)} />
        </div>
        <div className="occ-filter occ-filter--wide dd-host">
          <span className="occ-filter__label">Location</span>
          <Dropdown className="pill" label="Location" value={location} active={location !== "all"}
            options={locationOptions} onChange={resetPage(setLocation)} />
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
        <table className="occ-table wd-table ic-table">
          <thead>
            {/* Group headings over the columns: the incident, the response, escalation, who was told, then when */}
            <tr className="wd-groups">
              <th aria-hidden="true"></th>
              <th colSpan={5} className="wd-group">Incident</th>
              <th colSpan={2} className="wd-group wd-group--next">Response</th>
              <th colSpan={3} className="wd-group wd-group--next">Escalation</th>
              <th colSpan={3} className="wd-group wd-group--next">Informed</th>
              <th colSpan={3} className="wd-group wd-group--next">Timeline</th>
            </tr>
            <tr>
              <SortHeader label="Resident" sortKey="resident" sort={sort} onSort={onSort} className="occ-left wd-sticky" />
              <SortHeader label="Nature" sortKey="nature" sort={sort} onSort={onSort} className="occ-left" />
              <SortHeader label="Type" sortKey="type" sort={sort} onSort={onSort} className="occ-left" />
              <SortHeader label="Location" sortKey="location" sort={sort} onSort={onSort} />
              <SortHeader label="Involved" sortKey="involved" sort={sort} onSort={onSort} />
              <SortHeader label="Injury" sortKey="injury" sort={sort} onSort={onSort} />
              <SortHeader label="Emergency call" sortKey="emergency_call" sort={sort} onSort={onSort} className="wd-next" />
              <SortHeader label="Hospital" sortKey="hospital" sort={sort} onSort={onSort} />
              <SortHeader label="Police" sortKey="police" sort={sort} onSort={onSort} className="wd-next" />
              <SortHeader label="Safeguarding" sortKey="safeguarding" sort={sort} onSort={onSort} />
              <SortHeader label="CQC" sortKey="cqc" sort={sort} onSort={onSort} />
              <SortHeader label="Nurse" sortKey="nurse" sort={sort} onSort={onSort} className="wd-next" />
              <SortHeader label="GP" sortKey="gp" sort={sort} onSort={onSort} />
              <SortHeader label="Family" sortKey="family" sort={sort} onSort={onSort} />
              <SortHeader label="Logged" sortKey="logged" sort={sort} onSort={onSort} className="wd-next" />
              <SortHeader label="Shift" sortKey="shift" sort={sort} onSort={onSort} />
              <SortHeader label="Logged by" sortKey="worker" sort={sort} onSort={onSort} className="occ-left" />
            </tr>
          </thead>
          <tbody>
            {shown.map(({ incident }) => (
              <tr key={incident.incident_id} className={`ac-row${selected?.incident_id === incident.incident_id ? " ac-row--open" : ""}`}
                tabIndex={0} role="button" aria-label={`Open record for ${fullName(incident)}`}
                data-track="open_record"
                onClick={() => setSelected(incident)}
                onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setSelected(incident); } }}>
                {/* Resident: initials, name, and their care home underneath */}
                <td className="occ-left wd-sticky">
                  <div className="wd-person">
                    <span className="wd-avatar" aria-hidden="true">{initials(incident)}</span>
                    <span>
                      <span className="wd-main">{fullName(incident)}</span>
                      <span className="wd-sub">{incident.care_home_name || "—"}</span>
                    </span>
                  </div>
                </td>
                {/* Nature, with the full note as a tooltip */}
                <td className="occ-left">
                  <span className="wd-desc" title={incident.description || undefined}>{incident.nature || "—"}</span>
                </td>
                <td className="occ-left"><IncidentType value={incident.incident_type} /></td>
                <td>{niceLabel(incident.incident_location)}</td>
                <td>{incident.involved?.length ? niceInvolved(incident.involved) : <span className="wd-muted">—</span>}</td>
                <td><Injury value={incident.injury} /></td>
                <td className="wd-next"><EmergencyCall value={incident.emergency_call} /></td>
                <td><YesNo value={incident.hospital_transfer} bad /></td>
                <td className="wd-next"><YesNo value={incident.police_informed} bad /></td>
                <td><YesNo value={incident.safeguarding_raised} bad /></td>
                <td><YesNo value={incident.cqc_notified} /></td>
                <td className="wd-next"><YesNo value={incident.nurse_informed} /></td>
                <td><YesNo value={incident.gp_informed} /></td>
                <td><YesNo value={incident.family_informed} /></td>
                <td className="wd-next">
                  <span className="wd-main">{niceDate(incident.date_logged)}</span>
                  <span className="wd-sub">{niceTime(incident.date_logged)}</span>
                </td>
                <td>{niceLabel(incident.shift_type)}</td>
                <td className="occ-left">{incident.worker_name || "—"}</td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr><td colSpan={17} className="occ-none">No incidents match.</td></tr>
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

      {/* The full details of the clicked incident, in a panel on the right */}
      <IncidentDrawer incident={selected} onClose={closeDrawer} />
    </section>
  );
}
