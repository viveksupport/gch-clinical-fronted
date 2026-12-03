// InfectionTable.jsx
// The list of infections on the Infection Register page: every infection open at some point in the period.
// Same look as the wound list (the .wd- classes in Wounds.css) and the same kind of filters:
// Status (All / Open / Cleared), Movement (All / New / Cleared in period), Infection type and Source
// (All / Home-acquired / On admission), each with how many rows it would show, a search box and pages of PAGE_SIZE rows.
//
// Props:
//   infections = the period's infections (straight from the API's data)

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Home, LogIn, Search, ShieldAlert } from "lucide-react";
import Dropdown from "../other/Dropdown";
import { antibioticsText, courseDays, daysFromToday, fullName, initials, niceDate, niceDays, reviewNote } from "./infectionFields";
import "../../css/FilterBar.css";   // the Dropdown's look (its rules also apply under .dd-host)

const PAGE_SIZE = 50;

// An infection open 14 days or more is slow to clear, so its duration is highlighted
const SLOW_TO_CLEAR_DAYS = 14;

// The status choices: [value, text]. "open" = is_open true now.
const STATUS_CHOICES = [["all", "All"], ["open", "Open"], ["cleared", "Cleared"]];

// The movement choices: [value, text], the same rules as the New / Cleared cards:
//   "new"     = is_new (started inside the period)
//   "cleared" = is_cleared_in_period (cleared inside the period)
const MOVEMENT_CHOICES = [["all", "All"], ["new", "New in period"], ["cleared", "Cleared in period"]];

// The acquired choices: [value, text]. "home" = caught in the home, "admission" = came in with it.
const ACQUIRED_CHOICES = [["all", "All"], ["home", "Home-acquired"], ["admission", "On admission"]];

// The text a row is searched by
function searchText(row) {
  return [row.care_home_name, fullName(row), row.infection_type, row.description]
    .filter(Boolean).join(" ").toLowerCase();
}

// "Open (12)"; "All" keeps no count
function withCount(choices, counts) {
  return choices.map(([value, text]) => [value, value === "all" ? text : `${text} (${(counts[value] ?? 0).toLocaleString()})`]);
}

// ---- Small cells ----

// Antibiotics: the course dates, and under them its length and whether it ran during the period
function Antibiotics({ infection }) {
  const text = antibioticsText(infection);
  if (!text) return <span className="wd-muted">—</span>;
  const days = courseDays(infection);
  const active = infection.on_antibiotics_in_period;
  return (
    <span className="in-course">
      <span className="in-course__dates">{text}</span>
      <span className="in-course__meta">
        <i className={active ? "is-active" : undefined} aria-hidden="true" />
        {days ? `${days}-day course · ` : "Ongoing · "}{active ? "In period" : "Outside period"}
      </span>
    </span>
  );
}

// Source: where the infection was caught. Home-acquired is the one the home answers for, so it carries the colour.
function Source({ infection }) {
  if (infection.acquired_on_admission) {
    return <span className="in-source"><LogIn size={13} strokeWidth={2} aria-hidden="true" />On admission</span>;
  }
  return <span className="in-source in-source--home"><Home size={13} strokeWidth={2} aria-hidden="true" />Home-acquired</span>;
}

// Days to clear (or days so far while open); slow infections (14+ days) in amber
function Duration({ infection }) {
  const slow = infection.days_to_clear >= SLOW_TO_CLEAR_DAYS;
  return (
    <span className={`wd-days${slow ? " wd-days--long" : ""}`} title={infection.is_open ? "Days so far" : "Days to clear"}>
      {niceDays(infection.days_to_clear)}
      {infection.is_open && <span className="wd-sub">so far</span>}
    </span>
  );
}

