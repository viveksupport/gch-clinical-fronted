// Wounds.jsx
// The Wound Summary page: the page header, the filter bar (date range + care homes), the KPI cards and the list of wounds.
//
// How it is built (the same way as Occupancy.jsx):
//   1. State:  the filters (period and care homes).
//   2. Homes:  the care homes from the master data API (useMasterData), already cut down to this user's homes.
//   3. Data:   POST /clinical/wounds (useWounds): the wounds open at some point in the period (the table).
//              POST /clinical/wound_kpi (useWoundKpi): the KPI cards' numbers (also the table's filter counts).
//              POST /clinical/wound_breakdown (useWoundBreakdown): new / closed per month, review / treatment
//              overdue vs upcoming, and open / closed per care home and per wound type.
//   4. Body:   WoundKpiCards on top, WoundHomeKpiTable (the same counts per care home) under them, then the two WoundBreakdownCharts (by home, then by type), then
//              WoundMovementChart (new vs closed per month) with WoundActionPanel (reviews / treatments) beside it,
//              and the WoundTable (the list of wounds) last.

import { useMemo, useState } from "react";
import PageHeader from "../components/other/PageHeader";
import FilterBar from "../components/other/FilterBar";
import Loader from "../components/other/Loader";
import WoundActionPanel from "../components/wounds/WoundActionPanel";
import WoundBreakdownChart from "../components/wounds/WoundBreakdownChart";
import WoundHomeKpiTable from "../components/wounds/WoundHomeKpiTable";
import WoundKpiCards from "../components/wounds/WoundKpiCards";
import WoundMovementChart from "../components/wounds/WoundMovementChart";
import WoundTable from "../components/wounds/WoundTable";
import { niceDate } from "../components/wounds/woundFields";
import { startingFilters } from "../utils/filterDates";
import { useMasterData } from "../hooks/useMasterData";
import { useWoundBreakdown } from "../hooks/useWoundBreakdown";
import { useWoundKpi } from "../hooks/useWoundKpi";
import { useWounds } from "../hooks/useWounds";
import "../css/Occupancy.css";   // the shared cards, list and table look
import "../css/Wounds.css";

// Starts on the last 6 months and all care homes, like the Occupancy page.
const DEFAULT_FILTERS = startingFilters("6");

// The "Date range" choices: last 1, 3 or 6 months, or a custom From / To range.
const RANGE_CHOICES = ["1", "3", "6", "custom"];

export default function Wounds() {
  // ---- 1. The filters ----
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const updateFilters = (changes) => setFilters((old) => ({ ...old, ...changes }));
  const resetFilters = () => setFilters(DEFAULT_FILTERS);

  // ---- 2. The care homes: the picked ones, or all of them ----
  const master = useMasterData();   // { homes, loading, error }
  const homeIds = filters.homeIds.length > 0 ? filters.homeIds : master.homes.map((home) => home.id);

  // ---- 3. The data ----
  const wounds = useWounds(filters.startDate, filters.endDate, homeIds);
  const woundKpi = useWoundKpi(filters.startDate, filters.endDate, homeIds);
  const breakdown = useWoundBreakdown(filters.startDate, filters.endDate, homeIds);

  // The two charts' items, in the chart's own shape: { id, name, open, closed }
  const homeItems = useMemo(() => breakdown.byHome.map((row) => ({
    id: row.home_unique_id, name: row.care_home_name, open: row.open_wounds, closed: row.closed_wounds,
  })), [breakdown.byHome]);
  const typeItems = useMemo(() => breakdown.byType.map((row) => ({
    id: row.wound_type, name: row.wound_type, open: row.open_wounds, closed: row.closed_wounds,
  })), [breakdown.byType]);

  const periodText = `${niceDate(filters.startDate)} – ${niceDate(filters.endDate)}`;

  // ---- 4. The page body ----
  let body;
  if (master.loading) body = <Loader text="Loading care homes…" />;
  else if (master.error) body = <p className="empty">Could not load care homes ({master.error}). Check the API is running.</p>;
  else if (master.homes.length === 0) body = <p className="empty">No care homes are linked to your account.</p>;
  else body = (
    <>
      {woundKpi.loading ? <Loader text="Loading wound figures…" />
        : woundKpi.error ? <p className="empty">Could not load the wound figures ({woundKpi.error}). Check the API is running.</p>
        : <WoundKpiCards kpi={woundKpi.kpi} />}
      <WoundHomeKpiTable homes={woundKpi.byHome} total={woundKpi.kpi} periodText={periodText}
        loading={woundKpi.loading} error={woundKpi.error} />
      {breakdown.error ? (
        <p className="empty">Could not load the charts ({breakdown.error}). Check the API is running.</p>
      ) : (
        <div className="wd-hc-pair">
          <WoundBreakdownChart title="Open and closed wounds by care home" nameHeading="Care home" unit={["home", "homes"]} theme="indigo"
            items={homeItems} periodText={periodText} />
          <WoundBreakdownChart title="Open and closed wounds by wound type" nameHeading="Wound type" unit={["type", "types"]} theme="teal"
            items={typeItems} periodText={periodText} />
          <div className="wd-move-row">
            <WoundMovementChart months={breakdown.byMonth} startDate={filters.startDate} endDate={filters.endDate}
              loading={breakdown.loading} error={breakdown.error} />
            <WoundActionPanel counts={breakdown.actions} loading={breakdown.loading} error={breakdown.error} />
          </div>
        </div>
      )}
      <div className="wd-table-last">
        {wounds.loading ? <Loader text="Loading wounds…" />
          : wounds.error ? <p className="empty">Could not load wounds ({wounds.error}). Check the API is running.</p>
          : <WoundTable wounds={wounds.data} kpi={woundKpi.kpi} actions={breakdown.actions} />}
      </div>
    </>
  );

  return (
    <main className="page">
      <PageHeader title="Wound Summary" subtitle="Every wound open during the period, with its status, progression and Waterlow score." />

      <FilterBar filters={filters} homes={master.homes} defaultFilters={DEFAULT_FILTERS} rangeChoices={RANGE_CHOICES}
        updateFilters={updateFilters} onReset={resetFilters} />

      <div className="occ">{body}</div>
    </main>
  );
}
