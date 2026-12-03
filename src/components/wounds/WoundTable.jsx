// WoundTable.jsx
// The list of wounds on the Wound Summary page: every wound open at some point in the period.
// Filters like the Service users list: Status (All / Open / Closed), Movement (All / New / Closed in period)
// and Wound type, each with how many rows it would show, a search box and pages of PAGE_SIZE rows.
//
// Props:
//   wounds = the period's wounds (straight from the API's data)

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Minus, Search, TrendingDown, TrendingUp } from "lucide-react";
import Dropdown from "../other/Dropdown";
import { daysFromToday, fullName, initials, niceDate, niceDuration, progressionTone, reviewNote, waterlowBand } from "./woundFields";
import "../../css/FilterBar.css";   // the Dropdown's look (its rules also apply under .dd-host)

const PAGE_SIZE = 50;

// The status choices: [value, text]. "open" = is_open true now.
const STATUS_CHOICES = [["all", "All"], ["open", "Open"], ["closed", "Closed"]];

// The movement choices: [value, text], the same rules as the New / Closed cards:
//   "new"    = is_new (recorded inside the period)
//   "closed" = is_closed_in_period (closed inside the period)
const MOVEMENT_CHOICES = [["all", "All"], ["new", "New in period"], ["closed", "Closed in period"]];

// The text a row is searched by
function searchText(row) {
  return [row.care_home_name, fullName(row), row.wound_type, row.category, row.description, row.wound_progression]
    .filter(Boolean).join(" ").toLowerCase();
}

// "Open (12)"; "All" keeps no count
function withCount(choices, counts) {
  return choices.map(([value, text]) => [value, value === "all" ? text : `${text} (${(counts[value] ?? 0).toLocaleString()})`]);
}

// A wound open 12 weeks or more is long-standing (a chronic wound), so its duration is highlighted
const LONG_STANDING_DAYS = 84;

// ---- Small cells ----

// Progression with an arrow: up = improved / healing, down = deteriorated, a dash for anything else
function Progression({ value }) {
  if (!value) return <span className="wd-muted">—</span>;
  const tone = progressionTone(value);
  const Arrow = tone === "good" ? TrendingUp : tone === "bad" ? TrendingDown : Minus;
  return (
    <span className={`wd-prog wd-prog--${tone}`}>
      <Arrow size={13} strokeWidth={2.25} aria-hidden="true" />{value}
    </span>
  );
}

// Waterlow: the score, its risk band, and a four-step meter (not at risk → very high risk)
function Waterlow({ score }) {
  const band = waterlowBand(score);
  if (!band) return <span className="wd-muted">Not assessed</span>;
  return (
    <span className={`wd-risk wd-risk--${band.tone}`} title={`Waterlow ${score}: ${band.label}`}>
      <b>{score}</b>
      <span className="wd-risk__text">
        {band.label}
        <span className="wd-meter" aria-hidden="true">
          {[1, 2, 3, 4].map((step) => <i key={step} className={step <= band.level ? "on" : undefined} />)}
        </span>
      </span>
    </span>
  );
}

// Duration in days; long-standing wounds (12+ weeks) in amber
function Duration({ days }) {
  const long = days >= LONG_STANDING_DAYS;
  return (
    <span className={`wd-days${long ? " wd-days--long" : ""}`} title={long ? "Open 12 weeks or more" : undefined}>
      {niceDuration(days)}
    </span>
  );
}

// Next review: the date, with "In 3 days" / "2 days overdue" under it. Closed wounds need no review, so "—".
function NextReview({ wound }) {
  if (!wound.is_open || !wound.next_review_date) return <span className="wd-muted">—</span>;
  const days = daysFromToday(wound.next_review_date);
  const tone = wound.is_overdue_review ? "late" : days <= 7 ? "soon" : "ok";
  return (
    <span className={`wd-review wd-review--${tone}`}>
      <span className="wd-main">{niceDate(wound.next_review_date)}</span>
      <span className="wd-sub">{reviewNote(days)}</span>
    </span>
  );
}

