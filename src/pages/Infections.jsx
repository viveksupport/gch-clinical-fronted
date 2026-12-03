// Infections.jsx
// The Infection Register page: the page header, the filter bar (date range + care homes), the KPI cards and the list
// of infections.
//
// How it is built (the same way as Wounds.jsx and Occupancy.jsx):
//   1. State:  the filters (period and care homes).
//   2. Homes:  the care homes from the master data API (useMasterData), already cut down to this user's homes.
//   3. Data:   POST /clinical/infections (useInfections): the infections open at some point in the period, plus kpi_count.
//   4. Body:   InfectionKpiCards on top, then InfectionTable.

import { useState } from "react";
import PageHeader from "../components/other/PageHeader";
import FilterBar from "../components/other/FilterBar";
import Loader from "../components/other/Loader";
import InfectionKpiCards from "../components/infections/InfectionKpiCards";
import InfectionTable from "../components/infections/InfectionTable";
import { startingFilters } from "../utils/filterDates";
import { useMasterData } from "../hooks/useMasterData";
import { useInfections } from "../hooks/useInfections";
import "../css/Occupancy.css";    // the shared cards, list and table look
import "../css/Wounds.css";       // the shared list cells (resident, status, review...)
import "../css/Infections.css";

// Starts on the last 6 months and all care homes, like the other clinical pages.
const DEFAULT_FILTERS = startingFilters("6");

// The "Date range" choices: last 1, 3 or 6 months, or a custom From / To range.
const RANGE_CHOICES = ["1", "3", "6", "custom"];

export default function Infections() {
  // ---- 1. The filters ----
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const updateFilters = (changes) => setFilters((old) => ({ ...old, ...changes }));
  const resetFilters = () => setFilters(DEFAULT_FILTERS);

  // ---- 2. The care homes: the picked ones, or all of them ----
  const master = useMasterData();   // { homes, loading, error }
  const homeIds = filters.homeIds.length > 0 ? filters.homeIds : master.homes.map((home) => home.id);

  // ---- 3. The data ----
  const infections = useInfections(filters.startDate, filters.endDate, homeIds);

  // ---- 4. The page body ----
  let body;
  if (master.loading) body = <Loader text="Loading care homes…" />;
  else if (master.error) body = <p className="empty">Could not load care homes ({master.error}). Check the API is running.</p>;
  else if (master.homes.length === 0) body = <p className="empty">No care homes are linked to your account.</p>;
  else if (infections.loading) body = <Loader text="Loading infections…" />;
  else if (infections.error) body = <p className="empty">Could not load infections ({infections.error}). Check the API is running.</p>;
  else body = (
    <>
      <InfectionKpiCards kpi={infections.kpi} />
      <InfectionTable infections={infections.data} />
    </>
  );

  return (
    <main className="page">
      <PageHeader title="Infection Register" subtitle="Every infection open during the period, with antibiotics, barrier nursing and reviews." />

      <FilterBar filters={filters} homes={master.homes} defaultFilters={DEFAULT_FILTERS} rangeChoices={RANGE_CHOICES}
        updateFilters={updateFilters} onReset={resetFilters} />

      <div className="occ">{body}</div>
    </main>
  );
}
