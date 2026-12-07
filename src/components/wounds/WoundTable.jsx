// WoundTable.jsx
// The list of wounds on the Wound Summary page: every wound open at some point in the period.
// Filters like the Service users list: Status (All / Open / Closed), Movement (All / New / Closed in period),
// Wound type, PI category (the pressure injury stages, plus Reportable = III / IV / Unstageable), Review and
// Treatment (All / Overdue / Upcoming), Pre-existing and Acquired outside service (All / Yes / No),
// each with how many rows it would show,
// a search box and pages of PAGE_SIZE rows.
//
// Props:
//   wounds  = the period's wounds (straight from the API's data)
//   kpi     = the API's kpi_count: the Status and Movement dropdown counts (open_wounds, active_wounds,
//             new_wounds, closed_wounds)
//   actions = the breakdown API's review_treatment_count: the Review and Treatment dropdown counts
//             (due_review, upcoming_review, due_treatment, upcoming_treatment), or null while loading

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Minus, RotateCcw, Search, SlidersHorizontal, TrendingDown, TrendingUp } from "lucide-react";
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

// The review / treatment choices: [value, text], matched against each row's review_status / treatment_status
// from the backend ("overdue" = the date has passed, "upcoming" = still to come; open wounds only)
const DUE_CHOICES = [["all", "All"], ["overdue", "Overdue"], ["upcoming", "Upcoming"]];

// The Yes / No choices: [value, text], matched against a true / false field of the row
// (pre_existing = already there when the resident arrived; acquired_outside_service = caught outside the home)
const YES_NO_CHOICES = [["all", "All"], ["yes", "Yes"], ["no", "No"]];

// Keeps the rows whose field matches the choice: "yes" = true, "no" = false, "all" = every row
function byYesNo(rows, field, choice) {
  if (choice === "all") return rows;
  return rows.filter((row) => Boolean(row.wound[field]) === (choice === "yes"));
}

// "Yes (12)" / "No (40)": how many of the rows have the field true / false
function yesNoOptions(rows, field) {
  const yes = rows.filter((row) => row.wound[field]).length;
  return withCount(YES_NO_CHOICES, { yes, no: rows.length - yes });
}

// The pressure injury categories, in clinical order (the backend's CATEGORY_ORDER). The PI category filter always
// lists all of them, with (0) when the period has none; any other category found in the data follows, A to Z.
const PI_CATEGORIES = ["Category I", "Category II", "Category III", "Category IV", "Unstageable", "Suspected DTI"];

// "Category III" -> "Cat III", "Suspected DTI" stays: the short text in the PI category column
function shortCategory(category) {
  return category.replace(/^category\s+/i, "Cat ");
}

// "Category II" -> "category_ii", "Suspected DTI" -> "suspected_dti": picks the stage's colour (Wounds.css .wd-picat--*)
function categoryKey(category) {
  return category.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
}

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

// PI category: the pressure injury's stage, with a dot in the stage's colour (the same colours as the category chart).
// Reportable stages (III / IV / Unstageable) are bold on a soft red; wounds that are not pressure injuries show "—".
function PiCategory({ wound }) {
  const category = wound.pressure_injury_category;
  if (!category) return <span className="wd-muted">—</span>;
  return (
    <span className={`wd-picat wd-picat--${categoryKey(category)}${wound.is_reportable ? " wd-picat--report" : ""}`}
      title={wound.is_reportable ? `${category}: reportable pressure injury` : category}>
      <i aria-hidden="true" />{shortCategory(category)}
    </span>
  );
}

// One filter: its name above, the dropdown under it (full width of its column). Tinted once it is changed.
function FilterField({ label, value, options, onChange }) {
  return (
    <div className="wd-ff dd-host">
      <span className="wd-ff__label">{label}</span>
      <Dropdown label={label} value={value} active={value !== "all"} options={options} onChange={onChange} />
    </div>
  );
}