// Next review: the date, with "In 3 days" / "2 days overdue" under it. Cleared infections need no review, so "—".
function NextReview({ infection }) {
  if (!infection.is_open || !infection.next_review_date) return <span className="wd-muted">—</span>;
  const days = daysFromToday(infection.next_review_date);
  const tone = infection.is_overdue_review ? "late" : days <= 7 ? "soon" : "ok";
  return (
    <span className={`wd-review wd-review--${tone}`}>
      <span className="wd-main">{niceDate(infection.next_review_date)}</span>
      <span className="wd-sub">{reviewNote(days)}</span>
    </span>
  );
}

export default function InfectionTable({ infections }) {
  const [status, setStatus] = useState("all");
  const [movement, setMovement] = useState("all");
  const [infectionType, setInfectionType] = useState("all");
  const [acquired, setAcquired] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);

  const rows = useMemo(() => infections.map((infection) => ({ infection, text: searchText(infection) })), [infections]);

  const statusOptions = useMemo(() => {
    const open = rows.filter((row) => row.infection.is_open).length;
    return withCount(STATUS_CHOICES, { open, cleared: rows.length - open });
  }, [rows]);

  const movementOptions = useMemo(() => withCount(MOVEMENT_CHOICES, {
    new: rows.filter((row) => row.infection.is_new).length,
    cleared: rows.filter((row) => row.infection.is_cleared_in_period).length,
  }), [rows]);

  const acquiredOptions = useMemo(() => {
    const admission = rows.filter((row) => row.infection.acquired_on_admission).length;
    return withCount(ACQUIRED_CHOICES, { admission, home: rows.length - admission });
  }, [rows]);

  // The infection types in this period's data, A–Z, each with its count
  const typeOptions = useMemo(() => {
    const counts = {};
    rows.forEach((row) => {
      const type = row.infection.infection_type || "Unknown";
      counts[type] = (counts[type] ?? 0) + 1;
    });
    const types = Object.keys(counts).sort();
    return withCount([["all", "All"], ...types.map((type) => [type, type])], counts);
  }, [rows]);

  const byStatus = status === "all" ? rows : rows.filter((row) => Boolean(row.infection.is_open) === (status === "open"));
  const byMovement = movement === "all" ? byStatus
    : byStatus.filter((row) => (movement === "new" ? row.infection.is_new : row.infection.is_cleared_in_period));
  const byType = infectionType === "all" ? byMovement
    : byMovement.filter((row) => (row.infection.infection_type || "Unknown") === infectionType);
  const byAcquired = acquired === "all" ? byType
    : byType.filter((row) => Boolean(row.infection.acquired_on_admission) === (acquired === "admission"));
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matching = words.length ? byAcquired.filter((row) => words.every((word) => row.text.includes(word))) : byAcquired;

  const pageCount = Math.max(1, Math.ceil(matching.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);   // the list got shorter: stay in range
  const shown = matching.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);

  const onSearch = (event) => { setSearch(event.target.value); setPage(0); };
  const onStatus = (value) => { setStatus(value); setPage(0); };
  const onMovement = (value) => { setMovement(value); setPage(0); };
  const onType = (value) => { setInfectionType(value); setPage(0); };
  const onAcquired = (value) => { setAcquired(value); setPage(0); };

  return (
    <section className="occ-card occ-list" aria-label="Infections">
      <div className="occ-list__head">
        <div>
          <h2>Infections</h2>
          <p>{matching.length.toLocaleString()} {matching.length === 1 ? "infection" : "infections"} in the period</p>
        </div>
        <label className="occ-search">
          <Search size={15} aria-hidden="true" />
          <input type="search" value={search} onChange={onSearch} placeholder="Search resident, home, infection…" aria-label="Search infections" />
        </label>
      </div>

      <div className="occ-list__filters">
        <div className="occ-filter dd-host">
          <span className="occ-filter__label">Status</span>
          <Dropdown className="pill" label="Status" value={status} active={status !== "all"}
            options={statusOptions} onChange={onStatus} />
        </div>
        <div className="occ-filter dd-host">
          <span className="occ-filter__label">Movement</span>
          <Dropdown className="pill" label="Movement" value={movement} active={movement !== "all"}
            options={movementOptions} onChange={onMovement} />
        </div>
        <div className="occ-filter occ-filter--wide dd-host">
          <span className="occ-filter__label">Infection type</span>
          <Dropdown className="pill" label="Infection type" value={infectionType} active={infectionType !== "all"}
            options={typeOptions} onChange={onType} />
        </div>
        <div className="occ-filter dd-host">
          <span className="occ-filter__label">Source</span>
          <Dropdown className="pill" label="Source" value={acquired} active={acquired !== "all"}
            options={acquiredOptions} onChange={onAcquired} />
        </div>
      </div>

      <div className="occ-table-wrap wd-table-wrap">
        <table className="occ-table wd-table in-table">
          <thead>
            {/* Group headings over the columns: the infection, its care, then its dates */}
            <tr className="wd-groups">
              <th aria-hidden="true"></th>
              <th colSpan={4} className="wd-group">Infection</th>
              <th colSpan={3} className="wd-group wd-group--next">Care</th>
              <th colSpan={4} className="wd-group wd-group--next">Timeline</th>
            </tr>
            <tr>
              <th className="occ-left wd-sticky">Resident</th>
              <th className="occ-left">Infection type</th>
              <th className="occ-left">Description</th>
              <th>Status</th>
              <th>New</th>
              <th className="wd-next">Source</th>
              <th>Barrier nursing</th>
              <th>Antibiotics</th>
              <th className="wd-next">Duration</th>
              <th>Started</th>
              <th>Cleared</th>
              <th>Next review</th>
            </tr>
          </thead>
          <tbody>
            {shown.map(({ infection }) => (
              <tr key={infection.care_plan_id}>
                {/* Resident: initials, name, and their care home underneath */}
                <td className="occ-left wd-sticky">
                  <div className="wd-person">
                    <span className="wd-avatar" aria-hidden="true">{initials(infection)}</span>
                    <span>
                      <span className="wd-main">{fullName(infection)}</span>
                      <span className="wd-sub">{infection.care_home_name || "—"}</span>
                    </span>
                  </div>
                </td>
                <td className="occ-left"><span className="wd-main">{infection.infection_type || "—"}</span></td>
                <td className="occ-left"><span className="wd-desc" title={infection.description || undefined}>{infection.description || "—"}</span></td>
                <td>
                  <span className={`wd-status wd-status--${infection.is_open ? "open" : "closed"}`}>
                    <i aria-hidden="true" />{infection.is_open ? "Open" : "Cleared"}
                  </span>
                </td>
                <td>{infection.is_new ? <span className="wd-new">Yes</span> : <span className="wd-muted">No</span>}</td>
                <td className="wd-next">
                  <Source infection={infection} />
                </td>
                <td>
                  {infection.needs_barrier_nursing
                    ? <span className="in-barrier"><ShieldAlert size={12} strokeWidth={2.25} aria-hidden="true" />Isolation</span>
                    : <span className="wd-muted">—</span>}
                </td>
                <td><Antibiotics infection={infection} /></td>
                <td className="wd-next"><Duration infection={infection} /></td>
                <td>{niceDate(infection.date_started)}</td>
                <td>{infection.date_cleared ? niceDate(infection.date_cleared) : <span className="wd-muted">—</span>}</td>
                <td><NextReview infection={infection} /></td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr><td colSpan={12} className="occ-none">No infections match.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {pageCount > 1 && (
        <div className="occ-pager">
          <span>
            {(currentPage * PAGE_SIZE + 1).toLocaleString()}–{Math.min((currentPage + 1) * PAGE_SIZE, matching.length).toLocaleString()} of {matching.length.toLocaleString()}
          </span>
          <button type="button" onClick={() => setPage(currentPage - 1)} disabled={currentPage === 0} aria-label="Previous page"><ChevronLeft size={16} /></button>
          <span>Page {currentPage + 1} of {pageCount}</span>
          <button type="button" onClick={() => setPage(currentPage + 1)} disabled={currentPage >= pageCount - 1} aria-label="Next page"><ChevronRight size={16} /></button>
        </div>
      )}
    </section>
  );
}
