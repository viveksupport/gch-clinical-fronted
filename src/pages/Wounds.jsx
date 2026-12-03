// Wounds.jsx
// The Wound Summary page: the page header, the filter bar (date range + care homes), the KPI cards and the list of wounds.
//
// How it is built (the same way as Occupancy.jsx):
//   1. State:  the filters (period and care homes).
//   2. Homes:  the care homes from the master data API (useMasterData), already cut down to this user's homes.
//   3. Data:   POST /clinical/wounds (useWounds): the wounds open at some point in the period, plus kpi_count.
//   4. Body:   WoundKpiCards on top, then WoundTable.

import { useState } from "react";
import PageHeader from "../components/other/PageHeader";
import FilterBar from "../components/other/FilterBar";
import Loader from "../components/other/Loader";
import WoundKpiCards from "../components/wounds/WoundKpiCards";
import WoundTable from "../components/wounds/WoundTable";
import { startingFilters } from "../utils/filterDates";
import { useMasterData } from "../hooks/useMasterData";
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

  // ---- 4. The page body ----
  let body;
  if (master.loading) body = <Loader text="Loading care homes…" />;
  else if (master.error) body = <p className="empty">Could not load care homes ({master.error}). Check the API is running.</p>;
  else if (master.homes.length === 0) body = <p className="empty">No care homes are linked to your account.</p>;
  else if (wounds.loading) body = <Loader text="Loading wounds…" />;
  else if (wounds.error) body = <p className="empty">Could not load wounds ({wounds.error}). Check the API is running.</p>;
  else body = (
    <>
      <WoundKpiCards kpi={wounds.kpi} />
      <WoundTable wounds={wounds.data} />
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