// Next review / next treatment: the date, with "In 3 days" / "2 days overdue" under it.
// status = the row's review_status / treatment_status from the backend: "overdue", "upcoming", or null
// (closed, or no date: shown as "—"). Overdue is red, due within a week amber.
function NextDate({ date, status }) {
  if (!status || !date) return <span className="wd-muted">—</span>;
  const days = daysFromToday(date);
  const tone = status === "overdue" ? "late" : days <= 7 ? "soon" : "ok";
  return (
    <span className={`wd-review wd-review--${tone}`}>
      <span className="wd-main">{niceDate(date)}</span>
      <span className="wd-sub">{reviewNote(days)}</span>
    </span>
  );
}

export default function WoundTable({ wounds, kpi, actions }) {
  const [status, setStatus] = useState("all");
  const [movement, setMovement] = useState("all");
  const [woundType, setWoundType] = useState("all");
  const [piCategory, setPiCategory] = useState("all");
  const [review, setReview] = useState("all");
  const [treatment, setTreatment] = useState("all");
  const [preExisting, setPreExisting] = useState("all");
  const [outside, setOutside] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);

  const rows = useMemo(() => wounds.map((wound) => ({ wound, text: searchText(wound) })), [wounds]);

  // The dropdown counts come from the backend's kpi_count, so they always match the KPI cards
  const statusOptions = withCount(STATUS_CHOICES, {
    open: kpi?.open_wounds,
    closed: kpi ? kpi.active_wounds - kpi.open_wounds : 0,
  });

  const movementOptions = withCount(MOVEMENT_CHOICES, {
    new: kpi?.new_wounds,
    closed: kpi?.closed_wounds,
  });

  // The review / treatment counts come from the backend's review_treatment_count (the Clinical actions panel's numbers)
  const reviewOptions = withCount(DUE_CHOICES, { overdue: actions?.due_review, upcoming: actions?.upcoming_review });
  const treatmentOptions = withCount(DUE_CHOICES, { overdue: actions?.due_treatment, upcoming: actions?.upcoming_treatment });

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

  // Every pressure injury category (PI_CATEGORIES, then any other found in the data, A–Z), each with its count,
  // after "Reportable" (Category III / IV / Unstageable together). A category with no wounds shows (0).
  const categoryOptions = useMemo(() => {
    const counts = { reportable: 0 };
    PI_CATEGORIES.forEach((category) => { counts[category] = 0; });
    const known = new Map(PI_CATEGORIES.map((category) => [category.toLowerCase(), category]));
    rows.forEach(({ wound }) => {
      if (!wound.pressure_injury_category) return;
      const category = known.get(wound.pressure_injury_category.toLowerCase()) ?? wound.pressure_injury_category;
      counts[category] = (counts[category] ?? 0) + 1;
      if (wound.is_reportable) counts.reportable += 1;
    });
    const others = Object.keys(counts).filter((key) => key !== "reportable" && !PI_CATEGORIES.includes(key)).sort();
    return withCount([["all", "All"], ["reportable", "Reportable (III / IV / Unst.)"],
      ...[...PI_CATEGORIES, ...others].map((category) => [category, category])], counts);
  }, [rows]);

  const preExistingOptions = useMemo(() => yesNoOptions(rows, "pre_existing"), [rows]);
  const outsideOptions = useMemo(() => yesNoOptions(rows, "acquired_outside_service"), [rows]);

  const byStatus = status === "all" ? rows : rows.filter((row) => Boolean(row.wound.is_open) === (status === "open"));
  const byMovement = movement === "all" ? byStatus
    : byStatus.filter((row) => (movement === "new" ? row.wound.is_new : row.wound.is_closed_in_period));
  const byType = woundType === "all" ? byMovement : byMovement.filter((row) => (row.wound.wound_type || "Unknown") === woundType);
  const byCategory = piCategory === "all" ? byType
    : byType.filter((row) => (piCategory === "reportable" ? row.wound.is_reportable : (row.wound.pressure_injury_category ?? "").toLowerCase() === piCategory.toLowerCase()));
  const byReview = review === "all" ? byCategory : byCategory.filter((row) => row.wound.review_status === review);
  const byTreatment = treatment === "all" ? byReview : byReview.filter((row) => row.wound.treatment_status === treatment);
  const byPreExisting = byYesNo(byTreatment, "pre_existing", preExisting);
  const byOutside = byYesNo(byPreExisting, "acquired_outside_service", outside);
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matching = words.length ? byOutside.filter((row) => words.every((word) => row.text.includes(word))) : byOutside;

  const pageCount = Math.max(1, Math.ceil(matching.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);   // the list got shorter: stay in range
  const shown = matching.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);

  const onSearch = (event) => { setSearch(event.target.value); setPage(0); };
  const onStatus = (value) => { setStatus(value); setPage(0); };
  const onMovement = (value) => { setMovement(value); setPage(0); };
  const onType = (value) => { setWoundType(value); setPage(0); };
  const onCategory = (value) => { setPiCategory(value); setPage(0); };
  const onReview = (value) => { setReview(value); setPage(0); };
  const onTreatment = (value) => { setTreatment(value); setPage(0); };
  const onPreExisting = (value) => { setPreExisting(value); setPage(0); };
  const onOutside = (value) => { setOutside(value); setPage(0); };

  // How many filters are changed from All, and putting them all back
  const activeFilters = [status, movement, woundType, piCategory, review, treatment, preExisting, outside]
    .filter((value) => value !== "all").length;
  const clearFilters = () => {
    [setStatus, setMovement, setWoundType, setPiCategory, setReview, setTreatment, setPreExisting, setOutside]
      .forEach((set) => set("all"));
    setPage(0);
  };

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

      {/* The filters in three groups: the wound itself, what is due, and where it came from */}
      <div className="wd-filterbar">
        <div className="wd-filterbar__head">
          <span className="wd-filterbar__title"><SlidersHorizontal size={14} aria-hidden="true" /> Filters</span>
          {activeFilters > 0 && <span className="wd-filterbar__count">{activeFilters} active</span>}
          <button type="button" className="wd-filterbar__clear" onClick={clearFilters} disabled={activeFilters === 0}>
            <RotateCcw size={13} aria-hidden="true" /> Clear all
          </button>
        </div>
        <div className="wd-filterbar__groups">
          <fieldset className="wd-fgroup wd-fgroup--4">
            <legend>Wound</legend>
            <FilterField label="Status" value={status} options={statusOptions} onChange={onStatus} />
            <FilterField label="Movement" value={movement} options={movementOptions} onChange={onMovement} />
            <FilterField label="Wound type" value={woundType} options={typeOptions} onChange={onType} />
            <FilterField label="PI category" value={piCategory} options={categoryOptions} onChange={onCategory} />
          </fieldset>
          <fieldset className="wd-fgroup">
            <legend>Due</legend>
            <FilterField label="Review" value={review} options={reviewOptions} onChange={onReview} />
            <FilterField label="Treatment" value={treatment} options={treatmentOptions} onChange={onTreatment} />
          </fieldset>
          <fieldset className="wd-fgroup">
            <legend>Origin</legend>
            <FilterField label="Pre-existing" value={preExisting} options={preExistingOptions} onChange={onPreExisting} />
            <FilterField label="Acquired outside service" value={outside} options={outsideOptions} onChange={onOutside} />
          </fieldset>
        </div>
      </div>

      <div className="occ-table-wrap wd-table-wrap">
        <table className="occ-table wd-table">
          <thead>
            {/* Group headings over the columns: the wound, the risk, then its dates */}
            <tr className="wd-groups">
              <th aria-hidden="true"></th>
              <th colSpan={6} className="wd-group">Wound</th>
              <th colSpan={2} className="wd-group wd-group--next">Risk</th>
              <th colSpan={5} className="wd-group wd-group--next">Timeline</th>
            </tr>
            <tr>
              <th className="occ-left wd-sticky">Resident</th>
              <th className="occ-left">Wound type</th>
              <th>PI category</th>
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
              <th>Next treatment</th>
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
                  {/* other wounds' categories (leg ulcer stages) stay under the type; pressure injuries have their own column */}
                  {wound.category && !wound.pressure_injury_category && <span className="wd-sub">{wound.category}</span>}
                </td>
                <td><PiCategory wound={wound} /></td>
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
                <td><NextDate date={wound.next_review_date} status={wound.review_status} /></td>
                <td><NextDate date={wound.next_treatment_date} status={wound.treatment_status} /></td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr><td colSpan={14} className="occ-none">No wounds match.</td></tr>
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
