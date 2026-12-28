// CqcFilters.jsx
// The row of filters under the CQC page header: care homes, then one dropdown per rating column
// (Overall rating, Safe, Effective, Caring, Responsive, Well-led). Each pill carries its own icon and,
// while nothing is picked, its own name, so six filters side by side can be told apart at a glance.
//
// It looks like the shared FilterBar (the same .fbar classes), but has no date range: CQC publishes
// one current rating per home, so there is no period to pick.
//
// Props:
//   homes      = every care home this user may see: [{ id, name }]
//   filters    = { homeIds: [], rates: { overall_rate: "all", safe_rate: "all", ... } }
//   counts     = how many homes each rating has now: { overall_rate: [{ rate, count }], ... }
//   shownCount = how many homes the filters leave
//   onChange   = call with the filters to change, e.g. onChange({ homeIds: ["A-1"] })
//   onReset    = call to put every filter back to how it started

import Icon from "../other/FilterIcon";
import Dropdown from "../other/Dropdown";
import MultiDropdown from "../other/MultiDropdown";
import { DOMAINS, niceNumber } from "./cqcFields";

// Every rating column that gets a dropdown, in the order they are shown
export const FILTER_COLUMNS = [{ column: "overall_rate", label: "Overall rating" }, ...DOMAINS];

// The icon on each pill (the names are in components/other/FilterIcon.jsx)
const FILTER_ICONS = {
  overall_rate: "star",
  safe_rate: "shield",
  effective_rate: "pulse",
  caring_rate: "heart",
  res_rate: "clock",
  well_led_rate: "award",
};

// The starting filters: every home, and no rating narrowed down
export const DEFAULT_FILTERS = {
  homeIds: [],
  rates: Object.fromEntries(FILTER_COLUMNS.map(({ column }) => [column, "all"])),
};

// The choices for one rating dropdown: every rating in the data, with how many homes have it.
// The "all" choice is named after the filter ("Safe", "Caring", ...) rather than just "All", because
// the pill shows whichever choice is picked: with nothing picked, it then reads as the filter's name.
function rateOptions(label, rateCounts) {
  return [
    ["all", label],
    ...(rateCounts ?? []).map(({ rate, count }) => [rate, `${rate} (${niceNumber(count)})`]),
  ];
}

export default function CqcFilters({ homes, filters, counts, shownCount, onChange, onReset }) {
  const homeOptions = homes.map((home) => [home.id, home.name]);
  const isDefault =
    filters.homeIds.length === 0 &&
    FILTER_COLUMNS.every(({ column }) => filters.rates[column] === "all");

  const setRate = (column, value) => onChange({ rates: { ...filters.rates, [column]: value } });

  return (
    <div className="fbar cq-fbar" aria-label="Filters">
      <div className="fbar-in">
        <div className="fgroup">
          <span className="ftitle"><Icon name="filters" />Filters</span>

          <MultiDropdown className="pill" icon="home" label="Care homes" allText="Care homes" itemName="care homes"
            options={homeOptions} selected={filters.homeIds} active={filters.homeIds.length > 0}
            onChange={(homeIds) => onChange({ homeIds })} />

          {FILTER_COLUMNS.map(({ column, label }) => (
            <Dropdown key={column} className="pill" icon={FILTER_ICONS[column]} label={label}
              value={filters.rates[column]} active={filters.rates[column] !== "all"}
              options={rateOptions(label, counts[column])} onChange={(value) => setRate(column, value)} />
          ))}
        </div>

        <div className="fmeta">
          <span><strong>{niceNumber(shownCount)}</strong> of {niceNumber(homes.length)} homes</span>
          <button type="button" className="freset" data-track="filter_reset" onClick={onReset} disabled={isDefault}
            aria-label="Reset filters" title="Reset filters">
            <Icon name="reset" size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