export default function WoundTable({ wounds }) {
  const [status, setStatus] = useState("all");
  const [movement, setMovement] = useState("all");
  const [woundType, setWoundType] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);

  const rows = useMemo(() => wounds.map((wound) => ({ wound, text: searchText(wound) })), [wounds]);

  const statusOptions = useMemo(() => {
    const open = rows.filter((row) => row.wound.is_open).length;
    return withCount(STATUS_CHOICES, { open, closed: rows.length - open });
  }, [rows]);

  const movementOptions = useMemo(() => withCount(MOVEMENT_CHOICES, {
    new: rows.filter((row) => row.wound.is_new).length,
    closed: rows.filter((row) => row.wound.is_closed_in_period).length,
  }), [rows]);

  // The wound types in this period's data, A–Z, each with its count
  const typeOptions = useMemo(() => {
    const counts = {};
    rows.forEach((row) => {
      const type = row.wound.wound_type || "Unknown";
      counts[type] = (counts[type] ?? 0) + 1;
    });
    const types = Object.keys(counts).sort();
    return withCount([["all", "All"], ...types.map((type) => [type, type])], counts);
  }, [rows]);

  const byStatus = status === "all" ? rows : rows.filter((row) => Boolean(row.wound.is_open) === (status === "open"));
  const byMovement = movement === "all" ? byStatus
    : byStatus.filter((row) => (movement === "new" ? row.wound.is_new : row.wound.is_closed_in_period));
  const byType = woundType === "all" ? byMovement : byMovement.filter((row) => (row.wound.wound_type || "Unknown") === woundType);
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matching = words.length ? byType.filter((row) => words.every((word) => row.text.includes(word))) : byType;

  const pageCount = Math.max(1, Math.ceil(matching.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);   // the list got shorter: stay in range
  const shown = matching.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);

  const onSearch = (event) => { setSearch(event.target.value); setPage(0); };
  const onStatus = (value) => { setStatus(value); setPage(0); };
  const onMovement = (value) => { setMovement(value); setPage(0); };
  const onType = (value) => { setWoundType(value); setPage(0); };

  return (
    <section className="occ-card occ-list" aria-label="Wounds">
      <div className="occ-list__head">
        <div>
          <h2>Wounds</h2>
          <p>{matching.length.toLocaleString()} {matching.length === 1 ? "wound" : "wounds"} in the period</p>
        </div>
        <label className="occ-search">
          <Search size={15} aria-hidden="true" />
          <input type="search" value={search} onChange={onSearch} placeholder="Search resident, home, wound type…" aria-label="Search wounds" />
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
          <span className="occ-filter__label">Wound type</span>
          <Dropdown className="pill" label="Wound type" value={woundType} active={woundType !== "all"}
            options={typeOptions} onChange={onType} />
        </div>
      </div>

      <div className="occ-table-wrap wd-table-wrap">
        <table className="occ-table wd-table">
          <thead>
            {/* Group headings over the columns: the wound, the risk, then its dates */}
            <tr className="wd-groups">
              <th aria-hidden="true"></th>
              <th colSpan={5} className="wd-group">Wound</th>
              <th colSpan={2} className="wd-group wd-group--next">Risk</th>
              <th colSpan={4} className="wd-group wd-group--next">Timeline</th>
            </tr>
            <tr>
              <th className="occ-left wd-sticky">Resident</th>
              <th className="occ-left">Wound type</th>
              <th className="occ-left">Description</th>
              <th>Status</th>
              <th>Progression</th>
              <th>New</th>
              <th className="wd-next">Waterlow</th>
              <th>Duration</th>
              <th className="wd-next">Recorded</th>
              <th>Closed</th>
              <th>Close reason</th>
              <th>Next review</th>
            </tr>
          </thead>
          <tbody>
            {shown.map(({ wound }) => (
              <tr key={wound.care_plan_id}>
                {/* Resident: initials, name, and their care home underneath */}
                <td className="occ-left wd-sticky">
                  <div className="wd-person">
                    <span className="wd-avatar" aria-hidden="true">{initials(wound)}</span>
                    <span>
                      <span className="wd-main">{fullName(wound)}</span>
                      <span className="wd-sub">{wound.care_home_name || "—"}</span>
                    </span>
                  </div>
                </td>
                <td className="occ-left">
                  <span className="wd-main">{wound.wound_type || "—"}</span>
                  {wound.category && <span className="wd-sub">{wound.category}</span>}
                </td>
                <td className="occ-left"><span className="wd-desc" title={wound.description || undefined}>{wound.description || "—"}</span></td>
                <td>
                  <span className={`wd-status wd-status--${wound.is_open ? "open" : "closed"}`}>
                    <i aria-hidden="true" />{wound.is_open ? "Open" : "Closed"}
                  </span>
                </td>
                <td><Progression value={wound.wound_progression} /></td>
                <td>{wound.is_new ? <span className="wd-new">Yes</span> : <span className="wd-muted">No</span>}</td>
                <td className="wd-next"><Waterlow score={wound.waterlow_score} /></td>
                <td><Duration days={wound.days_open} /></td>
                <td className="wd-next">{niceDate(wound.date_recorded)}</td>
                <td>{wound.date_closed ? niceDate(wound.date_closed) : <span className="wd-muted">—</span>}</td>
                <td className="wd-reason">{wound.close_reason || <span className="wd-muted">—</span>}</td>
                <td><NextReview wound={wound} /></td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr><td colSpan={12} className="occ-none">No wounds match.</td></tr>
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
